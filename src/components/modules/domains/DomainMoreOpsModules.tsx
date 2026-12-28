import React, { useState } from 'react';
import {
  Banknote,
  Check,
  ClipboardCopy,
  CloudRain,
  Download,
  Droplets,
  Film,
  MessageCircle,
  Newspaper,
  Plus,
  Trash2,
  Trophy,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { buildDomainWaLink, exportDomainCsv, formatARS, useScopedState } from './domainUtils';

/* ============================================================================
   1. Estado de Canchas, Clima & Reprogramación (Weather Radar + Pitch Tiles)
   ============================================================================ */
type FieldStatus = 'Habilitada' | 'Precaución / Barro' | 'Suspendida por Lluvia' | 'Mantenimiento';

interface FieldSlot {
  id: string;
  fieldName: string;
  surface: string;
  reprogrammedTime: string;
  status: FieldStatus;
  notes: string;
}

export const ProtocoloLluviaCanchasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const [fields, setFields] = useScopedState<FieldSlot[]>(`sp_v2_canchas_${scopeKey}`, []);
  const [rainMm, setRainMm] = useScopedState<number>(`sp_v2_rain_mm_${scopeKey}`, 0);

  const bulletinText =
    `PARTE DE CANCHAS (${activeInstitution.name} · Lluvia ${rainMm}mm): ` +
    fields.map((f) => `${f.fieldName}: ${f.status} (${f.reprogrammedTime}hs)`).join(' | ');

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <CloudRain className="w-7 h-7 text-sky-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Mapa de Habilitación de Canchas & Alerta Meteorológica</h2>
            <p className={`text-xs ${mutedCls}`}>Semáforo por superficie, ajuste horario ante precipitaciones y parte por WhatsApp</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className={`px-3 py-1.5 rounded-xl border text-xs ${isDark ? 'border-slate-700' : 'border-slate-300'}`}>
            <span className={`${mutedCls} mr-2`}>Precipitación:</span>
            <strong className="font-mono text-sky-500 tabular-nums">{rainMm} mm</strong>
            <input type="range" min={0} max={60} value={rainMm} onChange={(e) => setRainMm(Number(e.target.value))} className="ml-2 w-24 accent-sky-500 align-middle cursor-pointer" />
          </div>
          <a href={buildDomainWaLink(bulletinText)} target="_blank" rel="noreferrer" className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap">
            <MessageCircle className="w-3.5 h-3.5" /> Difundir Parte Clima
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {fields.map((f) => (
          <div key={f.id} className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-semibold uppercase ${mutedCls}`}>{f.surface}</span>
              <input
                type="time"
                value={f.reprogrammedTime}
                onChange={(e) => setFields((p) => p.map((x) => (x.id === f.id ? { ...x, reprogrammedTime: e.target.value } : x)))}
                className={`font-mono text-xs bg-transparent border rounded px-2 py-0.5 ${isDark ? 'border-slate-700' : 'border-slate-300'}`}
              />
            </div>
            <p className="font-bold text-base">{f.fieldName}</p>
            <p className={`text-xs ${mutedCls}`}>{f.notes}</p>
            <div className="grid grid-cols-2 gap-1.5 pt-2">
              {(['Habilitada', 'Precaución / Barro', 'Suspendida por Lluvia', 'Mantenimiento'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFields((p) => p.map((x) => (x.id === f.id ? { ...x, status: st } : x)))}
                  className={`py-1.5 px-2 rounded-lg text-[10px] font-bold cursor-pointer ${
                    f.status === st
                      ? st === 'Habilitada'
                        ? 'bg-emerald-600 text-white'
                        : st === 'Precaución / Barro'
                        ? 'bg-amber-600 text-white'
                        : 'bg-rose-600 text-white'
                      : isDark
                      ? 'border border-slate-700 text-slate-400'
                      : 'border border-slate-300 text-slate-600'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   2. Clips Tácticos & Correcciones por Jugador (Video Timecode Workbench)
   ============================================================================ */
interface TacticalClip {
  id: string;
  title: string;
  player: string;
  phase: 'Ofensiva' | 'Defensiva' | 'Transición' | 'ABP';
  timestamp: string;
  feedback: string;
  reviewed: boolean;
}

export const BancoVideosAnalisisView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [clips, setClips] = useScopedState<TacticalClip[]>(`sp_v2_clips_${scopeKey}`, []);
  const [phaseFilter, setPhaseFilter] = useState<'Todas' | TacticalClip['phase']>('Todas');
  const [title, setTitle] = useState('');
  const [player, setPlayer] = useState('');
  const [timestamp, setTimestamp] = useState('00:00');
  const [feedback, setFeedback] = useState('');

  const addClip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setClips((p) => [{ id: `c-${Date.now()}`, title: title.trim(), player: player.trim() || 'Plantel', phase: phaseFilter === 'Todas' ? 'Ofensiva' : phaseFilter, timestamp, feedback: feedback.trim(), reviewed: false }, ...p]);
    setTitle('');
    setFeedback('');
  };

  const visible = phaseFilter === 'Todas' ? clips : clips.filter((c) => c.phase === phaseFilter);
  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left 5 cols: Timecode Tagging Studio */}
      <form onSubmit={addClip} className={`lg:col-span-5 rounded-2xl border p-5 space-y-3.5 ${cardCls}`}>
        <div className="flex items-center gap-2.5">
          <Film className="w-6 h-6 text-rose-500" />
          <div>
            <h2 className="font-display text-base font-bold">Marcador de Video Táctico</h2>
            <p className={`text-[11px] ${mutedCls}`}>Etiquetado rápido por momento del juego</p>
          </div>
        </div>

        <div>
          <label className={`text-[11px] block mb-1 ${mutedCls}`}>Título del Clip / Jugada</label>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Presión tras pérdida sector medio" className={`w-full rounded-xl border px-3 py-2 text-xs ${inputCls}`} />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Jugador</label>
            <input value={player} onChange={(e) => setPlayer(e.target.value)} placeholder="Nombre..." className={`w-full rounded-xl border px-3 py-2 text-xs ${inputCls}`} />
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Minuto (MM:SS)</label>
            <input value={timestamp} onChange={(e) => setTimestamp(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-xs font-mono ${inputCls}`} />
          </div>
        </div>

        <div>
          <label className={`text-[11px] block mb-1 ${mutedCls}`}>Corrección Técnica</label>
          <textarea rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Indicaciones para el jugador..." className={`w-full rounded-xl border px-3 py-2 text-xs ${inputCls}`} />
        </div>

        <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer">
          + Marcar Clip en Línea de Tiempo
        </button>
      </form>

      {/* Right 7 cols: Phase Scrubber + Clips */}
      <div className="lg:col-span-7 space-y-3.5">
        <div className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-2 ${cardCls}`}>
          <div className="flex flex-wrap gap-1.5">
            {(['Todas', 'Ofensiva', 'Defensiva', 'Transición', 'ABP'] as const).map((ph) => (
              <button
                key={ph}
                type="button"
                onClick={() => setPhaseFilter(ph)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  phaseFilter === ph ? 'bg-rose-600 text-white' : isDark ? 'border border-slate-700 text-slate-400' : 'border border-slate-300 text-slate-600'
                }`}
              >
                {ph}
              </button>
            ))}
          </div>
          <span className={`font-mono text-xs ${mutedCls}`}>{visible.length} clips</span>
        </div>

        <div className="space-y-3">
          {visible.map((c) => (
            <div key={c.id} className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-rose-500/20 text-rose-500">{c.timestamp}</span>
                  <span className={`text-[11px] px-2 py-0.5 rounded ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'}`}>{c.phase}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setClips((p) => p.map((x) => (x.id === c.id ? { ...x, reviewed: !x.reviewed } : x)))}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${c.reviewed ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-500/20 text-amber-500'}`}
                  >
                    {c.reviewed ? 'Visto por Jugador' : 'Pendiente Lectura'}
                  </button>
                  <button type="button" onClick={() => setClips((p) => p.filter((x) => x.id !== c.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <p className="font-bold text-sm">{c.title}</p>
              <p className="text-xs text-sky-500 font-semibold">{c.player}</p>
              <p className={`text-xs ${mutedCls}`}>{c.feedback}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   3. Tabla de Posiciones, Goleadores & Valla Invicta (8/4 Asymmetric Competition)
   ============================================================================ */
interface LeagueTeam {
  id: string;
  team: string;
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
}

export const TorneoGoleadoresTablasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [teams, setTeams] = useScopedState<LeagueTeam[]>(`sp_v2_standings_${scopeKey}`, []);
  const [scorers, setScorers] = useScopedState<Array<{ id: string; player: string; goals: number; assists: number }>>(`sp_v2_scorers_${scopeKey}`, []);

  const sortedTeams = [...teams].sort((a, b) => (b.pg * 3 + b.pe) - (a.pg * 3 + a.pe) || (b.gf - b.gc) - (a.gf - a.gc));
  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  const recordResult = (id: string, outcome: 'W' | 'D' | 'L') => {
    setTeams((p) =>
      p.map((t) => {
        if (t.id !== id) return t;
        if (outcome === 'W') return { ...t, pj: t.pj + 1, pg: t.pg + 1, gf: t.gf + 2, gc: t.gc + 1 };
        if (outcome === 'D') return { ...t, pj: t.pj + 1, pe: t.pe + 1, gf: t.gf + 1, gc: t.gc + 1 };
        return { ...t, pj: t.pj + 1, pp: t.pp + 1, gc: t.gc + 1 };
      })
    );
  };

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Trophy className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Centro de Competición: Tabla Oficial & Bota de Oro</h2>
            <p className={`text-xs ${mutedCls}`}>Ordenamiento automático por puntos y diferencia de gol + ranking de goleadores</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            exportDomainCsv('tabla_posiciones.csv', [
              ['Club', 'PJ', 'PG', 'PE', 'PP', 'GF', 'GC', 'PTS'],
              ...sortedTeams.map((t) => [t.team, t.pj, t.pg, t.pe, t.pp, t.gf, t.gc, t.pg * 3 + t.pe]),
            ])
          }
          className={`px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
            isDark ? 'border-slate-700' : 'border-slate-300'
          }`}
        >
          <Download className="w-3.5 h-3.5" /> CSV
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-8 rounded-2xl border overflow-x-auto ${cardCls}`}>
          <table className="w-full text-xs text-left">
            <thead className={isDark ? 'bg-slate-950/70 text-slate-400' : 'bg-slate-50 text-slate-600'}>
              <tr>
                <th className="py-3 px-3">#</th>
                <th className="py-3 px-3">Club</th>
                <th className="py-3 px-2 text-center">PJ</th>
                <th className="py-3 px-2 text-center">G-E-P</th>
                <th className="py-3 px-2 text-center">DG</th>
                <th className="py-3 px-3 text-right">PTS</th>
                <th className="py-3 px-3 text-right">Simular Fecha</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-slate-800/60' : 'divide-slate-200/80'}`}>
              {sortedTeams.map((tm, idx) => (
                <tr key={tm.id} className={idx === 0 ? 'bg-emerald-500/10' : ''}>
                  <td className="py-3 px-3 font-mono font-bold">{idx + 1}</td>
                  <td className="py-3 px-3 font-bold">{tm.team}</td>
                  <td className="py-3 px-2 text-center font-mono tabular-nums">{tm.pj}</td>
                  <td className="py-3 px-2 text-center font-mono tabular-nums">{tm.pg}-{tm.pe}-{tm.pp}</td>
                  <td className="py-3 px-2 text-center font-mono tabular-nums">{tm.gf - tm.gc >= 0 ? `+${tm.gf - tm.gc}` : tm.gf - tm.gc}</td>
                  <td className="py-3 px-3 text-right font-mono font-black text-emerald-500 tabular-nums">{tm.pg * 3 + tm.pe}</td>
                  <td className="py-3 px-3 text-right space-x-1 whitespace-nowrap">
                    <button type="button" onClick={() => recordResult(tm.id, 'W')} className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold cursor-pointer">+G</button>
                    <button type="button" onClick={() => recordResult(tm.id, 'D')} className="px-2 py-0.5 rounded bg-amber-600 text-white text-[10px] font-bold cursor-pointer">+E</button>
                    <button type="button" onClick={() => recordResult(tm.id, 'L')} className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer">+P</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className={`lg:col-span-4 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <h3 className="text-sm font-bold">Goleadores & Asistencias</h3>
          {scorers.map((sc, idx) => (
            <div key={sc.id} className={`rounded-xl border p-3 flex items-center justify-between ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <div>
                <p className="font-bold text-xs">#{idx + 1} · {sc.player}</p>
                <p className={`text-[11px] font-mono tabular-nums ${mutedCls}`}>{sc.goals} Goles · {sc.assists} Asist.</p>
              </div>
              <button
                type="button"
                onClick={() => setScorers((p) => p.map((x) => (x.id === sc.id ? { ...x, goals: x.goals + 1 } : x)))}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-500 text-[11px] font-bold cursor-pointer"
              >
                +1 Gol
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. Control de Hidratación & Peso Pre/Post Entreno (Weigh-In Bench)
   ============================================================================ */
interface HydrationRow {
  id: string;
  athlete: string;
  preKg: number;
  postKg: number;
}

export const ControlHidratacionPesoView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [rows, setRows] = useScopedState<HydrationRow[]>(`sp_v2_hidratacion_${scopeKey}`, []);

  const [athlete, setAthlete] = useState('');
  const [preKg, setPreKg] = useState(0);
  const [postKg, setPostKg] = useState(0);

  const lossPct = +(((preKg - postKg) / Math.max(1, preKg)) * 100).toFixed(2);
  const fluidMl = Math.max(0, Math.round((preKg - postKg) * 1500));

  const addRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!athlete.trim()) return;
    setRows((p) => [{ id: `h-${Date.now()}`, athlete: athlete.trim(), preKg, postKg }, ...p]);
    setAthlete('');
  };

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Droplets className="w-7 h-7 text-cyan-500" />
            <div>
              <h2 className="font-display text-lg font-bold">Báscula Pre/Post Entreno & Prescripción de Rehidratación (150%)</h2>
              <p className={`text-xs ${mutedCls}`}>Calcula pérdida hídrica porcentual y mililitros exactos de reposición</p>
            </div>
          </div>
          <div className={`px-4 py-2 rounded-xl border text-right ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
            <p className={`text-[10px] uppercase ${mutedCls}`}>Déficit Preview · Reposición</p>
            <p className={`font-mono font-bold text-sm tabular-nums ${lossPct >= 2 ? 'text-rose-500' : lossPct >= 1 ? 'text-amber-500' : 'text-emerald-500'}`}>
              -{lossPct}% · Tomar {fluidMl} ml
            </p>
          </div>
        </div>

        <form onSubmit={addRow} className={`grid grid-cols-1 md:grid-cols-4 gap-3 items-end pt-3 border-t ${isDark ? 'border-slate-800' : 'border-slate-200'}`}>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Deportista</label>
            <input required value={athlete} onChange={(e) => setAthlete(e.target.value)} placeholder="Nombre..." className={`w-full rounded-xl border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Peso Pre ({preKg} kg)</label>
            <input type="number" step="0.1" value={preKg} onChange={(e) => setPreKg(Number(e.target.value))} className={`w-full rounded-xl border px-3 py-2 text-xs font-mono tabular-nums ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Peso Post ({postKg} kg)</label>
            <input type="number" step="0.1" value={postKg} onChange={(e) => setPostKg(Number(e.target.value))} className={`w-full rounded-xl border px-3 py-2 text-xs font-mono tabular-nums ${isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300'}`} />
          </div>
          <button type="submit" className="py-2 rounded-xl bg-cyan-600 text-white text-xs font-bold cursor-pointer">+ Registrar Pesaje</button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {rows.map((r) => {
          const pct = +(((r.preKg - r.postKg) / Math.max(1, r.preKg)) * 100).toFixed(2);
          const ml = Math.max(0, Math.round((r.preKg - r.postKg) * 1500));
          return (
            <div key={r.id} className={`rounded-2xl border p-4 space-y-2 ${cardCls}`}>
              <div className="flex justify-between items-center">
                <p className="font-bold text-sm">{r.athlete}</p>
                <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold ${pct >= 2 ? 'bg-rose-500/20 text-rose-500' : pct >= 1 ? 'bg-amber-500/20 text-amber-500' : 'bg-emerald-500/20 text-emerald-500'}`}>
                  -{pct}%
                </span>
              </div>
              <p className={`text-xs font-mono tabular-nums ${mutedCls}`}>{r.preKg} kg → {r.postKg} kg</p>
              <div className="flex items-center justify-between pt-1">
                <p className="text-xs font-bold text-cyan-500">Rehidratar: {ml} ml</p>
                <button type="button" onClick={() => setRows((p) => p.filter((x) => x.id !== r.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   5. Caja Chica de Buffet & Arqueo de Turno (Split POS Quick Pad + Ticket Tape)
   ============================================================================ */
interface PosMovement {
  id: string;
  concept: string;
  type: 'Ingreso' | 'Egreso';
  method: 'Efectivo' | 'QR / MP' | 'Transferencia';
  amount: number;
}

export const CajaChicaBuffetTurnosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [openingCash] = useScopedState<number>(`sp_v2_buffet_open_${scopeKey}`, 0);
  const [moves, setMoves] = useScopedState<PosMovement[]>(`sp_v2_buffet_moves_${scopeKey}`, []);
  const [concept, setConcept] = useState('');
  const [type, setType] = useState<'Ingreso' | 'Egreso'>('Ingreso');
  const [method, setMethod] = useState<PosMovement['method']>('Efectivo');
  const [amount, setAmount] = useState(0);

  const totalIn = moves.filter((m) => m.type === 'Ingreso').reduce((a, b) => a + b.amount, 0);
  const totalOut = moves.filter((m) => m.type === 'Egreso').reduce((a, b) => a + b.amount, 0);
  const netBalance = openingCash + totalIn - totalOut;

  const addMove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!concept.trim()) return;
    setMoves((p) => [{ id: `m-${Date.now()}`, concept: concept.trim(), type, method, amount }, ...p]);
    setConcept('');
  };

  const quickSale = (label: string, price: number) => {
    setMoves((p) => [{ id: `m-${Date.now()}`, concept: label, type: 'Ingreso', method, amount: price }, ...p]);
  };

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left 5 cols: Quick POS Pad + Manual Ticket */}
      <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-4 ${cardCls}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Banknote className="w-6 h-6 text-emerald-500" />
            <div>
              <h2 className="font-display text-base font-bold">Mostrador Buffet POS</h2>
              <p className={`text-[11px] ${mutedCls}`}>Apertura base: {formatARS(openingCash)}</p>
            </div>
          </div>
          <p className="font-mono text-lg font-black text-emerald-500 tabular-nums">{formatARS(netBalance)}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            ['Agua Mineral 500ml', 1800],
            ['Isotónica + Cereal', 3600],
            ['Sánguche Mila/Choripán', 6800],
            ['Café + 2 Medialunas', 3200],
          ].map(([lbl, pr]) => (
            <button
              key={String(lbl)}
              type="button"
              onClick={() => quickSale(String(lbl), Number(pr))}
              className={`rounded-xl border p-2.5 text-left cursor-pointer transition hover:border-emerald-500 ${
                isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <p className="text-xs font-bold">{lbl}</p>
              <p className="font-mono text-[11px] text-emerald-500 font-bold tabular-nums">{formatARS(Number(pr))}</p>
            </button>
          ))}
        </div>

        <form onSubmit={addMove} className="space-y-2.5 pt-2 border-t border-slate-500/20">
          <input required value={concept} onChange={(e) => setConcept(e.target.value)} placeholder="Otro concepto venta o compra..." className={`w-full rounded-xl border px-3 py-2 text-xs ${inputCls}`} />
          <div className="grid grid-cols-3 gap-2">
            <select value={type} onChange={(e) => setType(e.target.value as 'Ingreso' | 'Egreso')} className={`rounded-xl border px-2 py-2 text-xs ${inputCls}`}>
              <option>Ingreso</option>
              <option>Egreso</option>
            </select>
            <select value={method} onChange={(e) => setMethod(e.target.value as PosMovement['method'])} className={`rounded-xl border px-2 py-2 text-xs ${inputCls}`}>
              <option>Efectivo</option>
              <option>QR / MP</option>
              <option>Transferencia</option>
            </select>
            <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} className={`rounded-xl border px-2 py-2 text-xs font-mono tabular-nums ${inputCls}`} />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Emitir Ticket Manual
          </button>
        </form>
      </div>

      {/* Right 7 cols: Chronological Drawer Tape */}
      <div className={`lg:col-span-7 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold">Cinta de Arqueo del Turno ({moves.length} tickets)</h3>
          <span className="font-mono text-xs text-emerald-500 tabular-nums">+{formatARS(totalIn)} / -{formatARS(totalOut)}</span>
        </div>
        <div className={`divide-y ${isDark ? 'divide-slate-800/60' : 'divide-slate-200/80'}`}>
          {moves.map((m) => (
            <div key={m.id} className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold">{m.concept}</p>
                <p className={`text-[11px] ${mutedCls}`}>{m.method}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`font-mono font-bold tabular-nums ${m.type === 'Ingreso' ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {m.type === 'Ingreso' ? '+' : '-'}{formatARS(m.amount)}
                </span>
                <button type="button" onClick={() => setMoves((p) => p.filter((x) => x.id !== m.id))} className="text-rose-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   6. Sala de Prensa & Copywriter Oficial de Partidos (Editorial Studio)
   ============================================================================ */
export const SalaPrensaPartidosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const [headline, setHeadline] = useScopedState<string>(`sp_v2_press_hl_${scopeKey}`, '');
  const [scoreSummary, setScoreSummary] = useScopedState<string>(`sp_v2_press_sc_${scopeKey}`, '');
  const [coachQuote, setCoachQuote] = useScopedState<string>(`sp_v2_press_qt_${scopeKey}`, '');
  const [tone, setTone] = useState<'Crónica Post-Partido' | 'Gacetilla Institucional' | 'Post Redes'>('Crónica Post-Partido');
  const [copied, setCopied] = useState(false);

  const generatedCopy =
    tone === 'Post Redes'
      ? `¡VICTORIA EN CASA!\n${headline}\nMarcador: ${scoreSummary}\n"${coachQuote}"\n#${activeInstitution.crestInitials} #SportPro`
      : `PARTE DE PRENSA OFICIAL — ${activeInstitution.name.toUpperCase()}\n\n${headline}\nResultado: ${scoreSummary}\n\nDeclaraciones post-partido: "${coachQuote}"`;

  const copyText = () => {
    navigator.clipboard?.writeText(generatedCopy).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const cardCls = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-slate-50 border-slate-300 text-slate-900';
  const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Newspaper className="w-7 h-7 text-indigo-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Estudio de Gacetillas, Crónica de Partido & Copy Oficial</h2>
            <p className={`text-xs ${mutedCls}`}>Redacción instantánea para medios, radios y redes sociales con copiado en 1 clic</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className={`lg:col-span-6 rounded-2xl border p-4 space-y-3 ${cardCls}`}>
          <div className="flex flex-wrap gap-1.5">
            {(['Crónica Post-Partido', 'Gacetilla Institucional', 'Post Redes'] as const).map((t) => (
              <button key={t} type="button" onClick={() => setTone(t)} className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${tone === t ? 'bg-indigo-600 text-white' : isDark ? 'border border-slate-700 text-slate-400' : 'border border-slate-300 text-slate-600'}`}>
                {t}
              </button>
            ))}
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Titular Principal</label>
            <input value={headline} onChange={(e) => setHeadline(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-xs ${inputCls}`} />
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Síntesis / Goles</label>
            <input value={scoreSummary} onChange={(e) => setScoreSummary(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-xs ${inputCls}`} />
          </div>
          <div>
            <label className={`text-[11px] block mb-1 ${mutedCls}`}>Cita DT / Capitán</label>
            <textarea rows={3} value={coachQuote} onChange={(e) => setCoachQuote(e.target.value)} className={`w-full rounded-xl border px-3 py-2 text-xs ${inputCls}`} />
          </div>
        </div>

        <div className={`lg:col-span-6 rounded-2xl border p-5 flex flex-col justify-between space-y-4 ${cardCls}`}>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-indigo-500 font-bold mb-2">Vista Previa Lista para Difundir</p>
            <pre className={`whitespace-pre-wrap font-sans text-xs leading-relaxed p-4 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'}`}>{generatedCopy}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copyText} className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5">
              {copied ? <Check className="w-4 h-4" /> : <ClipboardCopy className="w-4 h-4" />}
              {copied ? 'Copiado al Portapapeles' : 'Copiar Gacetilla'}
            </button>
            <a href={buildDomainWaLink(generatedCopy)} target="_blank" rel="noreferrer" className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4" /> Enviar WhatsApp Prensa
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
