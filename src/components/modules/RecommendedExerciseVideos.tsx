import React, { useState } from 'react';
import { ExternalLink, Play, Youtube } from 'lucide-react';
import type { Component } from '../../lib/physicalProGuides';

type Video = { id:string; title:string; category:Component; detail:string };
const videos:Video[]=[
 {id:'XCGUFlkP3-I',title:'Cardio fácil para principiantes',category:'Cardiovascular',detail:'Rutina aeróbica'},
 {id:'w4_vZPKgOVs',title:'Aeróbico sin saltos',category:'Cardiovascular',detail:'Movimiento de bajo impacto'},
 {id:'JdVQ3Tv5vgs',title:'Técnica de sentadilla',category:'Fuerza',detail:'Demostración de técnica'},
 {id:'wil4UqBDDwA',title:'Sentadilla en cinco pasos',category:'Fuerza',detail:'Demostración de movimiento'},
 {id:'zfY5XXa26ug',title:'Cómo hacer la plancha',category:'Resistencia muscular',detail:'Control de la postura'},
 {id:'JdVQ3Tv5vgs',title:'Sentadilla: técnica de ejecución',category:'Resistencia muscular',detail:'Revisar la técnica antes de repetir'},
 {id:'og35xUn-y_o',title:'Rutina de movilidad y flexibilidad',category:'Flexibilidad',detail:'Secuencia de movilidad'},
 {id:'memt1xgVj2k',title:'Rutina de movilidad articular',category:'Flexibilidad',detail:'Movilidad general'},
 {id:'Q19zrzNnVWs',title:'Movilidad activa de tobillo',category:'Movilidad',detail:'Movimientos de tobillo'},
 {id:'vGDRKIMoBVk',title:'Movilidad de hombros para principiantes',category:'Movilidad',detail:'Movimientos de hombros'},
 {id:'AsRvLpGKDzw',title:'Ejercicios de movilidad de hombro',category:'Movilidad',detail:'Movimientos de hombros'},
];
export function RecommendedExerciseVideos({categories=[],alarm=false}:{categories?:Component[];alarm?:boolean}) {
 const [expanded,setExpanded]=useState(false);
 const [playing,setPlaying]=useState('');
 const [filter,setFilter]=useState<Component|'Todas'>('Todas');
 const unique=Array.from(new Set(categories));
 const preferred=unique.length?videos.filter(v=>unique.includes(v.category)):videos;
 const first=preferred.slice(0,3);
 const all=filter==='Todas'?[...preferred,...videos.filter(v=>!preferred.includes(v))]:videos.filter(v=>v.category===filter);
 const shown=expanded?all:first;
 if(alarm) return <div className="rounded-xl border border-amber-500/40 p-3 text-sm">Entrenamientos en pausa: ante síntomas de alarma, detené la actividad y solicitá valoración profesional.</div>;
 return <section className="space-y-3">
   <h3 className="font-bold flex items-center gap-2"><Youtube size={19} className="text-red-500"/> Entrenamientos Recomendados</h3>
   <p className="text-xs opacity-70">Videos orientativos por capacidad física. Elegí con tu profesional los movimientos apropiados para vos.</p>
   {expanded && <select aria-label="Filtrar videos por capacidad" value={filter} onChange={e=>{setFilter(e.target.value as Component|'Todas');setPlaying('');}} className="rounded-lg border border-slate-400/40 bg-transparent px-3 py-2 text-sm">
     {['Todas','Cardiovascular','Fuerza','Resistencia muscular','Flexibilidad','Movilidad'].map(c=><option key={c}>{c}</option>)}
   </select>}
   <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
     {shown.map(v=><article key={v.category+v.id} className="overflow-hidden rounded-xl border border-slate-400/30">
       {playing===v.category+v.id?<iframe className="aspect-video w-full" src={'https://www.youtube-nocookie.com/embed/'+v.id+'?autoplay=1'} title={v.title}
         allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:
         <button type="button" className="relative block aspect-video w-full bg-slate-800" onClick={()=>setPlaying(v.category+v.id)} aria-label={'Reproducir '+v.title}>
           <img src={'https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg'} alt="" loading="lazy" className="h-full w-full object-cover"/>
           <span className="absolute inset-0 flex items-center justify-center"><span className="rounded-full bg-red-600 p-3 text-white"><Play size={20} fill="currentColor"/></span></span>
         </button>}
       <div className="space-y-1 p-3">
         <div className="text-xs text-teal-500 font-semibold">{v.category}</div><h4 className="text-sm font-bold">{v.title}</h4>
         <p className="text-xs opacity-70">{v.detail}</p>
         <a className="inline-flex items-center gap-1 text-xs underline" href={'https://www.youtube.com/watch?v='+v.id} target="_blank" rel="noopener noreferrer">Abrir en YouTube <ExternalLink size={12}/></a>
       </div>
     </article>)}
   </div>
   <button type="button" className="rounded-lg border border-slate-400/40 px-4 py-2 text-sm font-semibold" onClick={()=>{setExpanded(!expanded);setFilter('Todas');setPlaying('');}}>
     {expanded?'Ver menos':'Ver más recomendados'}
   </button>
 </section>;
}

