import React, { useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronRight, Clapperboard, Crosshair, FileText, Filter, Pencil, Plus, ScanEye, Scissors, Sparkles, Users, X } from 'lucide-react';
import type { VideoLabActionOutcome, VideoLabEventClip, VideoLabMatchPeriod, VideoLabNavSection, VideoLabReviewSuggestion, VideoLabTagCategory, VideoLabTeamSide, VideoLabVideoAsset } from '../../../types/videolab';
import { formatTimecode } from '../../../lib/videoLabUtils';

export interface DeskEventInput {
  categoryId: string; timeSec: number; startSec: number; endSec: number;
  teamSide: VideoLabTeamSide; outcome: VideoLabActionOutcome; period: VideoLabMatchPeriod;
  playerIds: string[]; description: string; comment: string; suggestionId?: string;
}

interface Props {
  video: VideoLabVideoAsset; time: number; clips: VideoLabEventClip[]; categories: VideoLabTagCategory[];
  suggestions: VideoLabReviewSuggestion[]; athletes: Array<{ id: string; fullName: string; jerseyNumber?: string }>;
  canEdit: boolean; tools: VideoLabNavSection[];
  onSeek: (time: number) => void; onSaveEvent: (input: DeskEventInput) => void;
  onUpdateClip: (id: string, patch: Partial<VideoLabEventClip>) => void;
  onDismissSuggestion: (id: string) => void; onOpenTool: (tool: VideoLabNavSection) => void;
  onSaveProject: (patch: Partial<VideoLabVideoAsset>) => void;
  onCreateReport: (clipIds: string[]) => void;
}

const field = 'w-full rounded-lg border border-white/10 bg-[#101827] px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500';
const button = 'inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#202b3d] px-3 py-2 text-xs font-semibold text-slate-100 hover:bg-[#2b3950] disabled:opacity-40';
const toolList: Array<{ id: VideoLabNavSection; label: string; icon: typeof Pencil }> = [
  { id: 'pizarra', label: 'Dibujar', icon: Pencil }, { id: 'clips', label: 'Editar clips', icon: Scissors },
  { id: 'comparador', label: 'Comparar', icon: Clapperboard }, { id: 'jugador', label: 'Jugadores', icon: Users },
  { id: 'tactica', label: 'Táctica', icon: Crosshair }, { id: 'ia_vision', label: 'Asistente IA', icon: Sparkles },
  { id: 'informes', label: 'Informes', icon: FileText }, { id: 'player_tracking', label: 'Seguimiento', icon: ScanEye },
];

export const VideoLabAnalysisDesk: React.FC<Props> = ({ video, time, clips, categories, suggestions, athletes, canEdit, tools,
  onSeek, onSaveEvent, onUpdateClip, onDismissSuggestion, onOpenTool, onSaveProject, onCreateReport }) => {
  const [windowSize, setWindowSize] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [playerFilter, setPlayerFilter] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [draft, setDraft] = useState<DeskEventInput | null>(null);
  const [projectOpen, setProjectOpen] = useState(false);
  const [project, setProject] = useState({ teamName: video.teamName, season: video.season, competition: video.competition,
    opponent: video.opponent, dateISO: video.dateISO, analystName: video.analystName, fps: video.fps || 25 });
  const [note, setNote] = useState('');
  const events = useMemo(() => clips.filter(c => c.videoId === video.id).sort((a,b) => a.timestampSec - b.timestampSec), [clips, video.id]);
  const pending = suggestions.filter(s => s.videoId === video.id && s.status === 'pending');
  const duration = Math.max(1, video.durationSec || 0, time, ...events.map(c => c.endSec), ...pending.map(s => s.timeSec));
  const start = windowSize ? Math.min(Math.floor(time / windowSize) * windowSize, Math.max(0, duration - windowSize)) : 0;
  const end = windowSize ? Math.min(duration, start + windowSize) : duration;
  const visible = events.filter(c => (!categoryFilter || c.tagCategoryId === categoryFilter) && (!playerFilter || c.playerIds.includes(playerFilter)));
  const selected = events.find(c => c.id === selectedId);
  const pct = (t: number) => (t - start) / Math.max(0.01, end - start) * 100;
  const openDraft = (suggestion?: VideoLabReviewSuggestion) => {
    const round = (n: number) => Math.round(n * 100) / 100;
    const at = round(suggestion?.timeSec ?? time);
    onSeek(at);
    setDraft({ categoryId: '', timeSec: at, startSec: round(Math.max(0, at - 3)), endSec: round(Math.min(duration, at + 5)),
      teamSide: 'Propio', outcome: 'Neutral', period: '1T', playerIds: [], description: suggestion?.observation || '', comment: '', suggestionId: suggestion?.id });
  };
  const choose = (id: string) => {
    const event = events.find(c => c.id === id);
    if (!event) return;
    setSelectedId(id); setNote(event.comment || ''); onSeek(event.timestampSec);
  };
  const playerEvents = playerFilter ? events.filter(c => c.playerIds.includes(playerFilter)) : [];
  const playerCounts = categories.map(c => ({ ...c, count: playerEvents.filter(e => e.tagCategoryId === c.id).length })).filter(c => c.count > 0);
  return <section id="videolab-mesa" className="rounded-2xl border border-white/10 bg-[#111722] p-4 text-slate-100 space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-sky-400">Mesa de análisis</p>
        <h2 className="mt-1 text-xl font-bold">{video.title}</h2>
        <p className="text-xs text-slate-400">{[video.teamName, video.opponent && `vs. ${video.opponent}`, video.competition, video.season, video.dateISO].filter(Boolean).join(' · ') || 'Proyecto de video'}</p></div>
      <div className="flex gap-2">{canEdit && <><button className={button} disabled={!visible.length} onClick={() => onCreateReport(visible.map(c => c.id))}><FileText size={15}/> Crear informe</button><button className={button} onClick={() => setProjectOpen(!projectOpen)}><CalendarDays size={15}/> Proyecto</button>
        <button className="inline-flex items-center gap-2 rounded-lg bg-[#c83246] px-3 py-2 text-xs font-bold text-white hover:bg-[#ad283a]" onClick={() => openDraft()}><Plus size={16}/> Marcar jugada</button></>}</div>
    </div>
    {projectOpen && <form className="grid gap-2 rounded-xl bg-[#0b111d] p-3 sm:grid-cols-3" onSubmit={e => { e.preventDefault(); onSaveProject(project); setProjectOpen(false); }}>
      {([['teamName','Equipo'],['opponent','Rival'],['season','Temporada'],['competition','Competición'],['dateISO','Fecha'],['analystName','Analista']] as const).map(([key,label]) =>
        <label key={key} className="space-y-1 text-xs text-slate-400">{label}<input className={field} type={key === 'dateISO' ? 'date' : 'text'} value={project[key] || ''} onChange={e => setProject({ ...project, [key]: e.target.value })}/></label>)}
      <label className="space-y-1 text-xs text-slate-400">FPS de referencia<input type="number" min={1} max={240} required className={field} value={project.fps} onChange={e => setProject({...project, fps:Number(e.target.value)})}/></label>
      <button className={button} type="submit"><Check size={15}/> Guardar proyecto</button>
    </form>}
    <div className="flex flex-wrap gap-2">{toolList.filter(t => tools.includes(t.id)).map(t => <button key={t.id} className={button} onClick={() => onOpenTool(t.id)}><t.icon size={15} className="text-sky-400"/>{t.label}</button>)}</div>
    <div className="rounded-xl border border-white/10 bg-[#0b111d] p-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-bold">Línea de tiempo</h3><p className="text-xs text-slate-400">{events.length} eventos registrados · {pending.length} propuestas pendientes</p></div>
        <div className="flex gap-1">{[[0,'Todo'],[300,'5 min'],[60,'1 min']].map(([size,label]) => <button key={size} className={`${button} ${windowSize === size ? 'ring-1 ring-sky-400' : ''}`} onClick={() => setWindowSize(Number(size))}>{label}</button>)}</div></div>
      <div className="relative h-12 rounded-lg bg-[#172235] overflow-hidden" aria-label="Marcadores de eventos">
        {Array.from({ length: 11 }, (_,i) => <span key={i} className="absolute top-0 h-full border-l border-white/10" style={{left:`${i*10}%`}}/>)}
        {visible.filter(c => c.endSec >= start && c.startSec <= end).map(c => <button key={c.id} title={`${c.title || c.tag} · ${formatTimecode(c.timestampSec)}`}
          onClick={() => choose(c.id)} className="absolute top-2 h-4 min-w-[5px] rounded-sm border border-white/20" style={{left:`${Math.max(0,pct(c.startSec))}%`, width:`${Math.max(0.6, Math.min(100,pct(c.endSec))-Math.max(0,pct(c.startSec)))}%`, backgroundColor:c.color || '#3b82f6'}}/>)}
        {pending.filter(s => s.timeSec >= start && s.timeSec <= end).map(s => <button key={s.id} title={`Propuesta · ${formatTimecode(s.timeSec)}`} onClick={() => onSeek(s.timeSec)} className="absolute bottom-2 h-3 w-3 -translate-x-1/2 rotate-45 bg-amber-400" style={{left:`${Math.max(1,Math.min(99,pct(s.timeSec)))}%`}}/>)}
        <span className="pointer-events-none absolute inset-y-0 w-0.5 bg-white" style={{left:`${Math.max(0,Math.min(99.8,pct(time)))}%`}}/>
      </div>
      <input aria-label="Mover línea de tiempo" className="w-full accent-sky-400" type="range" min={start} max={end} step={0.04} value={Math.max(start,Math.min(end,time))} onChange={e => onSeek(Number(e.target.value))}/>
      <div className="flex justify-between text-[11px] font-mono text-slate-400"><span>{formatTimecode(start)}</span><span className="text-white">{formatTimecode(time, true)}</span><span>{formatTimecode(end)}</span></div>
    </div>
    {draft && canEdit && <form className="space-y-3 rounded-xl border border-sky-500/30 bg-[#0b111d] p-4" onSubmit={e => { e.preventDefault(); if (!draft.categoryId || draft.endSec <= draft.startSec || draft.timeSec < draft.startSec || draft.timeSec > draft.endSec) return; onSaveEvent(draft); setDraft(null); }}>
      <div className="flex justify-between items-center"><h3 className="font-bold">{draft.suggestionId ? 'Revisar propuesta de IA' : 'Registrar evento'}</h3><button type="button" className={button} onClick={() => setDraft(null)}><X size={15}/> Cerrar</button></div>
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="text-xs text-slate-400">Categoría<select required className={field} value={draft.categoryId} onChange={e => setDraft({...draft,categoryId:e.target.value})}><option value="">Elegir categoría</option>{categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
        <label className="text-xs text-slate-400">Equipo<select className={field} value={draft.teamSide} onChange={e => setDraft({...draft,teamSide:e.target.value as VideoLabTeamSide})}>{['Propio','Rival','Neutro'].map(v => <option key={v}>{v}</option>)}</select></label>
        <label className="text-xs text-slate-400">Período<select className={field} value={draft.period} onChange={e => setDraft({...draft,period:e.target.value as VideoLabMatchPeriod})}>{['1T','2T','ET','Entrenamiento'].map(v => <option key={v}>{v}</option>)}</select></label>
        <label className="text-xs text-slate-400">Valoración<select className={field} value={draft.outcome} onChange={e => setDraft({...draft,outcome:e.target.value as VideoLabActionOutcome})}>{['Positivo','Neutral','A Mejorar','Crítico'].map(v => <option key={v}>{v}</option>)}</select></label>
        {(['startSec','endSec'] as const).map((key,i) => <label key={key} className="text-xs text-slate-400">{i ? 'Fin (segundos)' : 'Inicio (segundos)'}<input required type="number" min={0} max={duration} step="0.01" className={field} value={draft[key]} onChange={e => setDraft({...draft,[key]:Number(e.target.value)})}/></label>)}
      </div>
      <label className="block text-xs text-slate-400">Jugadores vinculados<select multiple className={field} value={draft.playerIds} onChange={e => setDraft({...draft,playerIds:Array.from(e.target.selectedOptions, o => o.value)})}>{athletes.map(a => <option key={a.id} value={a.id}>{a.jerseyNumber ? `#${a.jerseyNumber} ` : ''}{a.fullName}</option>)}</select></label>
      <label className="block text-xs text-slate-400">Descripción<textarea className={field} value={draft.description} onChange={e => setDraft({...draft,description:e.target.value})}/></label>
      <label className="block text-xs text-slate-400">Comentario<textarea className={field} value={draft.comment} onChange={e => setDraft({...draft,comment:e.target.value})}/></label>
      <button className={button} type="submit" disabled={!draft.categoryId || draft.endSec <= draft.startSec || draft.timeSec < draft.startSec || draft.timeSec > draft.endSec}><Check size={15}/> Confirmar evento en {formatTimecode(draft.timeSec)}</button>
    </form>}
    {pending.length > 0 && <div className="space-y-2"><h3 className="text-sm font-bold text-amber-300">Propuestas de IA pendientes</h3>{pending.map(s => <div key={s.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-400/20 bg-amber-400/5 p-3 text-xs"><button className={button} onClick={() => onSeek(s.timeSec)}>{formatTimecode(s.timeSec)}</button><span className="flex-1">{s.observation}</span>{canEdit && <><button className={button} onClick={() => openDraft(s)}>Revisar</button><button className={button} onClick={() => onDismissSuggestion(s.id)}>Descartar</button></>}</div>)}</div>}
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(240px,1fr)]">
      <div className="space-y-2"><div className="flex flex-wrap items-center gap-2"><Filter size={15} className="text-slate-400"/><select aria-label="Filtrar categoría" className={`${field} flex-1`} value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}><option value="">Todas las categorías</option>{categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
        <select aria-label="Filtrar jugador" className={`${field} flex-1`} value={playerFilter} onChange={e => setPlayerFilter(e.target.value)}><option value="">Todos los jugadores</option>{athletes.map(a => <option key={a.id} value={a.id}>{a.fullName}</option>)}</select></div>
        {playerFilter && <div className="rounded-lg border border-sky-400/20 bg-sky-400/5 p-3 text-xs"><p className="mb-2 font-bold text-sky-300">Acciones registradas del jugador · {playerEvents.length}</p><div className="flex flex-wrap gap-2">{playerCounts.map(c => <span key={c.id} className="rounded-full border border-white/10 px-2 py-1">{c.label}: {c.count}</span>)}</div></div>}
        <div className="max-h-72 overflow-y-auto space-y-1">{visible.length ? visible.map(c => <button key={c.id} onClick={() => choose(c.id)} className={`flex w-full items-center gap-3 rounded-lg border p-2 text-left text-xs ${selectedId === c.id ? 'border-sky-400 bg-sky-400/10' : 'border-white/10 bg-[#151e2d]'}`}><span className="h-2 w-2 rounded-full" style={{backgroundColor:c.color}}/><span className="font-mono text-sky-300">{formatTimecode(c.timestampSec)}</span><span className="flex-1 font-semibold">{c.title || c.tag}</span><ChevronRight size={14}/></button>) : <p className="p-3 text-xs text-slate-400">No hay eventos para estos filtros. Marcá una jugada para comenzar.</p>}</div>
      </div>
      <div className="rounded-xl border border-white/10 bg-[#0b111d] p-3 space-y-2"><h3 className="text-sm font-bold">Detalle de jugada</h3>{selected ? <><p className="font-semibold text-sky-300">{selected.title || selected.tag}</p><p className="text-xs text-slate-400">{formatTimecode(selected.startSec)} – {formatTimecode(selected.endSec)} · {selected.teamSide} · {selected.outcome}</p><p className="text-xs">{selected.players.join(', ') || 'Sin jugadores vinculados'}</p><p className="text-xs text-slate-300">{selected.description}</p>
        <label className="block text-xs text-slate-400">Comentario<textarea disabled={!canEdit} className={field} value={note} onChange={e => setNote(e.target.value)}/></label>{canEdit && <button className={button} onClick={() => onUpdateClip(selected.id,{comment:note})}><Check size={15}/> Guardar comentario</button>}</> : <p className="text-xs text-slate-400">Seleccioná un evento para ir al momento exacto y ver sus notas.</p>}</div>
    </div>
  </section>;
};

export const VideoLabEventRail: React.FC<{ clips: VideoLabEventClip[]; time: number; onSeek: (time: number) => void }> = ({ clips, time, onSeek }) => {
  const ordered = useMemo(() => [...clips].sort((a,b) => a.timestampSec - b.timestampSec), [clips]);
  return <aside className="flex min-h-0 flex-col rounded-2xl border border-white/10 bg-[#111722] p-3 text-slate-100">
    <div className="mb-3 flex items-center justify-between"><div><p className="text-[10px] font-bold uppercase tracking-widest text-sky-400">Registro</p><h3 className="text-sm font-bold">Eventos del partido</h3></div><span className="rounded-full bg-white/10 px-2 py-1 text-xs">{ordered.length}</span></div>
    <div className="max-h-[440px] space-y-1 overflow-y-auto">{ordered.length ? ordered.map(c => <button key={c.id} onClick={() => onSeek(c.timestampSec)} className={`flex w-full items-start gap-2 rounded-lg border p-2 text-left text-xs ${time >= c.startSec && time <= c.endSec ? 'border-sky-400 bg-sky-400/10' : 'border-white/10 bg-[#151e2d] hover:bg-[#202b3d]'}`}>
      <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{backgroundColor:c.color}}/><span className="font-mono text-sky-300">{formatTimecode(c.timestampSec)}</span><span className="flex-1 font-semibold">{c.title || c.tag}</span></button>) : <p className="rounded-lg bg-[#151e2d] p-3 text-xs text-slate-400">Los eventos confirmados aparecerán acá al marcarlos en la mesa.</p>}</div>
    <button className={`${button} mt-3`} onClick={() => document.getElementById('videolab-mesa')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Ir a la mesa <ChevronRight size={14}/></button>
  </aside>;
};
