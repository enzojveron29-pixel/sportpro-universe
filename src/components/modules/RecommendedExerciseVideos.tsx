import React, { useState } from 'react';
import { ExternalLink, Play, Youtube } from 'lucide-react';
import { components, type Component } from '../../lib/physicalProGuides';

const sports = ['Fútbol', 'Básquet', 'Vóley'] as const;
type Sport = typeof sports[number];
type Video = { id: string; title: string; sport: Sport; categories: Component[]; detail: string; language?: 'Inglés' };

// Videos de demostración deportiva; la selección de ejercicios queda a cargo del profesional.
const videos: Video[] = [
  { id: 'AhBdD3DxXTA', title: 'Velocidad y agilidad en fútbol', sport: 'Fútbol', categories: ['Cardiovascular'], detail: 'Circuito de velocidad y cambios de dirección.' },
  { id: 'Ex0Qa5phR5I', title: 'Fuerza para futbolistas', sport: 'Fútbol', categories: ['Fuerza'], detail: 'Preparación física específica para fútbol.' },
  { id: 'KNRHF4p9I20', title: 'Circuito físico y técnico con balón', sport: 'Fútbol', categories: ['Resistencia muscular', 'Cardiovascular'], detail: 'Trabajo de resistencia con finalizaciones.' },
  { id: '3axqWWXrgXM', title: 'Resistencia aeróbica en fútbol', sport: 'Fútbol', categories: ['Cardiovascular'], detail: 'Ejemplo de entrenamiento de resistencia aeróbica.' },
  { id: 'AGxkgGEeh8M', title: 'Movilidad para futbolistas', sport: 'Fútbol', categories: ['Movilidad'], detail: 'Movimientos de movilidad orientados al fútbol.' },
  { id: 'hxatnyKxgAg', title: 'Estiramientos después del fútbol', sport: 'Fútbol', categories: ['Flexibilidad'], detail: 'Demostración de estiramientos al finalizar.' },
  { id: 'BNXwvBFtX6g', title: 'Calentamiento previo al partido', sport: 'Fútbol', categories: ['Movilidad', 'Cardiovascular'], detail: 'Preparación para el fútbol con movimientos dinámicos.' },
  { id: '7Mt5ipYfrPc', title: 'Agilidad y velocidad de pies en básquet', sport: 'Básquet', categories: ['Cardiovascular'], detail: 'Sesión de preparación física con trabajo de pies.' },
  { id: 'u4Xv-Pv6ijs', title: 'Velocidad en parejas para básquet', sport: 'Básquet', categories: ['Cardiovascular'], detail: 'Ejercicio de velocidad específica en parejas.' },
  { id: '3kGQG4_HB3Q', title: 'Fuerza y coordinación con balón', sport: 'Básquet', categories: ['Fuerza', 'Resistencia muscular'], detail: 'Preparación física de baloncesto con balón.' },
  { id: 'IkMuuf9Z6b4', title: 'Movilidad para baloncesto', sport: 'Básquet', categories: ['Movilidad'], detail: 'Ejercicios de movilidad y calentamiento.', language: 'Inglés' },
  { id: 'Y01wmZd9VF0', title: 'Resistencia y velocidad en básquet', sport: 'Básquet', categories: ['Cardiovascular', 'Resistencia muscular'], detail: 'Circuitos de acondicionamiento para básquet.', language: 'Inglés' },
  { id: 'OQyGncNgNIk', title: 'Calentamiento de vóley', sport: 'Vóley', categories: ['Movilidad', 'Cardiovascular'], detail: 'Secuencia de preparación con movilidad y aterrizajes.', language: 'Inglés' },
  { id: 'By6SfFfvPDA', title: 'Calentamiento breve de vóley', sport: 'Vóley', categories: ['Movilidad'], detail: 'Preparación para partidos y torneos.', language: 'Inglés' },
  { id: '3DAOzpoqyjA', title: 'Fuerza y acondicionamiento para vóley', sport: 'Vóley', categories: ['Fuerza', 'Resistencia muscular'], detail: 'Rutina de preparación física sin equipamiento.', language: 'Inglés' },
];

export function RecommendedExerciseVideos({ categories = [], alarm = false }: { categories?: Component[]; alarm?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const [playing, setPlaying] = useState('');
  const [sport, setSport] = useState<Sport>('Fútbol');
  const [filter, setFilter] = useState<Component | 'Todas'>('Todas');
  const sportVideos = videos.filter(video => video.sport === sport);
  const preferred = sportVideos.filter(video => video.categories.some(category => categories.includes(category)));
  const ordered = [...preferred, ...sportVideos.filter(video => !preferred.includes(video))];
  const filtered = filter === 'Todas' ? ordered : ordered.filter(video => video.categories.includes(filter));
  const shown = expanded ? filtered : ordered.slice(0, 3);

  if (alarm) return <div className="rounded-xl border border-amber-500/40 p-3 text-sm">Entrenamientos en pausa: ante síntomas de alarma, detené la actividad y solicitá valoración profesional.</div>;

  return <section className="space-y-3">
    <h3 className="font-bold flex items-center gap-2"><Youtube size={19} className="text-red-500"/> Entrenamientos Recomendados</h3>
    <p className="text-xs opacity-70">Videos orientativos para deportes colectivos. Elegí con tu profesional los movimientos apropiados para vos.</p>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Deporte">
      {sports.map(item => <button key={item} type="button" aria-pressed={sport === item}
        className={'rounded-lg border px-3 py-2 text-sm font-semibold ' + (sport === item ? 'border-teal-500 bg-teal-500/15 text-teal-500' : 'border-slate-400/40')}
        onClick={() => { setSport(item); setFilter('Todas'); setPlaying(''); }}>
        {item}
      </button>)}
    </div>
    {expanded && <select aria-label="Filtrar videos por capacidad" value={filter}
      onChange={event => { setFilter(event.target.value as Component | 'Todas'); setPlaying(''); }}
      className="rounded-lg border border-slate-400/40 bg-transparent px-3 py-2 text-sm">
      {(['Todas', ...components] as const).map(category => <option key={category}>{category}</option>)}
    </select>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {shown.map(video => <article key={video.id} className="overflow-hidden rounded-xl border border-slate-400/30">
        {playing === video.id ? <iframe className="aspect-video w-full" src={'https://www.youtube-nocookie.com/embed/' + video.id + '?autoplay=1'}
          title={video.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/> :
          <button type="button" className="relative block aspect-video w-full bg-slate-800" onClick={() => setPlaying(video.id)} aria-label={'Reproducir ' + video.title}>
            <img src={'https://i.ytimg.com/vi/' + video.id + '/hqdefault.jpg'} alt="" loading="lazy" className="h-full w-full object-cover"/>
            <span className="absolute inset-0 flex items-center justify-center"><span className="rounded-full bg-red-600 p-3 text-white"><Play size={20} fill="currentColor"/></span></span>
          </button>}
        <div className="space-y-1 p-3">
          <div className="text-xs text-teal-500 font-semibold">{video.sport} · {video.categories.join(' / ')}{video.language ? ' · ' + video.language : ''}</div>
          <h4 className="text-sm font-bold">{video.title}</h4>
          <p className="text-xs opacity-70">{video.detail}</p>
          <a className="inline-flex items-center gap-1 text-xs underline" href={'https://www.youtube.com/watch?v=' + video.id} target="_blank" rel="noopener noreferrer">Abrir en YouTube <ExternalLink size={12}/></a>
        </div>
      </article>)}
    </div>
    {shown.length === 0 && <p className="text-sm opacity-70">No hay videos de esta capacidad para {sport}. Probá otra capacidad.</p>}
    <button type="button" className="rounded-lg border border-slate-400/40 px-4 py-2 text-sm font-semibold"
      onClick={() => { setExpanded(!expanded); setFilter('Todas'); setPlaying(''); }}>
      {expanded ? 'Ver menos' : 'Ver más recomendados'}
    </button>
  </section>;
}
