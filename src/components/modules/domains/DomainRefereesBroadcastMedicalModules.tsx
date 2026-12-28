import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ClipboardCopy,
  Download,
  Film,
  Footprints,
  Gavel,
  HeartPulse,
  Image as ImageIcon,
  MessageCircle,
  Mic,
  Plus,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Tv,
  Video,
} from 'lucide-react';
import { useSportPro } from '../../../context/SportProContext';
import { buildDomainWaLink, exportDomainCsv, formatARS, useScopedState } from './domainUtils';

/* ============================================================================
   1. ÁREA 39: Designaciones de Ternas & Aranceles Arbitrales
   ============================================================================ */
interface RefAssignment {
  id: string;
  matchTitle: string;
  kickoff: string;
  pitch: string;
  referee: string;
  assistant1: string;
  assistant2: string;
  baseFee: number;
  travelAllowance: number;
  paid: boolean;
}

export const ArbDesignacionesArancelesView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const [items, setItems] = useScopedState<RefAssignment[]>(`sp_v2_arb_ternas_${scopeKey}`, []);

  const [matchTitle, setMatchTitle] = useState('');
  const [kickoff, setKickoff] = useState('');
  const [pitch, setPitch] = useState('');
  const [referee, setReferee] = useState('');
  const [assistant1, setAssistant1] = useState('');
  const [assistant2, setAssistant2] = useState('');
  const [baseFee, setBaseFee] = useState(0);
  const [travelAllowance, setTravelAllowance] = useState(0);

  const totalPending = items.filter((i) => !i.paid).reduce((acc, i) => acc + i.baseFee + i.travelAllowance, 0);
  const totalSettled = items.filter((i) => i.paid).reduce((acc, i) => acc + i.baseFee + i.travelAllowance, 0);

  const addAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchTitle.trim() || !referee.trim()) return;
    setItems((prev) => [
      {
        id: `arb-${Date.now()}`,
        matchTitle: matchTitle.trim(),
        kickoff,
        pitch,
        referee: referee.trim(),
        assistant1: assistant1.trim() || 'Por confirmar (L1)',
        assistant2: assistant2.trim() || 'Por confirmar (L2)',
        baseFee,
        travelAllowance,
        paid: false,
      },
      ...prev,
    ]);
    setMatchTitle('');
    setReferee('');
    setAssistant1('');
    setAssistant2('');
  };

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
  const inputCls = isDark ? 'bg-slate-950 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Gavel className="w-7 h-7 text-amber-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Colegio de Árbitros: Designaciones de Ternas & Liquidación</h2>
            <p className="text-xs text-slate-400">Asignación de juez principal, asistentes y cálculo de arancel + viáticos por jornada</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Pendiente de Pago</p>
            <p className="text-lg font-bold tabular-nums text-amber-500">{formatARS(totalPending)}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Liquidado</p>
            <p className="text-lg font-bold tabular-nums text-emerald-500">{formatARS(totalSettled)}</p>
          </div>
          <button
            type="button"
            onClick={() =>
              exportDomainCsv('liquidacion_arbitros.csv', [
                ['Encuentro', 'Horario', 'Escenario', 'Principal', 'Asistente 1', 'Asistente 2', 'Arancel', 'Viaticos', 'Total', 'Estado'],
                ...items.map((i) => [
                  i.matchTitle,
                  i.kickoff,
                  i.pitch,
                  i.referee,
                  i.assistant1,
                  i.assistant2,
                  i.baseFee,
                  i.travelAllowance,
                  i.baseFee + i.travelAllowance,
                  i.paid ? 'Liquidado' : 'Pendiente',
                ]),
              ])
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-600/40 text-xs font-semibold hover:bg-slate-800/40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Exportar Planilla
          </button>
        </div>
      </div>

      {/* Add quick assignment strip */}
      <form onSubmit={addAssignment} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end ${cardCls}`}>
        <div className="md:col-span-2">
          <label className="text-[11px] text-slate-400 block mb-1">Partido / Categoría</label>
          <input value={matchTitle} onChange={(e) => setMatchTitle(e.target.value)} placeholder="Ej: Juveniles A — CAV vs River Sur" className={`w-full rounded-lg border px-3 py-2 text-xs ${inputCls}`} />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Árbitro Principal</label>
          <input value={referee} onChange={(e) => setReferee(e.target.value)} placeholder="Nombre juez" className={`w-full rounded-lg border px-3 py-2 text-xs ${inputCls}`} />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Asistentes (L1 / L2)</label>
          <input value={assistant1} onChange={(e) => setAssistant1(e.target.value)} placeholder="L1 / Mesa" className={`w-full rounded-lg border px-3 py-2 text-xs ${inputCls}`} />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Arancel + Viáticos (ARS)</label>
          <div className="flex gap-1.5">
            <input type="number" value={baseFee} onChange={(e) => setBaseFee(Number(e.target.value))} className={`w-1/2 rounded-lg border px-2 py-2 text-xs tabular-nums ${inputCls}`} />
            <input type="number" value={travelAllowance} onChange={(e) => setTravelAllowance(Number(e.target.value))} className={`w-1/2 rounded-lg border px-2 py-2 text-xs tabular-nums ${inputCls}`} />
          </div>
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Designar Terna
        </button>
      </form>

      {/* Settlement Ledger Table */}
      <div className={`rounded-2xl border overflow-x-auto ${cardCls}`}>
        <table className="w-full text-xs text-left">
          <thead className={isDark ? 'bg-slate-950/70 text-slate-400' : 'bg-slate-50 text-slate-600'}>
            <tr>
              <th className="py-3 px-4 font-semibold">Jornada & Escenario</th>
              <th className="py-3 px-4 font-semibold">Terna / Oficiales Designados</th>
              <th className="py-3 px-4 font-semibold text-right">Arancel</th>
              <th className="py-3 px-4 font-semibold text-right">Viáticos</th>
              <th className="py-3 px-4 font-semibold text-right">Total Terna</th>
              <th className="py-3 px-4 font-semibold text-center">Estado / Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/40">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-slate-800/20">
                <td className="py-3 px-4">
                  <p className="font-bold">{item.matchTitle}</p>
                  <p className="text-[11px] text-slate-400">{item.kickoff} · {item.pitch}</p>
                </td>
                <td className="py-3 px-4">
                  <p className="font-semibold text-amber-400">{item.referee}</p>
                  <p className="text-[11px] text-slate-400">{item.assistant1} · {item.assistant2}</p>
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums">{formatARS(item.baseFee)}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-400">{formatARS(item.travelAllowance)}</td>
                <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">{formatARS(item.baseFee + item.travelAllowance)}</td>
                <td className="py-3 px-4">
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setItems((p) => p.map((x) => (x.id === item.id ? { ...x, paid: !x.paid } : x)))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        item.paid ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {item.paid ? 'Liquidado' : 'Marcar Pagado'}
                    </button>
                    <a
                      href={buildDomainWaLink(`Designación ${activeInstitution.name}: ${item.matchTitle} (${item.kickoff} · ${item.pitch}). Juez: ${item.referee}, ${item.assistant1}, ${item.assistant2}. Total terna: ${formatARS(item.baseFee + item.travelAllowance)}.`)}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg border border-slate-700 text-emerald-400 hover:bg-emerald-500/10"
                      title="Enviar citación por WhatsApp"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                    <button type="button" onClick={() => setItems((p) => p.filter((x) => x.id !== item.id))} className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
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
   2. ÁREA 39: Mesa de Control, Planilleros & Revisión VAR/Video
   ============================================================================ */
interface TableDutySlot {
  id: string;
  role: string;
  officialName: string;
  checkedIn: boolean;
  station: string;
}

interface ReviewIncident {
  id: string;
  minute: string;
  period: string;
  type: 'Gol / Validez' | 'Falta Táctica / Tarjeta' | 'Cronómetro / 24s' | 'Fuera de Juego';
  verdict: 'Confirmado' | 'Rectificado' | 'En Revisión';
  note: string;
}

export const ArbMesasPlanillasVarView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [duties, setDuties] = useScopedState<TableDutySlot[]>(`sp_v2_mesa_duties_${scopeKey}`, []);
  const [incidents, setIncidents] = useScopedState<ReviewIncident[]>(`sp_v2_var_log_${scopeKey}`, []);

  const [minute, setMinute] = useState('');
  const [period, setPeriod] = useState('2° Tiempo');
  const [type, setType] = useState<ReviewIncident['type']>('Gol / Validez');
  const [note, setNote] = useState('');

  const addIncident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    setIncidents((p) => [{ id: `v-${Date.now()}`, minute, period, type, verdict: 'En Revisión', note: note.trim() }, ...p]);
    setNote('');
  };

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div>
          <h2 className="font-display text-lg font-bold">Mesa de Control, Oficiales de Tablero & Bitácora Video-Revisión</h2>
          <p className="text-xs text-slate-400">Check-in de oficiales de mesa en cancha y registro minuto a minuto de revisiones reglamentarias</p>
        </div>
        <span className="text-xs font-mono font-bold tabular-nums px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200">
          {duties.filter((d) => d.checkedIn).length} / {duties.length} Puestos Cubiertos
        </span>
      </div>

      {/* Desk Officers Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {duties.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDuties((p) => p.map((x) => (x.id === d.id ? { ...x, checkedIn: !x.checkedIn } : x)))}
            className={`rounded-2xl border p-4 text-left cursor-pointer transition ${
              d.checkedIn ? 'border-emerald-500/40 bg-emerald-500/10' : cardCls
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-400">{d.station}</span>
              <CheckCircle2 className={`w-4 h-4 ${d.checkedIn ? 'text-emerald-400' : 'text-slate-600'}`} />
            </div>
            <p className="font-bold text-sm mt-1.5">{d.role}</p>
            <p className="text-xs text-slate-400 mt-0.5">{d.officialName}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form onSubmit={addIncident} className={`lg:col-span-4 rounded-2xl border p-4 space-y-3 h-fit ${cardCls}`}>
          <h3 className="text-sm font-bold">Registrar Revisión en Acta</h3>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Minuto</label>
              <input value={minute} onChange={(e) => setMinute(e.target.value)} className={`w-full rounded-lg border px-3 py-2 text-xs font-mono ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Período</label>
              <input value={period} onChange={(e) => setPeriod(e.target.value)} className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
            </div>
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Causal Reglamentaria</label>
            <select value={type} onChange={(e) => setType(e.target.value as ReviewIncident['type'])} className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}>
              <option>Gol / Validez</option>
              <option>Falta Táctica / Tarjeta</option>
              <option>Cronómetro / 24s</option>
              <option>Fuera de Juego</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Observación / Toma de Referencia</label>
            <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Detalle de la acción revisada..." className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">
            + Anotar Revisión Video / Acta
          </button>
        </form>

        <div className="lg:col-span-8 space-y-3">
          {incidents.map((inc) => (
            <div key={inc.id} className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-slate-800 text-amber-400">{inc.minute}</span>
                  <span className="text-[11px] text-slate-400">{inc.period}</span>
                  <span className="text-xs font-bold">{inc.type}</span>
                </div>
                <p className="text-xs text-slate-400 mt-1.5">{inc.note}</p>
              </div>
              <div className="flex items-center gap-2">
                {(['En Revisión', 'Confirmado', 'Rectificado'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setIncidents((p) => p.map((x) => (x.id === inc.id ? { ...x, verdict: v } : x)))}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      inc.verdict === v
                        ? v === 'Confirmado'
                          ? 'bg-emerald-600 text-white'
                          : v === 'Rectificado'
                          ? 'bg-amber-600 text-white'
                          : 'bg-indigo-600 text-white'
                        : 'border border-slate-700 text-slate-400'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   3. ÁREA 40: Sala de Control Broadcast, Cámaras Tácticas & Streaming
      (Reemplaza el clon visto en la captura con una consola de transmisión real)
   ============================================================================ */
interface BroadcastCamera {
  id: string;
  label: string;
  angle: string;
  operator: string;
  resolution: string;
  signalReady: boolean;
  onAir: boolean;
}

interface BroadcastCue {
  id: string;
  timecode: string;
  segment: string;
  graphicOverlay: string;
  done: boolean;
}

export const MedStreamingCamarasTacticasView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';

  const [isLive, setIsLive] = useScopedState<boolean>(`sp_v2_bcast_live_${scopeKey}`, false);
  const [scoreboardVisible, setScoreboardVisible] = useScopedState<boolean>(`sp_v2_bcast_bug_${scopeKey}`, false);
  const [matchBanner, setMatchBanner] = useScopedState<string>(`sp_v2_bcast_banner_${scopeKey}`, '');
  const [cameras, setCameras] = useScopedState<BroadcastCamera[]>(`sp_v2_bcast_cams_${scopeKey}`, []);
  const [cues, setCues] = useScopedState<BroadcastCue[]>(`sp_v2_bcast_cues_${scopeKey}`, []);

  const [newCueTime, setNewCueTime] = useState('');
  const [newCueText, setNewCueText] = useState('');
  const [newCueOverlay, setNewCueOverlay] = useState('');

  const activeCam = cameras.find((c) => c.onAir) ?? cameras[0];

  const switchProgramCamera = (id: string) => {
    setCameras((prev) => prev.map((c) => ({ ...c, onAir: c.id === id })));
  };

  const toggleCamSignal = (id: string) => {
    setCameras((prev) => prev.map((c) => (c.id === id ? { ...c, signalReady: !c.signalReady } : c)));
  };

  const addCue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCueText.trim()) return;
    setCues((p) => [...p, { id: `q-${Date.now()}`, timecode: newCueTime, segment: newCueText.trim(), graphicOverlay: newCueOverlay, done: false }]);
    setNewCueText('');
  };

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      {/* Control Room Master Bar */}
      <div className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className={`p-2.5 rounded-xl ${isLive ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
            <Radio className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${isLive ? 'bg-rose-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
                {isLive ? 'EN VIVO · YOUTUBE & VIDEOLAB' : 'PRE-AIRE / PRUEBA'}
              </span>
              <span className="text-xs font-mono text-slate-400">PGM: {activeCam?.label}</span>
            </div>
            <input
              value={matchBanner}
              onChange={(e) => setMatchBanner(e.target.value)}
              className="font-display font-bold text-sm sm:text-base bg-transparent border-b border-transparent focus:border-slate-600 outline-none w-full mt-1"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setScoreboardVisible((v) => !v)}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
              scoreboardVisible ? 'bg-indigo-600 text-white border-indigo-500' : 'border-slate-700 text-slate-400'
            }`}
          >
            <Tv className="w-3.5 h-3.5 inline mr-1.5" />
            {scoreboardVisible ? 'Placa Marcador: ON' : 'Placa Marcador: OFF'}
          </button>
          <button
            type="button"
            onClick={() => setIsLive((v) => !v)}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              isLive ? 'bg-rose-600 hover:bg-rose-700 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {isLive ? 'Cortar Emisión en Vivo' : 'Salir al Aire Ahora'}
          </button>
        </div>
      </div>

      {/* Switcher Multiviewer Grid (4 Cameras) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {cameras.map((cam) => (
          <div
            key={cam.id}
            className={`rounded-2xl border overflow-hidden transition ${
              cam.onAir ? 'border-rose-500 ring-2 ring-rose-500/20' : cardCls
            }`}
          >
            {/* Simulated Video Feed Frame */}
            <div className="h-28 bg-slate-950 relative p-3 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${cam.onAir ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-300'}`}>
                  {cam.onAir ? 'PGM AL AIRE' : 'PREVIEW'}
                </span>
                <span className={`text-[10px] font-mono ${cam.signalReady ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {cam.signalReady ? cam.resolution : 'SIN ENLACE'}
                </span>
              </div>
              {scoreboardVisible && cam.onAir && (
                <div className="bg-slate-900/90 border border-slate-700 rounded px-2 py-1 text-[10px] font-mono text-white flex justify-between">
                  <span>{activeCam?.label || 'Marcador En Vivo'}</span>
                  <span className="text-rose-400">EN VIVO</span>
                </div>
              )}
              <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
                <Video className="w-3.5 h-3.5" />
                <span className="truncate">{cam.angle}</span>
              </div>
            </div>

            <div className={`p-3 space-y-2.5 ${isDark ? 'bg-slate-900' : 'bg-white'}`}>
              <div>
                <p className="font-bold text-xs">{cam.label}</p>
                <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                  <Mic className="w-3 h-3" /> {cam.operator}
                </p>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => switchProgramCamera(cam.id)}
                  disabled={cam.onAir}
                  className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                    cam.onAir ? 'bg-rose-600 text-white' : 'bg-slate-800 hover:bg-rose-600/80 text-slate-200'
                  }`}
                >
                  {cam.onAir ? 'En Programa' : 'Pinchar al Aire'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleCamSignal(cam.id)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-[11px] text-slate-300 cursor-pointer hover:bg-slate-800"
                >
                  {cam.signalReady ? 'Enlace OK' : 'Reconectar'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Broadcast Rundown Cue Sheet */}
      <div className={`rounded-2xl border p-4 space-y-3 ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Film className="w-4 h-4 text-rose-500" /> Rutina de Transmisión & Zócalos Gráficos (Rundown)
          </h3>
          <form onSubmit={addCue} className="flex flex-wrap items-center gap-2">
            <input value={newCueTime} onChange={(e) => setNewCueTime(e.target.value)} className={`w-20 rounded-lg border px-2.5 py-1.5 text-xs font-mono ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
            <input value={newCueText} onChange={(e) => setNewCueText(e.target.value)} placeholder="Bloque o mención al aire..." className={`w-52 rounded-lg border px-2.5 py-1.5 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
            <input value={newCueOverlay} onChange={(e) => setNewCueOverlay(e.target.value)} placeholder="Zócalo / Placa" className={`w-40 rounded-lg border px-2.5 py-1.5 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
            <button type="submit" className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer">
              + Cue
            </button>
          </form>
        </div>

        <div className="divide-y divide-slate-800/40">
          {cues.map((cue) => (
            <div key={cue.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCues((p) => p.map((x) => (x.id === cue.id ? { ...x, done: !x.done } : x)))}
                  className={`w-5 h-5 rounded-md border flex items-center justify-center cursor-pointer ${
                    cue.done ? 'bg-emerald-600 border-emerald-500 text-white' : 'border-slate-600'
                  }`}
                >
                  {cue.done && <CheckCircle2 className="w-3.5 h-3.5" />}
                </button>
                <span className="font-mono font-bold text-rose-400 tabular-nums">{cue.timecode}</span>
                <span className={cue.done ? 'line-through text-slate-500' : 'font-semibold'}>{cue.segment}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[11px]">{cue.graphicOverlay}</span>
                <button type="button" onClick={() => setCues((p) => p.filter((x) => x.id !== cue.id))} className="text-slate-500 hover:text-rose-400 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. ÁREA 40: Contact Sheet Fotográfico & Derechos de Imagen
   ============================================================================ */
interface PhotoAssetCard {
  id: string;
  albumTitle: string;
  eventTag: string;
  photographer: string;
  photoCount: number;
  aspectFormat: '16:9 Prensa' | '9:16 Reels' | '1:1 Feed';
  minorConsentVerified: boolean;
  captionCopy: string;
}

export const MedFotografiaArchivoDerechosView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { activeInstitution, theme } = useSportPro();
  const isDark = theme === 'dark';
  const [albums, setAlbums] = useScopedState<PhotoAssetCard[]>(`sp_v2_photo_sheet_${scopeKey}`, []);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [eventTag, setEventTag] = useState('');
  const [photoCount, setPhotoCount] = useState(0);
  const [aspectFormat, setAspectFormat] = useState<PhotoAssetCard['aspectFormat']>('16:9 Prensa');

  const addAlbum = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setAlbums((p) => [
      {
        id: `ph-${Date.now()}`,
        albumTitle: title.trim(),
        eventTag,
        photographer: 'Prensa Institucional',
        photoCount,
        aspectFormat,
        minorConsentVerified: false,
        captionCopy: `${title.trim()} — Cobertura oficial ${activeInstitution.name}.`,
      },
      ...p,
    ]);
    setTitle('');
  };

  const copyCaption = (album: PhotoAssetCard) => {
    navigator.clipboard?.writeText(album.captionCopy).catch(() => {});
    setCopiedId(album.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Camera className="w-7 h-7 text-sky-400" />
          <div>
            <h2 className="font-display text-lg font-bold">Archivo Fotográfico de Prensa & Validación de Derechos de Imagen</h2>
            <p className="text-xs text-slate-400">Control editorial de galerías, formatos de publicación y verificación obligatoria de cesión de menores</p>
          </div>
        </div>
        <span className="text-xs font-mono font-bold tabular-nums px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-400">
          {albums.reduce((a, b) => a + b.photoCount, 0)} Tomas Catalogadas
        </span>
      </div>

      <form onSubmit={addAlbum} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-5 gap-2.5 items-end ${cardCls}`}>
        <div className="md:col-span-2">
          <label className="text-[11px] text-slate-400 block mb-1">Nombre del Álbum / Cobertura</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej: Clásico Femenino — Final Regional" className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Disciplina / Etiqueta</label>
          <input value={eventTag} onChange={(e) => setEventTag(e.target.value)} className={`w-full rounded-lg border px-3 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
        </div>
        <div>
          <label className="text-[11px] text-slate-400 block mb-1">Formato & Tomas</label>
          <div className="flex gap-1.5">
            <select value={aspectFormat} onChange={(e) => setAspectFormat(e.target.value as PhotoAssetCard['aspectFormat'])} className={`w-2/3 rounded-lg border px-2 py-2 text-xs ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`}>
              <option>16:9 Prensa</option>
              <option>9:16 Reels</option>
              <option>1:1 Feed</option>
            </select>
            <input type="number" value={photoCount} onChange={(e) => setPhotoCount(Number(e.target.value))} className={`w-1/3 rounded-lg border px-2 py-2 text-xs tabular-nums ${isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'}`} />
          </div>
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer">
          + Crear Álbum
        </button>
      </form>

      {/* Contact Sheet Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {albums.map((a) => (
          <div key={a.id} className={`rounded-2xl border overflow-hidden flex flex-col justify-between ${cardCls}`}>
            <div>
              {/* Simulated film contact sheet thumbnails */}
              <div className="grid grid-cols-3 gap-1 bg-slate-950 p-2 border-b border-slate-800">
                {[1, 2, 3].map((idx) => (
                  <div key={idx} className="h-14 rounded bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-600">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                ))}
              </div>
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-sky-400">{a.aspectFormat}</span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">{a.photoCount} fotos</span>
                </div>
                <p className="font-bold text-sm">{a.albumTitle}</p>
                <p className="text-[11px] text-slate-400">{a.eventTag} · {a.photographer}</p>
                <p className="text-xs italic text-slate-400 line-clamp-2">&ldquo;{a.captionCopy}&rdquo;</p>
              </div>
            </div>
            <div className="p-3 border-t border-slate-800/60 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setAlbums((p) => p.map((x) => (x.id === a.id ? { ...x, minorConsentVerified: !x.minorConsentVerified } : x)))}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                  a.minorConsentVerified ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'
                }`}
              >
                {a.minorConsentVerified ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                {a.minorConsentVerified ? 'Derechos OK' : 'Verificar Menores'}
              </button>
              <button type="button" onClick={() => copyCaption(a)} className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-[11px] font-semibold hover:bg-slate-800 cursor-pointer flex items-center gap-1">
                <ClipboardCopy className="w-3 h-3" /> {copiedId === a.id ? 'Copiado' : 'Copiar Epígrafe'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   5. ÁREA 41: Podología Deportiva, Baropodometría & Plantillas
   ============================================================================ */
interface GaitProfile {
  id: string;
  athlete: string;
  division: string;
  footType: 'Pronador' | 'Neutro' | 'Supinador';
  forefootPct: number;
  archPct: number;
  heelPct: number;
  insoleStage: 'Evaluación' | 'Moldeo 3D' | 'Entregada';
  daysSinceLastCheck: number;
}

export const PrevPodologiaPlantillasPisadaView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [profiles, setProfiles] = useScopedState<GaitProfile[]>(`sp_v2_podologia_${scopeKey}`, []);
  const [selId, setSelId] = useState(profiles[0]?.id ?? '');
  const active = profiles.find((p) => p.id === selId) ?? profiles[0];

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <Footprints className="w-7 h-7 text-teal-400" />
          <div>
            <h2 className="font-display text-lg font-bold">Laboratorio de Pisada, Baropodometría & Control de Plantillas</h2>
            <p className="text-xs text-slate-400">Distribución plantar antepié/arco/talón, arquetipo de pisada y renovación semestral (&gt;180 días)</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Athlete Foot List */}
        <div className="lg:col-span-5 space-y-2.5">
          {profiles.map((p) => {
            const needsRecheck = p.daysSinceLastCheck >= 180;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelId(p.id)}
                className={`w-full text-left rounded-2xl border p-4 cursor-pointer transition ${
                  p.id === selId ? 'border-teal-500 bg-teal-500/10' : cardCls
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-bold text-sm">{p.athlete}</p>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${needsRecheck ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/15 text-emerald-400'}`}>
                    {needsRecheck ? `Recontrol (${p.daysSinceLastCheck}d)` : `${p.daysSinceLastCheck} días`}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{p.division} · Pisada: <strong className="text-teal-400">{p.footType}</strong> · {p.insoleStage}</p>
              </button>
            );
          })}
        </div>

        {/* Biomechanical Pressure Inspector */}
        {active && (
          <div className={`lg:col-span-7 rounded-2xl border p-5 space-y-5 ${cardCls}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base">{active.athlete} — Mapa de Carga Plantar</h3>
                <p className="text-xs text-slate-400">{active.division}</p>
              </div>
              <div className="flex gap-1.5">
                {(['Pronador', 'Neutro', 'Supinador'] as const).map((ft) => (
                  <button
                    key={ft}
                    type="button"
                    onClick={() => setProfiles((p) => p.map((x) => (x.id === active.id ? { ...x, footType: ft } : x)))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      active.footType === ft ? 'bg-teal-600 text-white' : 'border border-slate-700 text-slate-400'
                    }`}
                  >
                    {ft}
                  </button>
                ))}
              </div>
            </div>

            {/* Load Distribution Bars */}
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Carga Antepié / Metatarso</span>
                  <span className="font-mono font-bold tabular-nums">{active.forefootPct}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={65}
                  value={active.forefootPct}
                  onChange={(e) => setProfiles((p) => p.map((x) => (x.id === active.id ? { ...x, forefootPct: Number(e.target.value) } : x)))}
                  className="w-full accent-teal-500 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Contacto Arco Medio</span>
                  <span className="font-mono font-bold tabular-nums">{active.archPct}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={35}
                  value={active.archPct}
                  onChange={(e) => setProfiles((p) => p.map((x) => (x.id === active.id ? { ...x, archPct: Number(e.target.value) } : x)))}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Impacto Retropié / Talón</span>
                  <span className="font-mono font-bold tabular-nums">{active.heelPct}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={65}
                  value={active.heelPct}
                  onChange={(e) => setProfiles((p) => p.map((x) => (x.id === active.id ? { ...x, heelPct: Number(e.target.value) } : x)))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Insole Pipeline Stepper */}
            <div className="pt-3 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-400">Estado Plantilla Ortopédica:</span>
              <div className="flex gap-1.5">
                {(['Evaluación', 'Moldeo 3D', 'Entregada'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setProfiles((p) => p.map((x) => (x.id === active.id ? { ...x, insoleStage: st } : x)))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      active.insoleStage === st ? 'bg-emerald-600 text-white' : 'border border-slate-700 text-slate-400'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   6. ÁREA 41: Screening Pre-Competitivo Cardiológico & Odontológico
   ============================================================================ */
interface PreSeasonCohort {
  id: string;
  division: string;
  totalAthletes: number;
  ecgDone: number;
  ergoDone: number;
  dentalMouthguardDone: number;
  nextClinicDate: string;
}

export const PrevOdontologiaCardioScreeningView: React.FC<{ scopeKey: string }> = ({ scopeKey }) => {
  const { theme } = useSportPro();
  const isDark = theme === 'dark';
  const [cohorts, setCohorts] = useScopedState<PreSeasonCohort[]>(`sp_v2_cardio_screen_${scopeKey}`, []);

  const bumpStage = (id: string, field: 'ecgDone' | 'ergoDone' | 'dentalMouthguardDone') => {
    setCohorts((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const next = Math.min(c.totalAthletes, c[field] + 1);
        return { ...c, [field]: next };
      })
    );
  };

  const cardCls = isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 flex items-center justify-between ${cardCls}`}>
        <div className="flex items-center gap-3">
          <HeartPulse className="w-7 h-7 text-rose-500" />
          <div>
            <h2 className="font-display text-lg font-bold">Circuito Pre-Competitivo: Screening Cardiológico & Odontológico</h2>
            <p className="text-xs text-slate-400">Embudo clínico de aptitud anual por plantel (ECG Basal → Ergometría → Control Bucal / Protector)</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {cohorts.map((c) => {
          const fullPct = Math.round(((c.ecgDone + c.ergoDone + c.dentalMouthguardDone) / (c.totalAthletes * 3)) * 100);
          return (
            <div key={c.id} className={`rounded-2xl border p-5 space-y-4 ${cardCls}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base">{c.division}</h3>
                  <p className="text-xs text-slate-400">{c.totalAthletes} deportistas en nómina · Próxima citación: {c.nextClinicDate}</p>
                </div>
                <span className="font-mono font-bold text-sm tabular-nums text-emerald-400">{fullPct}% Circuito Completo</span>
              </div>

              {/* 3 Clinical Funnel Stages */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  { key: 'ecgDone' as const, label: '1. ECG Basal + Examen Físico', count: c.ecgDone, bar: 'bg-sky-500' },
                  { key: 'ergoDone' as const, label: '2. Ergometría & Eco Doppler', count: c.ergoDone, bar: 'bg-rose-500' },
                  { key: 'dentalMouthguardDone' as const, label: '3. Odontología & Protector Bucal', count: c.dentalMouthguardDone, bar: 'bg-emerald-500' },
                ].map((st) => {
                  const pct = Math.round((st.count / c.totalAthletes) * 100);
                  return (
                    <div key={st.key} className={`rounded-xl border p-3.5 ${isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-semibold">{st.label}</span>
                        <span className="font-mono font-bold tabular-nums">{st.count}/{c.totalAthletes}</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden mb-2.5">
                        <div className={`h-full ${st.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                      <button
                        type="button"
                        onClick={() => bumpStage(c.id, st.key)}
                        className="w-full py-1.5 rounded-lg border border-slate-700 text-[11px] font-bold hover:bg-slate-800 cursor-pointer"
                      >
                        + Registrar Apto (+1)
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
