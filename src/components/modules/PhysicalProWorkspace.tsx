import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { Activity, ArrowLeft, BarChart3, Download, Dumbbell, History, Ruler, Settings, UserRound } from 'lucide-react';
import { useSportPro } from '../../context/SportProContext';
import { auth } from '../../lib/firebase';
import { toLocalDateISO } from '../../lib/calendarUtils';
import { alarmText, components, newId, type Pose } from '../../lib/physicalProGuides';
import { ageAt, authorizePhysicalExport, baseGuides, bodyIndicators, comparable, emptyBody, emptyProfile, importPhysicalRecord, interpret, positive, previewPhysicalImport, suspicious, savePhysical, subscribePhysical, subscribeRevisions, summarize, type BodyMeasures, type ConfigGuide, type PhysicalEvaluation, type PhysicalProfile, type Reference, type TestResult } from '../../lib/physicalProStore';
import { loadEvaluacionStore } from '../../lib/evaluacionFisicaProUtils';
import { exportPhysicalReport, recommendations } from '../../lib/physicalProReport';
import { TestDiagram } from './PhysicalTestDiagram';
import { PhysicalTestInfo } from './PhysicalTestInfo';
import { RecommendedExerciseVideos } from './RecommendedExerciseVideos';
import { EvaluacionFisicaProModule } from './EvaluacionFisicaProModule';
import { getAccessSummary, type AccessSummary } from '../../lib/institutionAccessClient';

const input='w-full rounded-lg border border-slate-400/40 bg-transparent px-3 py-2 text-sm';
const card='sp-card p-4 md:p-5 space-y-3';
const primary='rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40';
const secondary='rounded-lg border border-slate-400/40 px-3 py-2 text-sm disabled:opacity-40';
const today=()=>toLocalDateISO(new Date());

function LegacyHistory({institutionId}:{institutionId:string}) {
 const [legacy]=useState(()=>loadEvaluacionStore(institutionId).evaluations);
 return <details className={card}><summary className="font-semibold cursor-pointer">Historial anterior · {legacy.length} registros locales</summary>
   <p className="text-xs opacity-70">Consulta del formato anterior. Sus puntajes y referencias no se reutilizan en el análisis nuevo.</p>
   {legacy.map(e=><div key={e.id} className="text-sm border-b border-slate-400/25 py-2">
     <b>{e.athleteName}</b> · {e.dateISO} · {e.testName}: {e.primaryValue} {e.unit}
   </div>)}
 </details>;
}
const bodyGuide:Partial<Record<keyof BodyMeasures,{material:string;steps:string}>> = {
 weight:{material:'Balanza calibrada',steps:'Colocar la balanza en suelo firme. Subir sin calzado y con ropa ligera, quedarse quieto y registrar kg.'},
 height:{material:'Tallímetro',steps:'Sin calzado, ponerse erguido con pies apoyados. Mantener la mirada al frente y bajar la pieza horizontal hasta la cabeza. Registrar cm.'},
 fat:{material:'Equipo y protocolo de composición corporal',steps:'Identificar el método utilizado y seguir sus condiciones de preparación. Registrar porcentaje y método; es una estimación según la técnica.'},
 muscle:{material:'Equipo de composición corporal',steps:'Aplicar el método definido por el profesional. Registrar masa en kg y el método de estimación empleado.'},
 waist:{material:'Cinta flexible',steps:'Definir el punto anatómico con el profesional. Rodear la cintura sin comprimir, con cinta horizontal, y registrar cm.'},
 hip:{material:'Cinta flexible',steps:'De pie, rodear la zona de mayor perímetro glúteo con cinta horizontal sin comprimir. Registrar cm.'},
 abdomen:{material:'Cinta flexible',steps:'Definir y anotar el punto abdominal. Medir con la cinta horizontal, sin comprimir y con respiración natural.'},
 arm:{material:'Cinta flexible',steps:'Definir lado y punto del brazo. Mantener el brazo relajado y medir el perímetro sin comprimir.'},
 thigh:{material:'Cinta flexible',steps:'Definir lado y punto del muslo. Mantener postura estable y medir el perímetro con cinta horizontal.'},
};
function BodyGuide({field}:{field:keyof BodyMeasures}) {
 const g=bodyGuide[field]; if(!g)return null;
 return <details className="text-xs opacity-80"><summary className="cursor-pointer underline">Guía de medición</summary>
   <p><b>Material:</b> {g.material}</p><p>{g.steps}</p><p>Respetar privacidad, pedir consentimiento y detener si hay malestar.</p>
 </details>;
}

const roles=['Superadmin','Presidente','Administrador','Dueño de Gimnasio','Profesor','Entrenador','Director Técnico (DT)','Preparador Físico','Fisioterapeuta','Nutricionista'];
type Tab='perfil'|'medidas'|'pruebas'|'resultados'|'historial'|'admin';
const tabs:Array<[Tab,string,React.ReactNode]>=[
 ['perfil','Evaluado',<UserRound size={17}/>],['medidas','Antropometría',<Ruler size={17}/>],
 ['pruebas','Pruebas',<Dumbbell size={17}/>],['resultados','Resultados',<BarChart3 size={17}/>],
 ['historial','Historial e informes',<History size={17}/>],['admin','Administración',<Settings size={17}/>]
];
const bodyFields:Array<[keyof BodyMeasures,string,string]>=[
 ['weight','Peso','kg'],['height','Altura','cm'],['fat','Grasa corporal','%'],['muscle','Masa muscular','kg'],
 ['waist','Cintura','cm'],['hip','Cadera','cm'],['abdomen','Abdomen','cm'],['arm','Brazo','cm'],['thigh','Muslo','cm']
];
function Field({label,value,onChange,type='text'}:{label:string;value:string;onChange:(v:string)=>void;type?:string}) {
 return <label className="block text-sm">{label}<input className={input} type={type} value={value} onChange={e=>onChange(e.target.value)} /></label>;
}

function HistoryPanel({evaluations,profiles,filter,setFilter,open,institution,revId,setRevId,revisions,compareId,setCompareId,exportReport}:{
 exportReport:(e:PhysicalEvaluation)=>void;
 evaluations:PhysicalEvaluation[];profiles:PhysicalProfile[];filter:string;setFilter:(s:string)=>void;
 open:(e:PhysicalEvaluation)=>void;institution:string;revId:string;setRevId:(s:string)=>void;
 revisions:PhysicalEvaluation[]|null;compareId:string;setCompareId:(s:string)=>void;
}) {
 const [test,setTest]=useState('');
 const list=evaluations.filter(e=>!filter||e.profileId===filter).sort((a,b)=>b.date.localeCompare(a.date));
 const current=list.find(e=>e.id===compareId)||list[0];
 const person= current?evaluations.filter(e=>e.profileId===current.profileId).sort((a,b)=>a.date.localeCompare(b.date)):[];
 const guideIds=Array.from(new Map(person.flatMap(e=>e.results.map(r=>[r.guide.id,r.guide.name] as const))).entries());
 const selectedTest=test || guideIds[0]?.[0] || '';
 const currentResult=current?.results.find(r=>r.guide.id===selectedTest);
 const points=person.flatMap(e=>{
   const r=e.results.find(r=>r.guide.id===selectedTest);
   return r && currentResult && comparable(r,currentResult) ? [{date:e.date,value:positive(r.value)!}] : [];
 });
 const weights=person.flatMap(e=>{const v=positive(e.body.weight);return v?[{date:e.date,value:v}]:[];});
 const graph=(data:Array<{date:string;value:number}>,label:string)=>{
   const max=Math.max(1,...data.map(p=>p.value));
   return <div className="space-y-2"><h3 className="font-semibold text-sm">{label}</h3>
     {!data.length?<p className="text-xs opacity-60">Sin datos comparables.</p>:data.map((p,i)=><div key={i} className="flex items-center gap-2 text-xs">
       <span className="w-24">{p.date}</span><div className="flex-1 bg-slate-400/15 h-3 rounded"><div className="bg-teal-500 h-3 rounded" style={{width:(p.value/max*100)+'%'}}/></div><b>{p.value}</b>
     </div>)}</div>;
 };
 return <div className={card}>
   <h2 className="font-bold">Historial de evaluaciones</h2>
   <select className={input} value={filter} onChange={e=>{setFilter(e.target.value);setCompareId('');setTest('');}}>
     <option value="">Todos los evaluados</option>{profiles.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
   </select>
   {!list.length && <p className="text-sm opacity-70">No hay evaluaciones guardadas para esta selección.</p>}
   {list.map(e=><div key={e.id} className="border border-slate-400/25 rounded-lg p-3 flex flex-wrap gap-2 items-center">
     <div className="flex-1"><strong>{e.profile.name}</strong><p className="text-xs opacity-70">{e.date} · {summarize(e).status}</p></div>
     <button className={secondary} onClick={()=>open(e)}>Abrir</button>
     <button className={secondary} onClick={()=>exportReport(e)}>PDF</button>
     <button className={secondary} onClick={()=>{setRevId(revId===e.id?'':e.id);}}>Cambios</button>
     <button className={secondary} onClick={()=>{setCompareId(e.id);setTest('');}}>Comparar</button>
   </div>)}
   {revId && <div className="rounded-lg bg-slate-400/10 p-3 space-y-2"><h3 className="font-semibold">Versiones guardadas</h3>
     {!revisions?<p>Cargando…</p>:revisions.map((r,i)=><div key={i} className="flex gap-2 items-center text-sm">
       <span className="flex-1">{r.updated} · {r.evaluator}</span><button className={secondary} onClick={()=>open(r)}>Consultar versión</button>
     </div>)}</div>}
   {current && <div className="border-t border-slate-400/30 pt-3 space-y-4">
     <h3 className="font-bold">Evolución · {current.profile.name}</h3>
     {graph(weights,'Peso (kg)')}
     <select className={input} value={selectedTest} onChange={e=>setTest(e.target.value)}>
       {guideIds.map(([id,name])=><option key={id} value={id}>{name}</option>)}
     </select>
     {graph(points,'Prueba comparable · '+(currentResult?.guide.unit||''))}
     <p className="text-xs opacity-70">Solo se muestran resultados con el mismo protocolo, versión, unidad y condiciones declaradas.</p>
   </div>}
 </div>;
}
const poses:Pose[]=['standing','seated','walk','run','step','push','squat','plank','curl','reach','shoulder','hip','ankle','press','pull'];
function GuideAdmin({guides,save,busy}:{guides:ConfigGuide[];save:(g:ConfigGuide)=>Promise<boolean>;busy:boolean}) {
 const blank=():ConfigGuide=>({...baseGuides[0],id:newId(),name:'',version:'1.0',objective:'',system:'',materials:[],preparation:'',steps:[],measure:'',errors:'',safety:'',source:'',references:[]});
 const [edit,setEdit]=useState<ConfigGuide|null>(null);
 const [ref,setRef]=useState<Reference>({source:'',version:'',minAge:18,maxAge:120,sex:'Todos',min:null,max:null,favorableMin:null,favorableMax:null});
 const [refError,setRefError]=useState('');
 const [materials,setMaterials]=useState('');
 const [steps,setSteps]=useState('');
 const select=(g:ConfigGuide)=>{setEdit({...g,references:[...g.references]});setMaterials(g.materials.join('\n'));setSteps(g.steps.join('\n'));setRefError('');};
 const validRef=()=>!!ref.source.trim()&&!!ref.version.trim()&&ref.minAge>=0&&ref.maxAge>=ref.minAge&&ref.maxAge<=120&&
   (ref.min!==null||ref.max!==null)&&(ref.min===null||ref.max===null||ref.min<=ref.max)&&
   (ref.favorableMin===null||ref.favorableMax===null||ref.favorableMin<=ref.favorableMax);
 const addRef=()=>{
   if(!edit||!validRef()){setRefError('Completá fuente, versión, edades y al menos un límite válido.');return;}
   setEdit({...edit,references:[...edit.references,{...ref}]});setRefError('');
   setRef({...ref,source:'',version:'',min:null,max:null,favorableMin:null,favorableMax:null});
 };
 const submit=async()=>{
   if(!edit||!edit.name.trim()||!edit.source.trim()||!edit.version.trim()||!steps.trim()||!materials.trim()||!edit.unit.trim()||
     !edit.objective.trim()||!edit.system.trim()||!edit.preparation.trim()||!edit.measure.trim()||!edit.errors.trim()||!edit.safety.trim()) return;
   const g={...edit,materials:materials.split('\n').map(s=>s.trim()).filter(Boolean),steps:steps.split('\n').map(s=>s.trim()).filter(Boolean)};
   const previous=guides.find(x=>x.id===g.id);
   const procedure=(x:ConfigGuide)=>JSON.stringify([x.name,x.unit,x.component,x.objective,x.system,x.materials,x.preparation,x.steps,x.measure,x.errors,x.safety,x.pose]);
   if(previous && previous.version===g.version && procedure(previous)!==procedure(g)) {
     setRefError('Incrementá la versión al modificar el procedimiento para mantener comparaciones válidas.');return;
   }
   if(await save(g)) setEdit(null);
 };
 return <div className={card}>
   <h2 className="font-bold">Administración de protocolos</h2>
   <p className="text-sm opacity-70">Las evaluaciones guardan una copia del protocolo utilizado. Al cambiar su procedimiento, incrementá la versión.</p>
   <button className={primary} onClick={()=>select(blank())}>Nuevo protocolo</button>
   <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{guides.map(g=><button key={g.id} className={secondary} onClick={()=>select(g)}>{g.name} · {g.active?'Activo':'Inactivo'}</button>)}</div>
   {edit && <div className="space-y-3 border-t border-slate-400/30 pt-3">
     <h3 className="font-semibold">Editar protocolo</h3>
     {(['name','version','unit','objective','system','preparation','measure','errors','safety','source'] as const).map((k,i)=>
       <Field key={k} label={['Nombre','Versión','Unidad','Objetivo','Sistema corporal','Preparación','Medición','Errores','Seguridad','Fuente'][i]} value={edit[k]} onChange={v=>setEdit({...edit,[k]:v})}/>)}
     <label className="block text-sm">Capacidad<select className={input} value={edit.component} onChange={e=>setEdit({...edit,component:e.target.value as ConfigGuide['component']})}>
       {components.map(c=><option key={c}>{c}</option>)}</select></label>
     <label className="block text-sm">Diagrama<select className={input} value={edit.pose} onChange={e=>setEdit({...edit,pose:e.target.value as Pose})}>
       {poses.map(p=><option key={p}>{p}</option>)}</select></label>
     <Field label="Video del protocolo (URL HTTPS opcional)" value={edit.video||''} onChange={v=>setEdit({...edit,video:v})}/>
     <TextField label="Materiales (uno por línea)" value={materials} onChange={setMaterials}/>
     <TextField label="Pasos (uno por línea)" value={steps} onChange={setSteps}/>
     <div className="flex gap-4 text-sm">
       <label><input type="checkbox" checked={edit.active} onChange={e=>setEdit({...edit,active:e.target.checked})}/> Activo</label>
       <label><input type="checkbox" checked={edit.required} onChange={e=>setEdit({...edit,required:e.target.checked})}/> Obligatorio por defecto</label>
     </div>
     <div className="space-y-2 rounded-lg border border-slate-400/30 p-3">
       <h3 className="font-semibold">Referencias aplicables</h3>
       {edit.references.map((r,i)=><div key={i} className="text-sm flex gap-2"><span className="flex-1">{r.source} · {r.version} · {r.minAge}–{r.maxAge} años · {r.sex} · {r.min??'—'} a {r.max??'—'}</span>
         <button className="underline" onClick={()=>setEdit({...edit,references:edit.references.filter((_,j)=>j!==i)})}>Quitar</button></div>)}
       <Field label="Fuente bibliográfica" value={ref.source} onChange={v=>setRef({...ref,source:v})}/>
       <Field label="Versión de referencia" value={ref.version} onChange={v=>setRef({...ref,version:v})}/>
       {(['minAge','maxAge','min','max','favorableMin','favorableMax'] as const).map((k,i)=><label key={k} className="block text-sm">
         {['Edad mínima','Edad máxima','Límite inferior adecuado','Límite superior adecuado','Límite inferior favorable','Límite superior favorable'][i]}
         <input className={input} type="number" step="any" value={ref[k]??''} onChange={e=>setRef({...ref,[k]:e.target.value===''?null:Number(e.target.value)})}/>
       </label>)}
       <select className={input} value={ref.sex} onChange={e=>setRef({...ref,sex:e.target.value as Reference['sex']})}>
         {['Todos','Femenino','Masculino','Otro','No indicado'].map(s=><option key={s}>{s}</option>)}</select>
       <button className={secondary} onClick={addRef}>Agregar referencia</button>
       {refError && <p className="text-red-500 text-sm">{refError}</p>}
     </div>
     <button className={primary} disabled={busy} onClick={()=>void submit()}>Guardar protocolo</button>
     <button className={secondary} onClick={()=>setEdit(null)}>Cancelar</button>
   </div>}
 </div>;
}

function TextField({label,value,onChange}:{label:string;value:string;onChange:(v:string)=>void}) {
 return <label className="block text-sm">{label}<textarea className={input} rows={3} value={value} onChange={e=>onChange(e.target.value)} /></label>;
}
function makeEvaluation(p:PhysicalProfile,guides:ConfigGuide[],evaluator:string):PhysicalEvaluation {
 const ids=['walk6','upper_load','pushups','sit_reach','shoulder'];
 const chosen=ids.map(id=>guides.find(g=>g.id===id && g.active)).filter((g):g is ConfigGuide=>!!g);
 return {id:newId(),profileId:p.id,profile:{...p},date:today(),body:emptyBody(),
 results:chosen.map(guide=>({guide:{...guide,required:true},value:'',notes:'',read:false,started:false,alarm:false})),
 notes:'',updated:new Date().toISOString(),evaluator};
}
export function PhysicalProWorkspace() {
 const {activeInstitution,institutions,switchInstitution,user,effectiveRole,isModuleAllowed}=useSportPro();
 const [verified,setVerified]=useState<boolean|null>(null);
 const [access,setAccess]=useState<{id:string;summary:AccessSummary}|null>(null);
 const [accessError,setAccessError]=useState('');
 useEffect(()=>onAuthStateChanged(auth,u=>setVerified(!!u?.emailVerified)),[]);
 useEffect(()=>{
   if(!activeInstitution.id)return;
   let cancelled=false;setAccessError('');
   getAccessSummary(activeInstitution.id).then(summary=>{if(!cancelled)setAccess({id:activeInstitution.id,summary});})
     .catch(e=>{if(!cancelled)setAccessError(e.message);});
   return ()=>{cancelled=true;};
 },[activeInstitution.id,user?.uid]);
 if (!activeInstitution.id) return <div className={card}>
   <h2 className="font-bold">Evaluación Física PRO</h2>
   <p>Seleccioná una institución para consultar sus evaluaciones.</p>
   {institutions.map(i=><button key={i.id} className={secondary} onClick={()=>switchInstitution(i.id)}>{i.name}</button>)}
   {!institutions.length && <p className="text-sm opacity-70">No hay instituciones disponibles en esta sesión. Revisá la institución asignada a tu cuenta.</p>}
 </div>;
 if(accessError) return <div className={card}>{accessError}</div>;
 if(access?.id!==activeInstitution.id) return <div className={card}>Cargando permisos…</div>;
 if(access.summary.active) {
   if(!access.summary.modules.includes('evaluaciones')) return <div className={card}>Tu rol no tiene acceso a Evaluación Física PRO en esta institución.</div>;
   return <Workspace key={activeInstitution.id+':'+user?.uid} access={access.summary}/>;
 }
 if (!roles.includes(effectiveRole) || !isModuleAllowed('evaluaciones')) return <div className={card}>
   <h2 className="font-bold">Evaluación Física PRO</h2><p>Tu rol activo no tiene acceso profesional a las evaluaciones de esta institución. Revisá el rol y los permisos del módulo.</p></div>;
 if (verified===null) return <div className={card}>Cargando sesión…</div>;
 if (!verified) return <LegacyWorkspaceNotice/>;
 return <Workspace key={activeInstitution.id+':'+user?.uid}/>;
}
function LegacyWorkspaceNotice() {
 return <div className="space-y-3"><p className="sp-card p-3 text-sm">Vista anterior de Evaluación Física PRO. Para acceder al nuevo historial protegido, se requiere una sesión verificada y las reglas de Firebase actualizadas.</p><EvaluacionFisicaProModule/></div>;
}
function Workspace({access}:{access?:AccessSummary}) {
 const {activeInstitution,user,effectiveRole}=useSportPro(); const inst=activeInstitution.id;
 const [profiles,setProfiles]=useState<PhysicalProfile[]>([]);
 const [evaluations,setEvaluations]=useState<PhysicalEvaluation[]>([]);
 const [configs,setConfigs]=useState<ConfigGuide[]>([]);
 const [loaded,setLoaded]=useState(false);
 const [error,setError]=useState('');
 const [rulesUnavailable,setRulesUnavailable]=useState(false);
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 const [tab,setTab]=useState<Tab>('perfil');
 const [profile,setProfile]=useState<PhysicalProfile>(emptyProfile);
 const [draft,setDraft]=useState<PhysicalEvaluation|null>(null);
 const [guideId,setGuideId]=useState('');
 const [stage,setStage]=useState<'guide'|'record'>('guide');
 const [filter,setFilter]=useState('');
 const [compareId,setCompareId]=useState('');
 const [revisions,setRevisions]=useState<PhysicalEvaluation[]|null>(null);
 const [revId,setRevId]=useState('');
 useEffect(()=>{
   const fail=(e:Error)=>{if(/permission|insufficient permissions/i.test(e.message)) setRulesUnavailable(true);else setError('No se pudieron cargar los datos: '+e.message);};
   const a=subscribePhysical<PhysicalProfile>(inst,'physical_pro_profiles',setProfiles,fail);
   const b=subscribePhysical<PhysicalEvaluation>(inst,'physical_pro_evaluations',v=>{setEvaluations(v);setLoaded(true);},fail);
   const c=subscribePhysical<ConfigGuide>(inst,'physical_pro_protocols',setConfigs,fail);
   return ()=>{a();b();c();};
 },[inst]);
 useEffect(()=>{
   if (!revId) {setRevisions(null);return;}
   return subscribeRevisions(inst,revId,setRevisions,e=>setError(e.message));
 },[inst,revId]);
 const guides=useMemo(()=>{
   const map=new Map(baseGuides.map(g=>[g.id,g]));
   configs.forEach(g=>map.set(g.id,g));return Array.from(map.values());
 },[configs]);
 const summary=useMemo(()=>draft?summarize(draft):null,[draft]);
 const body=useMemo(()=>draft?bodyIndicators(draft.body):null,[draft]);
 const selectedResult=draft?.results.find(r=>r.guide.id===guideId);
 const persist=async(name:'physical_pro_profiles'|'physical_pro_protocols'|'physical_pro_evaluations',data:PhysicalProfile|ConfigGuide|PhysicalEvaluation,revision=false)=>{
   setBusy(true);setError('');setMessage('');
   try {await savePhysical(inst,name,data,revision);setMessage('Guardado en la nube.');return true;}
   catch(e){setError(e instanceof Error?e.message:'No se pudo guardar.');return false;}
   finally {setBusy(false);}
 };
 const updateDraft=(patch:Partial<PhysicalEvaluation>)=>setDraft(d=>d?{...d,...patch}:d);
 const updateResult=(id:string,patch:Partial<TestResult>)=>setDraft(d=>d?{...d,results:d.results.map(r=>r.guide.id===id?{...r,...patch}:r)}:d);
 const saveDraft=async()=>{
   if (!draft || !draft.profile.name.trim() || !draft.date) {setError('Completá el perfil y la fecha antes de guardar.');return;}
   const next={...draft,updated:new Date().toISOString()};
   if(await persist('physical_pro_evaluations',next,true)) setDraft(next);
 };
 const start=(p:PhysicalProfile)=>{
   setDraft(makeEvaluation(p,guides,user?.displayName||''));setGuideId('');setStage('guide');setTab('medidas');setMessage('');setError('');
 };
 const open=(e:PhysicalEvaluation)=>{setDraft(structuredClone(e));setGuideId('');setTab('resultados');setStage('guide');setRevId('');};
 const chooseGuide=(id:string)=>{setGuideId(id);setStage('guide');setTab('pruebas');};
 const toggleGuide=(g:ConfigGuide)=>{
   if (!draft) return;
   const exists=draft.results.some(r=>r.guide.id===g.id);
   updateDraft({results:exists?draft.results.filter(r=>r.guide.id!==g.id):[...draft.results,{guide:{...g},value:'',notes:'',read:false,started:false,alarm:false}]});
 };
 const compare=evaluations.find(e=>e.id===compareId && e.profileId===draft?.profileId);
 const exportReport=async(e:PhysicalEvaluation)=>{
   try {await authorizePhysicalExport(inst,e.id);exportPhysicalReport(e,activeInstitution.name);}
   catch(err){setError((err as Error).message);}
 };
 const [importPreview,setImportPreview]=useState<Awaited<ReturnType<typeof previewPhysicalImport>>|null>(null);
 const previewImport=async()=>{if(!access)return;setBusy(true);try{setImportPreview(await previewPhysicalImport(inst,access));setError('');}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const runImport=async()=>{
   if(!importPreview)return;setBusy(true);let saved=0,failed=0;
   for(const group of importPreview) for(const item of group.data) {
     try{await importPhysicalRecord(inst,group.name,item);saved++;}catch{failed++;}
   }
   setImportPreview(null);setBusy(false);setMessage('Importados: '+saved+'. Omitidos o rechazados: '+failed+'. Los datos anteriores se conservaron.');
 };
 if (rulesUnavailable && !access?.active) return <LegacyWorkspaceNotice/>;
 return <section className="space-y-4 p-3 md:p-6">
   <header className="rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 text-white p-5 md:p-7">
     <div className="flex items-center gap-2 text-teal-300 text-xs font-semibold"><Activity size={18}/> SPORTPRO · RENDIMIENTO</div>
     <h1 className="text-2xl md:text-3xl font-bold mt-2">Evaluación Física PRO</h1>
     <p className="text-sm text-slate-300 mt-1">{activeInstitution.name} · Evaluación, seguimiento y análisis</p>
     {draft && <div className="mt-4"><div className="text-xs text-teal-200">Evaluación de {draft.profile.name} · {draft.results.filter(r=>r.started && !!positive(r.value) && !r.alarm).length}/{draft.results.length} pruebas registradas</div>
       <div className="h-2 bg-white/20 rounded-full mt-2"><div className="h-2 rounded-full bg-teal-400" style={{width:(100*draft.results.filter(r=>r.started && !!positive(r.value) && !r.alarm).length/Math.max(1,draft.results.length))+'%'}}/></div></div>}
   </header>
   <nav className="flex flex-wrap gap-2" aria-label="Secciones de evaluación">{tabs.filter(([id])=>id!=='admin'||(access?.active?access.grants.some(g=>g.feature==='evaluaciones:protocolos'&&['create','edit'].includes(g.action)):['Superadmin','Presidente','Administrador','Dueño de Gimnasio'].includes(effectiveRole))).map(([id,label,icon])=>
     <button key={id} onClick={()=>{setTab(id);setGuideId('');setMessage('');setError('');}} className={tab===id?primary:secondary}><span className="inline-flex items-center gap-2">{icon}{label}</span></button>)}</nav>
   {error && <p role="alert" className="rounded-lg bg-red-500/15 p-3 text-sm text-red-500">{error}</p>}
   {message && <p role="status" className="text-sm text-teal-500">{message}</p>}
   {access?.active&&access.canManage&&<details className={card}><summary className="cursor-pointer font-semibold">Migrar historial anterior</summary>
     <p className="text-sm">La vista previa consulta Firebase con tu sesión. La importación conserva los registros anteriores y evita sobrescribir los nuevos.</p>
     <button className={secondary} disabled={busy} onClick={()=>void previewImport()}>Preparar vista previa</button>
     {importPreview&&<><p className="text-sm">{importPreview.map(g=>g.name+': '+g.data.length).join(' · ')}</p>
       <button className={primary} disabled={busy} onClick={()=>void runImport()}>Confirmar importación</button>
       <button className={secondary} onClick={()=>setImportPreview(null)}>Cancelar</button></>}
   </details>}
   {!loaded && !error && <p className="text-sm opacity-70">Cargando evaluaciones…</p>}
   {tab==='perfil' && <div className="grid gap-4 lg:grid-cols-2">
     <div className={card}>
       <h2 className="font-bold">Perfil del evaluado</h2>
       <Field label="Nombre y apellido" value={profile.name} onChange={v=>setProfile({...profile,name:v})}/>
       <Field label="Fecha de nacimiento" type="date" value={profile.birth} onChange={v=>setProfile({...profile,birth:v})}/>
       <p className="text-xs opacity-70">Edad actual: {ageAt(profile.birth,today())??'Sin calcular'}</p>
       <label className="block text-sm">Sexo para referencias específicas<select className={input} value={profile.sex} onChange={e=>setProfile({...profile,sex:e.target.value as PhysicalProfile['sex']})}>
         {['No indicado','Femenino','Masculino','Otro'].map(s=><option key={s}>{s}</option>)}</select></label>
       {(['goal','activity','experience','limitations','notes'] as const).map((k,i)=><TextField key={k} label={['Objetivo físico','Nivel de actividad','Experiencia deportiva','Antecedentes o limitaciones declaradas','Observaciones'][i]} value={profile[k]} onChange={v=>setProfile({...profile,[k]:v})}/>)}
       <div className="flex flex-wrap gap-2">
         <button className={primary} disabled={busy||!profile.name.trim()||ageAt(profile.birth,today())===null} onClick={()=>void persist('physical_pro_profiles',{...profile,name:profile.name.trim()})}>Guardar perfil</button>
         <button className={secondary} onClick={()=>setProfile(emptyProfile())}>Nuevo perfil</button>
       </div>
     </div>
     <div className={card}><h2 className="font-bold">Perfiles guardados</h2>
       {!profiles.length && <p className="text-sm opacity-70">Todavía no hay perfiles.</p>}
       {profiles.map(p=><div key={p.id} className="border border-slate-400/25 rounded-lg p-3 flex flex-wrap gap-2 items-center">
         <strong className="flex-1">{p.name}</strong><button className={secondary} onClick={()=>setProfile(p)}>Editar</button>
         <button className={primary} onClick={()=>start(p)}>Nueva evaluación</button>
       </div>)}
     </div>
   </div>}
   {(tab==='medidas'||tab==='pruebas'||tab==='resultados') && !draft && <div className={card}><p>Elegí un perfil para iniciar o abrí una evaluación del historial.</p><button className={primary} onClick={()=>setTab('perfil')}>Ir a perfiles</button></div>}
   {tab==='medidas' && draft && <div className={card}>
     <h2 className="font-bold">Antropometría · {draft.profile.name}</h2>
     <Field label="Nombre del evaluado en esta evaluación" value={draft.profile.name} onChange={v=>updateDraft({profile:{...draft.profile,name:v}})}/>
     <Field label="Nacimiento" type="date" value={draft.profile.birth} onChange={v=>updateDraft({profile:{...draft.profile,birth:v}})}/>
     <Field label="Fecha de evaluación" type="date" value={draft.date} onChange={v=>updateDraft({date:v})}/>
     <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{bodyFields.map(([k,label,unit])=><div key={k} className="space-y-1"><BodyGuide field={k}/><Field label={label+' ('+unit+')'} type="number" value={draft.body[k]} onChange={v=>updateDraft({body:{...draft.body,[k]:v}})}/></div>)}</div>
     <Field label="Método de estimación de grasa" value={draft.body.fatMethod} onChange={v=>updateDraft({body:{...draft.body,fatMethod:v}})}/>
     <Field label="Método de medición o estimación muscular" value={draft.body.muscleMethod} onChange={v=>updateDraft({body:{...draft.body,muscleMethod:v}})}/>
     <div className="grid grid-cols-2 md:grid-cols-3 gap-2">{[['IMC',body?.bmi,'kg/m²'],['Cintura / cadera',body?.waistHip,''],['Masa grasa estimada',body?.fatMass,'kg']].map(([label,v,u])=>
       <div key={String(label)} className="rounded-lg bg-teal-500/10 p-3"><div className="text-xs opacity-70">{label} · calculado</div><strong>{typeof v==='number'?v.toFixed(2)+' '+u:'—'}</strong></div>)}</div>
     <p className="text-xs opacity-70">El IMC no determina por sí solo la condición física. Registrá el método de las medidas estimadas.</p>
     <div className="flex gap-2"><button className={primary} onClick={()=>setTab('pruebas')}>Seleccionar pruebas</button><button className={secondary} disabled={busy} onClick={()=>void saveDraft()}>Guardar borrador</button></div>
   </div>}
   {tab==='pruebas' && draft && <>
     {!selectedResult ? <div className={card}>
       <h2 className="font-bold">Biblioteca de pruebas</h2><p className="text-sm opacity-70">Seleccioná las pruebas del protocolo. Se requiere al menos una por capacidad para el resultado general.</p>
       {components.map(c=><div key={c} className="space-y-2"><h3 className="font-semibold text-teal-500">{c}</h3>
         {guides.filter(g=>g.active&&g.component===c).map(g=>{
           const included=draft.results.some(r=>r.guide.id===g.id);
           return <div key={g.id} className="flex flex-wrap gap-2 items-center border border-slate-400/25 rounded-lg p-3">
             <span className="flex-1 text-sm">{g.name} · {g.unit}</span>
             <PhysicalTestInfo guide={g}/>
             <button className={secondary} onClick={()=>toggleGuide(g)}>{included?'Quitar':'Agregar'}</button>
             {included && <button className={primary} onClick={()=>chooseGuide(g.id)}>Ver guía</button>}
           </div>;
         })}</div>)}
       <button className={secondary} disabled={busy} onClick={()=>void saveDraft()}>Guardar borrador</button>
     </div> : <div className={card}>
       <button className={secondary} onClick={()=>setGuideId('')}><ArrowLeft size={15} className="inline"/> Biblioteca</button>
       <div className="flex items-center gap-2"><h2 className="text-xl font-bold">{selectedResult.guide.name}</h2><PhysicalTestInfo guide={selectedResult.guide}/></div>
       {stage==='guide' ? <>
         <p className="text-sm"><b>Objetivo:</b> {selectedResult.guide.objective}. <b>Sistema:</b> {selectedResult.guide.system}.</p>
         <TestDiagram pose={selectedResult.guide.pose}/>
         <p className="text-sm"><b>Materiales:</b> {selectedResult.guide.materials.join(', ')}</p>
         <p className="text-sm"><b>Preparación:</b> {selectedResult.guide.preparation} Usar ropa cómoda y un espacio seguro.</p>
         <h3 className="font-semibold">Procedimiento</h3><ol className="list-decimal pl-5 space-y-1 text-sm">{selectedResult.guide.steps.map((s,i)=><li key={i}>{s}</li>)}</ol>
         <p className="text-sm"><b>Medición:</b> {selectedResult.guide.measure} ({selectedResult.guide.unit})</p>
         <p className="text-sm"><b>Errores:</b> {selectedResult.guide.errors}</p>
         <div className="rounded-lg bg-amber-500/15 p-3 text-sm"><b>Seguridad:</b> {selectedResult.guide.safety} {alarmText}</div>
         <p className="text-xs opacity-70">Protocolo v{selectedResult.guide.version} · {selectedResult.guide.source}</p>
         {selectedResult.guide.video && /^https:\/\//.test(selectedResult.guide.video) && <a className="underline text-sm" href={selectedResult.guide.video} target="_blank" rel="noreferrer">Ver demostración del protocolo</a>}
         <label className="flex gap-2 text-sm"><input type="checkbox" checked={selectedResult.read} onChange={e=>updateResult(guideId,{read:e.target.checked})}/> Ya comprendí las instrucciones</label>
         <p className="text-xs opacity-70">Esta confirmación indica lectura de la guía y no autorización médica.</p>
         <button className={primary} disabled={!selectedResult.read||selectedResult.alarm} onClick={()=>{updateResult(guideId,{started:true});setStage('record');}}>Comenzar test</button>
       </> : <>
         <Field label={'Resultado ('+selectedResult.guide.unit+')'} type="number" value={selectedResult.value} onChange={v=>updateResult(guideId,{value:v})}/>
         {suspicious(selectedResult) && <label className="flex gap-2 text-sm text-amber-500"><input type="checkbox" checked={!!selectedResult.verified} onChange={e=>updateResult(guideId,{verified:e.target.checked})}/> Verifiqué el valor y la unidad ingresados</label>}
         <TextField label="Condiciones del protocolo (lado, variante, duración, equipo o distancia según corresponda)" value={selectedResult.notes} onChange={v=>updateResult(guideId,{notes:v})}/>
         {selectedResult.value && positive(selectedResult.value)===null && <p className="text-red-500 text-sm">Ingresá un valor positivo válido.</p>}
         {positive(selectedResult.value)!==null && <p className="text-sm">Interpretación: {interpret(selectedResult,draft.profile,draft.date)}</p>}
         <button className={secondary} onClick={()=>setStage('guide')}>Volver a instrucciones</button>
         <button className={primary} onClick={()=>setGuideId('')}>Volver a pruebas</button>
       </>}
       <label className="flex gap-2 text-sm text-red-500"><input type="checkbox" checked={selectedResult.alarm} onChange={e=>updateResult(guideId,{alarm:e.target.checked,...(e.target.checked?{started:false,value:''}:{})})}/> Se presentó un síntoma de alarma: detener la prueba</label>
       {selectedResult.alarm && <p className="text-sm text-red-500">{alarmText}</p>}
     </div>}
   </>}
   {tab==='resultados' && draft && summary && <div className={card}>
     <h2 className="font-bold">Resultado general de Evaluación Física PRO</h2>
     <div className="rounded-xl bg-teal-500/10 p-4"><div className="text-xs opacity-70">{draft.profile.name} · {draft.date}</div><strong className="text-xl">{summary.status}</strong></div>
     {summary.missing.length>0 && <p className="text-sm">Faltan capacidades: {summary.missing.join(', ')}.</p>}
     {components.map(c=><div key={c} className="border border-slate-400/25 rounded-lg p-3"><h3 className="font-semibold">{c}</h3>
       {draft.results.filter(r=>r.guide.component===c).map(r=><div key={r.guide.id} className="text-sm flex flex-wrap gap-2 justify-between">
         <span className="flex flex-1 items-center gap-1"><PhysicalTestInfo guide={r.guide}/>{r.guide.name}: {r.value||'—'} {r.guide.unit} · {interpret(r,draft.profile,draft.date)}</span>
         <button className="underline" onClick={()=>chooseGuide(r.guide.id)}>Abrir guía</button></div>)}
       {draft.results.filter(r=>r.guide.component===c).flatMap(r=>r.guide.references.map((ref,i)=><p key={r.guide.id+i} className="text-xs opacity-70">
         {r.guide.name}: referencia {ref.source} · {ref.version} · {ref.minAge}–{ref.maxAge} años · {ref.sex} · {ref.min??'—'} a {ref.max??'—'} {r.guide.unit}
       </p>))}
       {!draft.results.some(r=>r.guide.component===c) && <p className="text-sm opacity-60">No evaluada</p>}
     </div>)}
     <h3 className="font-semibold">Recomendaciones</h3><ul className="list-disc pl-5 text-sm">{recommendations(draft).map((r,i)=><li key={i}>{r}</li>)}</ul>
     <RecommendedExerciseVideos categories={draft.results.map(r=>r.guide.component)} alarm={summary.status==='Requiere atención'}/>
     <TextField label="Observaciones profesionales" value={draft.notes} onChange={v=>updateDraft({notes:v})}/>
     <div className="flex flex-wrap gap-2">
       <button className={secondary} onClick={()=>setTab('pruebas')}>Editar pruebas</button>
       <button className={primary} disabled={busy} onClick={()=>void saveDraft()}>Guardar evaluación</button>
       <button className={secondary} onClick={()=>void exportReport(draft)}><Download size={15} className="inline"/> Generar informe PDF</button>
     </div>
     <p className="text-xs opacity-70">Las conclusiones dependen de referencias documentadas aplicables. No es un diagnóstico ni certifica aptitud médica.</p>
   </div>}
   {draft && (tab==='medidas'||tab==='pruebas') && <div className="flex flex-wrap gap-2">
     <button className={secondary} onClick={()=>setTab('resultados')}>Ver resultados automáticos</button>
     <button className={secondary} disabled={busy} onClick={()=>void saveDraft()}>Guardar borrador</button></div>}
   {tab==='historial' && <HistoryPanel evaluations={evaluations} profiles={profiles} filter={filter} setFilter={setFilter} open={open} exportReport={e=>void exportReport(e)}
     institution={activeInstitution.name} revId={revId} setRevId={setRevId} revisions={revisions} compareId={compareId} setCompareId={setCompareId}/>}
   {tab==='historial' && !access?.active && <LegacyHistory institutionId={inst}/>}
   {tab==='admin' && <GuideAdmin guides={guides} save={g=>persist('physical_pro_protocols',g)} busy={busy}/>}
 </section>;
}

