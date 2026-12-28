import React, { useState } from 'react';
import {
  Accessibility,
  ArrowRight,
  ArrowUp,
  BedDouble,
  CheckCircle2,
  Compass,
  Crown,
  Download,
  Flag,
  HeartHandshake,
  Megaphone,
  Plus,
  ShoppingBag,
  Target,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { exportDomainCsv, formatARS, useScopedState } from './domainUtils';

/* ============================================================================
   1. RAQUETA: Grilla Horaria de Pistas + Escalera de Desafíos
   ============================================================================ */
interface CourtSlot {
  id: string;
  court: string;
  hour: string;
  players: string;
  booked: boolean;
}
interface LadderPlayer {
  id: string;
  name: string;
  record: string;
}

export const RaquetaReservasEscalerasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [slots, setSlots] = useScopedState<CourtSlot[]>(`sp_v2_racket_slots_${scopeKey}`, []);
  const [ladder, setLadder] = useScopedState<LadderPlayer[]>(`sp_v2_racket_ladder_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const moveUp = (idx: number) => {
    if (idx === 0) return;
    setLadder((prev) => {
      const copy = [...prev];
      const temp = copy[idx - 1];
      copy[idx - 1] = copy[idx];
      copy[idx] = temp;
      return copy;
    });
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Target className="w-7 h-7 text-emerald-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Grilla de Pistas de Raqueta & Escalera de Desafíos</h2>
            <p className={`text-xs ${mutedCls}`}>Bloqueo instantáneo de canchas por hora + ranking en vivo con ascenso por desafío ganado</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <h3 className="font-display text-sm font-bold">Turnos de Pista Hoy</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {slots.map((sl) => (
              <div key={sl.id} className={`rounded-xl border p-3.5 space-y-2 ${sl.booked ? 'border-rose-500/35 bg-rose-500/5' : 'border-emerald-500/35 bg-emerald-500/5'}`}>
                <div className="flex justify-between text-xs font-mono font-bold">
                  <span>{sl.court}</span>
                  <span>{sl.hour}</span>
                </div>
                <input
                  value={sl.players}
                  onChange={(e) => setSlots((p) => p.map((x) => (x.id === sl.id ? { ...x, players: e.target.value } : x)))}
                  className={`w-full rounded border px-2 py-1 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}
                />
                <button type="button" onClick={() => setSlots((p) => p.map((x) => (x.id === sl.id ? { ...x, booked: !x.booked } : x)))} className={`w-full py-1.5 rounded-lg text-xs font-bold cursor-pointer ${sl.booked ? 'bg-slate-500/20' : 'bg-emerald-600 text-white'}`}>
                  {sl.booked ? 'Liberar Cancha' : 'Confirmar Reserva'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className={`lg:col-span-5 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <h3 className="font-display text-sm font-bold flex items-center gap-2"><Trophy className="w-4 h-4 text-amber-500" /> Escalera Oficial</h3>
          <div className="divide-y divide-slate-500/15">
            {ladder.map((pl, idx) => (
              <div key={pl.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className={`w-6 h-6 rounded-full font-mono font-bold flex items-center justify-center ${idx === 0 ? 'bg-amber-500 text-slate-950' : 'bg-slate-500/20'}`}>#{idx + 1}</span>
                  <div>
                    <p className="font-bold">{pl.name}</p>
                    <p className={`text-[10px] font-mono ${mutedCls}`}>{pl.record}</p>
                  </div>
                </div>
                {idx > 0 && (
                  <button type="button" onClick={() => moveUp(idx)} className="px-2.5 py-1 rounded-lg border border-emerald-500/40 text-emerald-500 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                    <ArrowUp className="w-3 h-3" /> Ganó Desafío
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   2. RAQUETA: Taller de Encordado & Pro-Shop (Pipeline 3 Etapas + Tensión kg)
   ============================================================================ */
interface StringJob {
  id: string;
  player: string;
  racket: string;
  stringModel: string;
  tensionKg: number;
  stage: 'Recibida' | 'En Máquina' | 'Lista para Retirar';
  priceArs: number;
}

export const RaquetaEncordadoProshopView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [jobs, setJobs] = useScopedState<StringJob[]>(`sp_v2_string_jobs_${scopeKey}`, []);
  const [playerIn, setPlayerIn] = useState('');
  const [racketIn, setRacketIn] = useState('');
  const [tensionIn, setTensionIn] = useState(24);

  const stages: Array<StringJob['stage']> = ['Recibida', 'En Máquina', 'Lista para Retirar'];
  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  const advance = (id: string) => {
    setJobs((p) =>
      p.map((j) => {
        if (j.id !== id) return j;
        const nextIdx = (stages.indexOf(j.stage) + 1) % stages.length;
        return { ...j, stage: stages[nextIdx] };
      })
    );
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <ShoppingBag className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Taller de Encordado Electrónico & Pro-Shop</h2>
            <p className="text-xs text-slate-400">Calibración por tensión en kg/lbs y tablero Kanban de órdenes de trabajo</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!playerIn.trim()) return;
            setJobs((p) => [{ id: `sj_${Date.now()}`, player: playerIn.trim(), racket: racketIn.trim() || 'Raqueta Grafito', stringModel: 'Poliéster Control', tensionKg: tensionIn, stage: 'Recibida', priceArs: 26000 }, ...p]);
            setPlayerIn('');
            setRacketIn('');
          }}
          className="flex flex-wrap gap-2"
        >
          <input required value={playerIn} onChange={(e) => setPlayerIn(e.target.value)} placeholder="Jugador/a" className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <input value={racketIn} onChange={(e) => setRacketIn(e.target.value)} placeholder="Modelo raqueta" className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <input type="number" step="0.5" min={18} max={30} value={tensionIn} onChange={(e) => setTensionIn(Number(e.target.value))} className={`w-20 rounded-lg border px-2 py-2 text-xs font-mono tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} title="Tensión kg" />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer">+ Ingresar</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stages.map((st) => (
          <div key={st} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between border-b border-slate-500/20 pb-2">
              <h3 className="font-display text-sm font-bold">{st}</h3>
              <span className="font-mono text-xs text-amber-500 font-bold">{jobs.filter((j) => j.stage === st).length}</span>
            </div>
            <div className="space-y-2.5">
              {jobs.filter((j) => j.stage === st).map((j) => (
                <div key={j.id} className={`rounded-xl border p-3 space-y-1.5 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <div className="flex justify-between text-xs font-bold">
                    <span>{j.player}</span>
                    <span className="font-mono text-amber-500">{j.tensionKg} kg</span>
                  </div>
                  <p className="text-[11px] text-slate-400">{j.racket} · {j.stringModel}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono text-[11px] font-bold">{formatARS(j.priceArs)}</span>
                    <button type="button" onClick={() => advance(j.id)} className="px-2.5 py-1 rounded bg-emerald-600/15 text-emerald-500 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer">
                      Mover <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   3. ADAPTADO: Clasificación Funcional, Guías & LSA
   ============================================================================ */
interface ParaProfile {
  id: string;
  athlete: string;
  sportClass: string;
  discipline: string;
  companionRole: string;
  verified: boolean;
}

export const AdaptadoClasificacionApoyosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [profiles, setProfiles] = useScopedState<ParaProfile[]>(`sp_v2_para_class_${scopeKey}`, []);
  const [athIn, setAthIn] = useState('');
  const [clsIn, setClsIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <HeartHandshake className="w-7 h-7 text-sky-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Clasificación Funcional IPC, Guías & Intérpretes LSA</h2>
            <p className="text-xs text-slate-400">Emparejamiento de deportistas con guías de carrera e intérpretes de lengua de señas</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!athIn.trim()) return;
            setProfiles((p) => [{ id: `pa_${Date.now()}`, athlete: athIn.trim(), sportClass: clsIn, discipline: 'Deporte Adaptado', companionRole: 'Acompañante Asignado', verified: false }, ...p]);
            setAthIn('');
          }}
          className="flex gap-2"
        >
          <input required value={athIn} onChange={(e) => setAthIn(e.target.value)} placeholder="Deportista" className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <input value={clsIn} onChange={(e) => setClsIn(e.target.value)} placeholder="Clase (T11, S8)" className={`w-28 rounded-lg border px-3 py-2 text-xs font-mono ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-sky-600 text-white text-xs font-bold cursor-pointer">+ Legajo</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {profiles.map((pr) => (
          <div key={pr.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex justify-between items-start">
              <div>
                <span className="font-mono text-xs font-bold text-sky-500">{pr.sportClass}</span>
                <h3 className="font-display text-base font-bold">{pr.athlete}</h3>
                <p className="text-xs text-slate-400">{pr.discipline}</p>
              </div>
              <button type="button" onClick={() => setProfiles((p) => p.filter((x) => x.id !== pr.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
            <div className={`rounded-xl p-3 text-xs ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
              <p className="text-[10px] text-slate-400 uppercase font-semibold">Apoyo Asignado</p>
              <p className="font-semibold mt-0.5">{pr.companionRole}</p>
            </div>
            <button type="button" onClick={() => setProfiles((p) => p.map((x) => (x.id === pr.id ? { ...x, verified: !x.verified } : x)))} className={`w-full py-1.5 rounded-lg text-xs font-bold cursor-pointer ${pr.verified ? 'bg-emerald-600/15 text-emerald-500' : 'bg-amber-600 text-white'}`}>
              {pr.verified ? 'Clasificación Homologada' : 'Pendiente Junta Médica'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   4. ADAPTADO: Equipamiento & Accesibilidad Universal (Auditoría Barreras + Flota)
   ============================================================================ */
interface AccessZone {
  id: string;
  sector: string;
  rampOk: boolean;
  bathOk: boolean;
  tactileOk: boolean;
  wheelchairsReady: number;
}

export const AdaptadoEquipamientoAccesibilidadView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [zones, setZones] = useScopedState<AccessZone[]>(`sp_v2_access_audit_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  const toggleFlag = (id: string, field: 'rampOk' | 'bathOk' | 'tactileOk') => {
    setZones((p) => p.map((z) => (z.id === id ? { ...z, [field]: !z[field] } : z)));
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Accessibility className="w-7 h-7 text-emerald-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Flota de Sillas Deportivas & Auditoría de Accesibilidad Universal</h2>
            <p className="text-xs text-slate-400">Verificación por sector de rampas, baños adaptados, señalética táctil y flota de sillas</p>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border overflow-hidden ${cardCls}`}>
        <table className="w-full text-left text-xs">
          <thead className={isDark ? 'bg-slate-950 text-slate-400' : 'bg-slate-50 text-slate-500'}>
            <tr>
              <th className="px-4 py-3">Sector / Pabellón</th>
              <th className="px-4 py-3 text-center">Rampa Pendiente ≤8%</th>
              <th className="px-4 py-3 text-center">Sanitario Adaptado</th>
              <th className="px-4 py-3 text-center">Señalética Táctil / Braille</th>
              <th className="px-4 py-3 text-right">Sillas Activas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-500/15">
            {zones.map((z) => (
              <tr key={z.id}>
                <td className="px-4 py-3 font-bold">{z.sector}</td>
                {(['rampOk', 'bathOk', 'tactileOk'] as const).map((key) => (
                  <td key={key} className="px-4 py-3 text-center">
                    <button type="button" onClick={() => toggleFlag(z.id, key)} className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${z[key] ? 'bg-emerald-600/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>
                      {z[key] ? 'Cumple' : 'Pendiente'}
                    </button>
                  </td>
                ))}
                <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">{z.wheelchairsReady} unid.</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ============================================================================
   5. FEDERACIONES: Padrón de Clubes Afiliados & Aranceles ARS$
   ============================================================================ */
interface FedClub {
  id: string;
  clubName: string;
  city: string;
  athletesRegistered: number;
  feeArs: number;
  inGoodStanding: boolean;
}

export const FederacionAfiliacionesClubesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [clubs, setClubs] = useScopedState<FedClub[]>(`sp_v2_fed_clubs_${scopeKey}`, []);
  const [clubIn, setClubIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Flag className="w-7 h-7 text-indigo-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Padrón Federativo de Clubes Afiliados & Aranceles ARS$</h2>
            <p className="text-xs text-slate-400">Habilitación anual para torneos oficiales y recuento de deportistas fichados</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!clubIn.trim()) return;
            setClubs((p) => [{ id: `fc_${Date.now()}`, clubName: clubIn.trim(), city: 'Región Centro', athletesRegistered: 120, feeArs: 300000, inGoodStanding: false }, ...p]);
            setClubIn('');
          }}
          className="flex gap-2"
        >
          <input required value={clubIn} onChange={(e) => setClubIn(e.target.value)} placeholder="Nuevo club afiliado..." className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold cursor-pointer">+ Afiliar Club</button>
        </form>
      </div>

      <div className={`rounded-2xl border overflow-hidden ${cardCls}`}>
        <table className="w-full text-left text-xs">
          <thead className={isDark ? 'bg-slate-950 text-slate-400' : 'bg-slate-50 text-slate-500'}>
            <tr>
              <th className="px-4 py-3">Institución</th>
              <th className="px-4 py-3">Región</th>
              <th className="px-4 py-3 text-right">Fichados</th>
              <th className="px-4 py-3 text-right">Arancel Anual</th>
              <th className="px-4 py-3 text-right">Estado Torneo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-500/15">
            {clubs.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-bold">{c.clubName}</td>
                <td className="px-4 py-3 text-slate-400">{c.city}</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">{c.athletesRegistered}</td>
                <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">{formatARS(c.feeArs)}</td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => setClubs((p) => p.map((x) => (x.id === c.id ? { ...x, inGoodStanding: !x.inGoodStanding } : x)))} className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${c.inGoodStanding ? 'bg-emerald-600/15 text-emerald-500' : 'bg-rose-600 text-white'}`}>
                    {c.inGoodStanding ? 'Habilitado' : 'Deuda / Bloqueado'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ============================================================================
   6. FEDERACIONES: Calendario Federado & Preselecciones Regionales
   ============================================================================ */
interface FedSelectEvent {
  id: string;
  dateLabel: string;
  tournament: string;
  squadName: string;
  selectedAthletes: number;
  confirmed: boolean;
}

export const FederacionCalendarioSeleccionesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [events, setEvents] = useScopedState<FedSelectEvent[]>(`sp_v2_fed_sel_${scopeKey}`, []);
  const [tournIn, setTournIn] = useState('');

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div>
          <h2 className="font-display text-lg font-bold">Agenda de Selecciones Regionales & Ventanas Oficiales</h2>
          <p className="text-xs text-slate-400">Fechas protegidas de calendario oficial y citaciones de preselección</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!tournIn.trim()) return;
            setEvents((p) => [{ id: `fs_${Date.now()}`, dateLabel: 'Próxima Fecha', tournament: tournIn.trim(), squadName: 'Lista 20 Citados', selectedAthletes: 20, confirmed: false }, ...p]);
            setTournIn('');
          }}
          className="flex gap-2"
        >
          <input required value={tournIn} onChange={(e) => setTournIn(e.target.value)} placeholder="Nuevo campeonato o concentración..." className={`rounded-lg border px-3 py-2 text-xs min-w-[200px] ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer">+ Ventana</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {events.map((ev) => (
          <div key={ev.id} className={`rounded-2xl border p-5 flex items-center justify-between gap-4 ${cardCls}`}>
            <div className="space-y-1">
              <span className="font-mono text-xs font-bold text-rose-500">{ev.dateLabel}</span>
              <h3 className="font-display text-base font-bold">{ev.tournament}</h3>
              <p className="text-xs text-slate-400">{ev.squadName} · <strong className="font-mono">{ev.selectedAthletes}</strong> atletas</p>
            </div>
            <button type="button" onClick={() => setEvents((p) => p.map((x) => (x.id === ev.id ? { ...x, confirmed: !x.confirmed } : x)))} className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer shrink-0 ${ev.confirmed ? 'bg-emerald-600/15 text-emerald-500' : 'bg-amber-600 text-white'}`}>
              {ev.confirmed ? 'Lista Oficial OK' : 'Confirmar Lista'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   7. RESIDENCIAS: Pensión Juvenil & Habitaciones (Mapa Dormitorios + Toque de Queda)
   ============================================================================ */
interface DormRoom {
  room: string;
  residents: string;
  bedsUsed: number;
  bedsMax: number;
  curfewChecked: boolean;
  studyHoursOk: boolean;
}

export const ResidenciaPensionJuvenilView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [rooms, setRooms] = useScopedState<DormRoom[]>(`sp_v2_dorms_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <BedDouble className="w-7 h-7 text-cyan-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Plano de Pensión Juvenil, Camas & Control Nocturno (22:30 hs)</h2>
            <p className="text-xs text-slate-400">Distribución de habitaciones de deportistas becados, estudio y ronda nocturna</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {rooms.map((rm) => (
          <div key={rm.room} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold text-cyan-500">{rm.room}</span>
              <span className="font-mono text-xs tabular-nums">{rm.bedsUsed}/{rm.bedsMax} camas</span>
            </div>
            <p className="text-xs font-semibold min-h-[2.2rem]">{rm.residents}</p>
            <div className="space-y-1.5 pt-2 border-t border-slate-500/15">
              <button type="button" onClick={() => setRooms((p) => p.map((x) => (x.room === rm.room ? { ...x, curfewChecked: !x.curfewChecked } : x)))} className={`w-full py-1.5 rounded-lg text-xs font-bold cursor-pointer ${rm.curfewChecked ? 'bg-emerald-600/15 text-emerald-500' : 'bg-rose-600 text-white'}`}>
                {rm.curfewChecked ? 'Presentes 22:30 hs' : 'Falta Chequear Ronda'}
              </button>
              <button type="button" onClick={() => setRooms((p) => p.map((x) => (x.room === rm.room ? { ...x, studyHoursOk: !x.studyHoursOk } : x)))} className={`w-full py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${rm.studyHoursOk ? 'border border-cyan-500/30 text-cyan-500' : 'border border-amber-500/40 text-amber-500'}`}>
                {rm.studyHoursOk ? 'Hora Estudio Cumplida' : 'Tutoría Pendiente'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   8. TURISMO DEPORTIVO: Cotizador de Stages de Pretemporada
   ============================================================================ */
export const TurismoPretemporadasStagesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [delegationName, setDelegationName] = useState('');
  const [players, setPlayers] = useState(0);
  const [days, setDays] = useState(0);
  const [includeRecovery, setIncludeRecovery] = useState(true);
  const [stages, setStages] = useScopedState<Array<{ id: string; name: string; players: number; days: number; totalArs: number }>>(`sp_v2_stages_${scopeKey}`, []);

  const quoteArs = players * days * (35000 + (includeRecovery ? 6500 : 0));
  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Compass className="w-7 h-7 text-emerald-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Cotizador de Stages de Pretemporada & Delegaciones</h2>
            <p className="text-xs text-slate-400">Calculador instantáneo de paquete integral (Canchas + Pensión + Comidas + Crioterapia)</p>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center ${cardCls}`}>
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Delegación Visitante</label>
            <input value={delegationName} onChange={(e) => setDelegationName(e.target.value)} className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Integrantes ({players})</label>
            <input type="range" min={12} max={50} value={players} onChange={(e) => setPlayers(Number(e.target.value))} className="w-full accent-emerald-500 cursor-pointer" />
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Días de Stage ({days})</label>
            <input type="range" min={2} max={15} value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-full accent-emerald-500 cursor-pointer" />
          </div>
          <label className="sm:col-span-3 flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" checked={includeRecovery} onChange={(e) => setIncludeRecovery(e.target.checked)} />
            Incluir Sala Smart Gym + Tinas Crioterapia + Análisis GPS
          </label>
        </div>

        <div className={`lg:col-span-4 rounded-xl p-4 text-center space-y-2 ${isDark ? 'bg-slate-950 border border-slate-800' : 'bg-slate-50 border border-slate-200'}`}>
          <p className="text-[11px] text-slate-400">Presupuesto Estimado Stage</p>
          <p className="font-mono text-2xl font-bold text-emerald-500 tabular-nums">{formatARS(quoteArs)}</p>
          <button type="button" onClick={() => setStages((p) => [{ id: `st_${Date.now()}`, name: delegationName, players, days, totalArs: quoteArs }, ...p])} className="w-full py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
            Guardar Propuesta
          </button>
        </div>
      </div>

      <div className={`rounded-2xl border divide-y divide-slate-500/15 ${cardCls}`}>
        {stages.map((s) => (
          <div key={s.id} className="px-4 py-3 flex items-center justify-between text-xs">
            <div>
              <p className="font-bold">{s.name}</p>
              <p className="text-slate-400">{s.players} personas · {s.days} días</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono font-bold text-emerald-500 tabular-nums">{formatARS(s.totalArs)}</span>
              <button type="button" onClick={() => setStages((p) => p.filter((x) => x.id !== s.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   9. MARKETING: Embudo de Captación & Referidos (Kanban 3 Etapas)
   ============================================================================ */
interface LeadCard {
  id: string;
  name: string;
  channel: string;
  stage: 'Contacto Nuevo' | 'Clase de Prueba' | 'Socio Convertido';
}

export const MarketingCampanasCaptacionView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [leads, setLeads] = useScopedState<LeadCard[]>(`sp_v2_leads_funnel_${scopeKey}`, []);
  const [leadIn, setLeadIn] = useState('');

  const stages: Array<LeadCard['stage']> = ['Contacto Nuevo', 'Clase de Prueba', 'Socio Convertido'];
  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  const nextStage = (id: string) => {
    setLeads((p) =>
      p.map((l) => {
        if (l.id !== id) return l;
        const idx = stages.indexOf(l.stage);
        return { ...l, stage: stages[Math.min(stages.length - 1, idx + 1)] };
      })
    );
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Megaphone className="w-7 h-7 text-rose-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Embudo de Captación de Socios & Programa de Referidos</h2>
            <p className="text-xs text-slate-400">Tasa de conversión actual: {Math.round((leads.filter((l) => l.stage === 'Socio Convertido').length / Math.max(1, leads.length)) * 100)}%</p>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!leadIn.trim()) return;
            setLeads((p) => [{ id: `ld_${Date.now()}`, name: leadIn.trim(), channel: 'Referido / Web', stage: 'Contacto Nuevo' }, ...p]);
            setLeadIn('');
          }}
          className="flex gap-2"
        >
          <input required value={leadIn} onChange={(e) => setLeadIn(e.target.value)} placeholder="Nuevo interesado + disciplina..." className={`rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer">+ Lead</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stages.map((st) => (
          <div key={st} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex justify-between items-center border-b border-slate-500/20 pb-2">
              <h3 className="font-display text-sm font-bold">{st}</h3>
              <span className="font-mono text-xs font-bold text-rose-500">{leads.filter((l) => l.stage === st).length}</span>
            </div>
            <div className="space-y-2.5">
              {leads.filter((l) => l.stage === st).map((l) => (
                <div key={l.id} className={`rounded-xl border p-3 space-y-2 ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                  <p className="text-xs font-bold">{l.name}</p>
                  <p className="text-[11px] text-slate-400">{l.channel}</p>
                  <div className="flex justify-between items-center">
                    {st !== 'Socio Convertido' ? (
                      <button type="button" onClick={() => nextStage(l.id)} className="px-2.5 py-1 rounded bg-emerald-600/15 text-emerald-500 text-[11px] font-bold cursor-pointer">Avanzar Etapa →</button>
                    ) : (
                      <span className="text-[11px] text-emerald-500 font-bold">Alta Completa</span>
                    )}
                    <button type="button" onClick={() => setLeads((p) => p.filter((x) => x.id !== l.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   10. MARKETING: Palcos VIP & Hospitality Matchday
   ============================================================================ */
interface VipBox {
  boxNumber: string;
  holder: string;
  guests: number;
  maxGuests: number;
  cateringReady: boolean;
  annualArs: number;
}

export const MarketingHospitalityPalcosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [boxes, setBoxes] = useScopedState<VipBox[]>(`sp_v2_vip_boxes_${scopeKey}`, []);

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Crown className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Mapa de Palcos VIP, Abonos Anuales & Hospitality Matchday</h2>
            <p className="text-xs text-slate-400">Valuación total cartera VIP: <strong className="font-mono text-amber-500">{formatARS(boxes.reduce((s, b) => s + b.annualArs, 0))}</strong></p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {boxes.map((bx) => (
          <div key={bx.boxNumber} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex justify-between items-center">
              <span className="font-mono text-sm font-bold text-amber-500">{bx.boxNumber}</span>
              <span className="font-mono text-xs font-bold tabular-nums">{formatARS(bx.annualArs)}/año</span>
            </div>
            <h3 className="font-display text-base font-bold">{bx.holder}</h3>
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono tabular-nums">Acreditados: {bx.guests}/{bx.maxGuests}</span>
              <button type="button" onClick={() => setBoxes((p) => p.map((x) => (x.boxNumber === bx.boxNumber ? { ...x, cateringReady: !x.cateringReady } : x)))} className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${bx.cateringReady ? 'bg-emerald-600/15 text-emerald-500' : 'bg-amber-600 text-white'}`}>
                {bx.cateringReady ? 'Catering VIP Listo' : 'Confirmar Catering'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
