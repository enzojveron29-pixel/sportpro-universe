import { Router, type Request } from 'express';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { database, supabaseStoreEnabled } from './supabaseStore.ts';
import { currentAccess, type AccessActor } from './institutionAccess.ts';
import { decideAccess, type Scope } from '../lib/institutionAccess.ts';
import { recordAccessEvent } from './accessAudit.ts';

type RecordVersion={id:string;revision:number;data:Record<string,unknown>;scope:Scope;deleted:boolean;actor:string;createdAt:string};
const features=new Set(['evaluaciones:perfiles','evaluaciones:pruebas','evaluaciones:protocolos']);
const validId=(s:unknown):s is string=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,128}$/.test(s);
const folder=(inst:string,feature:string,id:string)=>path.resolve(process.env.SPORTPRO_ACCESS_DATA_DIR||'.registration_data','access-records',inst,feature.replace(':','_'),id);
async function versions(inst:string,feature:string,id:string):Promise<RecordVersion[]> {
 if(supabaseStoreEnabled) {
   const rows=await database()`select resource_id as id, revision, data, scope, deleted, actor, created_at from sportpro_app.institution_resource_versions where institution_id=${inst} and feature=${feature} and resource_id=${id} order by revision desc`;
   return rows.map(r=>({...r,createdAt:new Date(r.created_at).toISOString()})) as RecordVersion[];
 }
 if(process.env.VERCEL)throw new Error('Supabase no está configurado.');
 let files:string[];try{files=await readdir(folder(inst,feature,id));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return [];throw e;}
 return Promise.all(files.filter(f=>/^\d+\.json$/.test(f)).sort((a,b)=>parseInt(b)-parseInt(a)).map(async f=>JSON.parse(await readFile(path.join(folder(inst,feature,id),f),'utf8')) as RecordVersion));
}
async function ids(inst:string,feature:string):Promise<string[]> {
 if(supabaseStoreEnabled) return (await database()`select distinct resource_id from sportpro_app.institution_resource_versions where institution_id=${inst} and feature=${feature}`).map(r=>r.resource_id);
 if(process.env.VERCEL)throw new Error('Supabase no está configurado.');
 try{return await readdir(path.dirname(folder(inst,feature,'_')));}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return [];throw e;}
}
async function append(inst:string,feature:string,v:RecordVersion) {
 if(supabaseStoreEnabled) {
   await database()`insert into sportpro_app.institution_resource_versions (institution_id,feature,resource_id,revision,data,scope,deleted,actor,created_at)
     values (${inst},${feature},${v.id},${v.revision},${JSON.stringify(v.data)}::jsonb,${JSON.stringify(v.scope)}::jsonb,${v.deleted},${v.actor},${v.createdAt})`;
 } else {
   if(process.env.VERCEL)throw new Error('Supabase no está configurado.');
   const dir=folder(inst,feature,v.id);await mkdir(dir,{recursive:true});
   await writeFile(path.join(dir,v.revision+'.json'),JSON.stringify(v),{flag:'wx'});
 }
}
// Scope comes from the stored record, never from a caller-supplied authorization scope.
export function physicalRecordScope(feature:string,id:string,data:Record<string,unknown>):Scope|null {
 if(data.id!==id)return null;
 if(feature==='evaluaciones:perfiles')return {resource:[id],person:[id]};
 if(feature==='evaluaciones:pruebas')return validId(data.profileId)?{resource:[id],person:[data.profileId]}:null;
 if(feature==='evaluaciones:protocolos')return {resource:[id]};
 return null;
}
export function physicalRecordsRouter(resolve:(req:Request)=>Promise<AccessActor|null>,exists:(id:string)=>boolean) {
 const router=Router();
 router.use('/:inst/:feature',async(req,res,next)=>{
   res.setHeader('Cache-Control','no-store');
   try {
     const a=await resolve(req);if(!a){res.status(401).json({error:'Iniciá sesión.'});return;}
     const inst=String(req.params.inst),feature=String(req.params.feature);
     if(!validId(inst)||!exists(inst)||!features.has(feature)){res.status(404).json({error:'Función inexistente.'});return;}
     const v=await currentAccess(inst);if(!v){res.status(403).json({error:'La institución no tiene una política activa.'});return;}
     res.locals.actor=a;res.locals.policy=v.policy;res.locals.inst=inst;res.locals.feature=feature;next();
   } catch {res.status(503).json({error:'No se pudo verificar el acceso.'});}
 });
 router.get('/:inst/:feature',async(_req,res)=>{
   const {actor,policy,inst,feature}=res.locals;
   try {
     const member=policy.members.find((m:any)=>m.email.toLowerCase()===actor.email.toLowerCase());
     const unscoped=member?{...policy,members:[{...member,scope:{}}]}:policy;
     if(!decideAccess(unscoped,actor.email,feature,'view')){res.status(403).json({error:'Sin acceso a esta función.'});return;}
     const list=[];
     for(const id of await ids(inst,feature)) {
       if(!validId(id))continue;
       const v=(await versions(inst,feature,id))[0];
       if(v&&!v.deleted&&decideAccess(policy,actor.email,feature,'view',v.scope))list.push(v);
     }
     await recordAccessEvent(inst,actor.email,feature,'view','list');
     res.json({records:list});
   } catch {res.status(503).json({error:'No se pudieron cargar los registros.'});}
 });
 router.get('/:inst/:feature/:id/history',async(req,res)=>{
   const {actor,policy,inst,feature}=res.locals;const id=String(req.params.id);
   if(!validId(id)){res.status(400).json({error:'Registro inválido.'});return;}
   try {
     const h=await versions(inst,feature,id);
     if(!h.length||!decideAccess(policy,actor.email,feature,'view',h[0].scope)){res.status(403).json({error:'Sin acceso al registro.'});return;}
     await recordAccessEvent(inst,actor.email,feature,'view','history:'+id);
     res.json({records:h.filter(v=>decideAccess(policy,actor.email,feature,'view',v.scope))});
   } catch {res.status(503).json({error:'No se pudo consultar el historial.'});}
 });
 router.post('/:inst/:feature/:id/authorize',async(req,res)=>{
   const {actor,policy,inst,feature}=res.locals;const id=String(req.params.id);
   if(!validId(id)){res.status(400).json({error:'Registro inválido.'});return;}
   try {
     const v=(await versions(inst,feature,id))[0];
     if(!v||v.deleted||!decideAccess(policy,actor.email,feature,'view',v.scope)||!decideAccess(policy,actor.email,feature,'export',v.scope)) {
       res.status(403).json({error:'Sin permiso para exportar este registro.'});return;
     }
     await recordAccessEvent(inst,actor.email,feature,'export',id);
     res.json({ok:true});
   } catch {res.status(503).json({error:'No se pudo registrar la exportación.'});}
 });
 router.put('/:inst/:feature/:id',async(req,res)=>{
   const {actor,policy,inst,feature}=res.locals;const id=String(req.params.id);
   const {data,expectedRevision}=req.body||{};
   if(!validId(id)||!data||typeof data!=='object'||Array.isArray(data)||JSON.stringify(data).length>1000000||!Number.isInteger(expectedRevision)||expectedRevision<0) {
     res.status(400).json({error:'Registro inválido.'});return;
   }
   const scope=physicalRecordScope(feature,id,data);
   if(!scope){res.status(400).json({error:'El registro no tiene un alcance válido.'});return;}
   try {
     const current=(await versions(inst,feature,id))[0];
     if((current?.revision||0)!==expectedRevision){res.status(409).json({error:'El registro cambió. Recargá antes de guardar.'});return;}
     const action=current?'edit':'create';
     if(!decideAccess(policy,actor.email,feature,action,scope) || (current&&!decideAccess(policy,actor.email,feature,action,current.scope))) {
       res.status(403).json({error:'Sin permiso para esta operación y alcance.'});return;
     }
     const v:RecordVersion={id,revision:expectedRevision+1,data,scope,deleted:false,actor:actor.email,createdAt:new Date().toISOString()};
     await append(inst,feature,v);res.json({revision:v.revision});
   } catch(e) {res.status(['23505','EEXIST'].includes((e as {code:string}).code)?409:503).json({error:'No se pudo guardar. Recargá antes de volver a intentar.'});}
 });
 return router;
}
