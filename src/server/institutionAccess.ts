import { Router, type Request } from 'express';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { database, supabaseStoreEnabled } from './supabaseStore.ts';
import { accessActions, accessModules, accessTemplates, analyzeActivities, decideAccess, featureIds, proposePolicy, scopeKeys, visibleModule, type AccessPolicy, type Grant } from '../lib/institutionAccess.ts';
import { getActivityCapabilityProfile } from '../lib/roleCapabilityMatrix.ts';
import type { SportProRole } from '../types/sportpro';
import { accessEvents } from './accessAudit.ts';

export type AccessActor = {uid:string; email:string; role?:string; institutionId?:string; isSuperadmin:boolean};
type Version = {revision:number; policy:AccessPolicy; actor:string; reason:string; createdAt:string};
const validId=(s:unknown):s is string=>typeof s==='string' && /^[a-zA-Z0-9_-]{1,128}$/.test(s);
const emailOk=(s:unknown):s is string=>typeof s==='string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length<=254;
const dir=path.resolve(process.env.SPORTPRO_ACCESS_DATA_DIR||'.registration_data','access-policies');
const isObject=(x:unknown):x is Record<string,any>=>!!x && typeof x==='object' && !Array.isArray(x);
function validGrants(x:unknown):x is Grant[] {
 return Array.isArray(x)&&x.length<=5000&&x.every(g=>isObject(g)&&featureIds.has(g.feature)&&accessActions.includes(g.action)&&['allow','deny'].includes(g.effect));
}
export function validPolicy(p:unknown):p is AccessPolicy {
 if(!isObject(p)||p.version!==1||!accessTemplates.some(t=>t.id===p.template)||!Array.isArray(p.activities)||p.activities.some((v:unknown)=>!accessTemplates.some(t=>t.id===v))||
 (p.description!==undefined&&(typeof p.description!=='string'||p.description.length>4000))||
 !Array.isArray(p.departments)||p.departments.length>100||p.departments.some((v:unknown)=>typeof v!=='string'||!v.trim()||v.length>100)||!isObject(p.modules)||
 Object.entries(p.modules).some(([k,v])=>!accessModules.includes(k)||!['essential','recommended','optional','none'].includes(String(v)))||
 !Array.isArray(p.roles)||p.roles.length>200||!p.roles.every((r:unknown)=>isObject(r)&&validId(r.id)&&typeof r.name==='string'&&r.name.trim().length>0&&r.name.length<=100&&validGrants(r.grants))||
 !Array.isArray(p.members)||p.members.length>5000) return false;
 const ids=p.roles.map((r:any)=>r.id);
 if(new Set(ids).size!==ids.length || new Set(p.members.map((m:any)=>String(m?.email).toLowerCase())).size!==p.members.length) return false;
 if(p.savedTemplates!==undefined && (!Array.isArray(p.savedTemplates)||p.savedTemplates.length>100||p.savedTemplates.some((t:unknown)=>
   !isObject(t)||!validId(t.id)||typeof t.name!=='string'||!t.name.trim()||t.name.length>100||
   !validPolicy({...t,version:1,members:[],savedTemplates:undefined})))) return false;
 return p.members.every((m:unknown)=>isObject(m)&&emailOk(m.email)&&['pending','active','suspended','inactive'].includes(m.status)&&Array.isArray(m.roles)&&m.roles.every((r:unknown)=>ids.includes(r))&&validGrants(m.exceptions)&&isObject(m.scope)&&
 Object.entries(m.scope).every(([k,v])=>scopeKeys.includes(k as any)&&Array.isArray(v)&&v.length<=100&&v.every(s=>typeof s==='string'&&s.length>0&&s.length<=128)));
}
export async function accessHistory(id:string):Promise<Version[]> {
 if(!validId(id)) throw new Error('Institución inválida.');
 if(supabaseStoreEnabled) {
   const rows=await database()`select revision, document as policy, actor, reason, created_at from sportpro_app.institution_access_versions where institution_id=${id} order by revision desc`;
   return rows.map(r=>({revision:r.revision,policy:r.policy,actor:r.actor,reason:r.reason,createdAt:new Date(r.created_at).toISOString()})) as Version[];
 }
 if(process.env.VERCEL) throw new Error('Supabase no está configurado.');
 const folder=path.join(dir,id);
 let files:string[]; try {files=await readdir(folder);} catch(e) {if((e as NodeJS.ErrnoException).code==='ENOENT') return []; throw e;}
 return Promise.all(files.filter(f=>/^\d+\.json$/.test(f)).sort((a,b)=>parseInt(b)-parseInt(a)).map(async f=>JSON.parse(await readFile(path.join(folder,f),'utf8')) as Version));
}
export async function currentAccess(id:string):Promise<Version|null> {
 if(!validId(id)) throw new Error('Institución inválida.');
 if(supabaseStoreEnabled) {
   const rows=await database()`select revision, document as policy, actor, reason, created_at from sportpro_app.institution_access_versions where institution_id=${id} order by revision desc limit 1`;
   return rows.length?{revision:rows[0].revision,policy:rows[0].policy as AccessPolicy,actor:rows[0].actor,reason:rows[0].reason,createdAt:new Date(rows[0].created_at).toISOString()}:null;
 }
 return (await accessHistory(id))[0]??null;
}
async function append(id:string,v:Version) {
 if(supabaseStoreEnabled) {
   await database()`insert into sportpro_app.institution_access_versions (institution_id,revision,document,actor,reason,created_at) values (${id},${v.revision},${JSON.stringify(v.policy)}::jsonb,${v.actor},${v.reason},${v.createdAt})`;
 } else {
   if(process.env.VERCEL) throw new Error('Supabase no está configurado.');
   const folder=path.join(dir,id); await mkdir(folder,{recursive:true});
   await writeFile(path.join(folder,`${v.revision}.json`),JSON.stringify(v),{flag:'wx'});
 }
}
const bootstrap=(a:AccessActor,id:string)=>a.isSuperadmin || (a.institutionId===id && ['Presidente','Administrador','Dueño de Gimnasio'].includes(a.role||''));
export function canManageAccess(a:AccessActor,id:string,v:Version|null) {
 return a.isSuperadmin || (v ? decideAccess(v.policy,a.email,'institution:access','administer') : bootstrap(a,id));
}
type LegacyMember={email:string;role:SportProRole;ax02RoleCode?:string};
export function institutionAccessRouter(resolve:(req:Request)=>Promise<AccessActor|null>, exists:(id:string)=>boolean, legacyMembers:(id:string)=>LegacyMember[], describe:(id:string)=>string, directory:()=>{id:string;name:string}[]) {
 const router=Router();
 // Only the presence of a policy is public; its contents and membership are not.
 router.get('/status/:id',async(req,res)=>{
   const id=String(req.params.id);res.setHeader('Cache-Control','no-store');
   if(!validId(id)){res.status(400).json({error:'Institución inválida.'});return;}
   try{res.json({active:!!(await currentAccess(id))});}catch{res.status(503).json({error:'No se pudo verificar la política.'});}
 });
 router.use(async(req,res,next)=>{
   res.setHeader('Cache-Control','no-store');
   try {const actor=await resolve(req); if(!actor){res.status(401).json({error:'Iniciá sesión para gestionar los accesos.'});return;} res.locals.actor=actor;next();}
   catch {res.status(503).json({error:'No se pudo verificar la sesión.'});}
 });
 router.get('/directory',async(_req,res)=>{
   const a=res.locals.actor as AccessActor;
   if(!a.isSuperadmin){res.status(403).json({error:'Sin permiso de superadministración.'});return;}
   try {
     const institutions=await Promise.all(directory().map(async i=>{
       const v=await currentAccess(i.id);
       return {...i,revision:v?.revision||0,template:v?.policy.template||null,roles:v?.policy.roles.length||0,members:v?.policy.members.length||0};
     }));
     res.json({institutions});
   } catch {res.status(503).json({error:'No se pudo consultar el directorio.'});}
 });
 router.get('/memberships',async(_req,res)=>{
   const a=res.locals.actor as AccessActor;
   try {
     let ids:string[];
     if(supabaseStoreEnabled) ids=(await database()`select distinct institution_id from sportpro_app.institution_access_versions`).map(r=>r.institution_id);
     else {try {ids=await readdir(dir);} catch(e) {if((e as NodeJS.ErrnoException).code!=='ENOENT') throw e;ids=[];}}
     const memberships=[];
     for(const id of ids.filter(x=>validId(x)&&exists(x))) {
       const v=await currentAccess(id); const m=v?.policy.members.find(x=>x.email.toLowerCase()===a.email.toLowerCase()&&['active','pending'].includes(x.status));
       if(m) memberships.push({institutionId:id,status:m.status,roles:m.roles.map(r=>v!.policy.roles.find(x=>x.id===r)?.name||r)});
     }
     res.json({memberships});
   } catch {res.status(503).json({error:'No se pudieron consultar las instituciones.'});}
 });
 router.post('/:id/accept',async(req,res)=>{
   const id=String(req.params.id), a=res.locals.actor as AccessActor;
   if(!validId(id)||!exists(id)){res.status(404).json({error:'Institución inexistente.'});return;}
   try {
     const v=await currentAccess(id); const member=v?.policy.members.find(m=>m.email.toLowerCase()===a.email.toLowerCase()&&m.status==='pending');
     if(!v||!member){res.status(404).json({error:'No hay una invitación pendiente para esta cuenta.'});return;}
     const policy={...v.policy,members:v.policy.members.map(m=>m===member?{...m,status:'active' as const}:m)};
     await append(id,{revision:v.revision+1,policy,actor:a.email,reason:'Aceptación de invitación',createdAt:new Date().toISOString()});
     res.json({ok:true});
   } catch(e) {res.status(['23505','EEXIST'].includes((e as {code:string}).code)?409:503).json({error:'No se pudo aceptar la invitación. Recargá e intentá nuevamente.'});}
 });
 router.get('/:id/me',async(req,res)=>{
   const id=String(req.params.id), a=res.locals.actor as AccessActor;
   if(!validId(id)||!exists(id)){res.status(404).json({error:'Institución inexistente.'});return;}
   try {
     const v=await currentAccess(id); const member=v?.policy.members.find(m=>m.email.toLowerCase()===a.email.toLowerCase());
     const candidates=v&&member?[...member.exceptions,...v.policy.roles.filter(r=>member.roles.includes(r.id)).flatMap(r=>r.grants)]:[];
     const grants=v?[...new Set(candidates.filter(g=>g.effect==='allow').map(g=>g.feature+'|'+g.action))].map(k=>{const [feature,action]=k.split('|');return {feature,action};})
       .filter(g=>decideAccess(v.policy,a.email,g.feature,g.action as any)):[];
     res.json({active:!!v,revision:v?.revision||0,canManage:canManageAccess(a,id,v),email:a.email,
       modules:v?accessModules.filter(m=>visibleModule(v.policy,a.email,m)):[],
       grants});
   } catch {res.status(503).json({error:'No se pudo consultar la política.'});}
 });
 router.get('/:id',async(req,res)=>{
   const id=String(req.params.id), a=res.locals.actor as AccessActor;
   if(!validId(id)||!exists(id)){res.status(404).json({error:'Institución inexistente.'});return;}
   try {const history=await accessHistory(id); if(!canManageAccess(a,id,history[0]||null)){res.status(403).json({error:'Sin permiso para administrar accesos.'});return;}
     res.json({current:history[0]||null,history:history.map(({revision,actor,reason,createdAt})=>({revision,actor,reason,createdAt}))});
   } catch {res.status(503).json({error:'No se pudo consultar el historial.'});}
 });
 router.get('/:id/proposal',async(req,res)=>{
   const id=String(req.params.id), a=res.locals.actor as AccessActor;
   if(!validId(id)||!exists(id)){res.status(404).json({error:'Institución inexistente.'});return;}
   try {
     const current=await currentAccess(id);
     if(!canManageAccess(a,id,current)){res.status(403).json({error:'Sin permiso.'});return;}
     const description=describe(id).slice(0,4000);
     const detected=analyzeActivities(description);
     const policy={...proposePolicy(detected[0]||'multideporte',detected.slice(1),a.email),description};
     const sensitive=new Set(['ficha_medica','nutricion','evaluaciones','finanzas','recursos_humanos','administracion_institucional']);
     for(const m of legacyMembers(id)) {
       if(policy.members.some(x=>x.email===m.email.toLowerCase())) continue;
       const key=m.ax02RoleCode||m.role; const roleId='legacy_'+key.replace(/[^a-zA-Z0-9_-]/g,'_');
       if(!policy.roles.some(r=>r.id===roleId)) {
         const allowed=getActivityCapabilityProfile({baseRole:m.role,ax02RoleCode:m.ax02RoleCode}).allowedModuleIds;
         policy.roles.push({id:roleId,name:m.role+' · propuesta',grants:[...allowed].filter(x=>policy.modules[x]&&!sensitive.has(x)).map(x=>({feature:x+':access',action:'view',effect:'allow'}))});
       }
       policy.members.push({email:m.email.toLowerCase(),roles:[roleId],status:'active',scope:{},exceptions:[]});
     }
     res.json({policy});
   } catch {res.status(503).json({error:'No se pudo preparar la migración.'});}
 });
 router.get('/:id/versions/:revision',async(req,res)=>{
   const id=String(req.params.id), a=res.locals.actor as AccessActor;
   if(!validId(id)||!exists(id)){res.status(404).json({error:'Institución inexistente.'});return;}
   try {const h=await accessHistory(id);if(!canManageAccess(a,id,h[0]||null)){res.status(403).json({error:'Sin permiso.'});return;}
     const v=h.find(x=>x.revision===Number(req.params.revision));if(!v){res.status(404).json({error:'Versión inexistente.'});return;}res.json(v);
   } catch {res.status(503).json({error:'No se pudo consultar la versión.'});}
 });
 router.get('/:id/events',async(req,res)=>{
   const id=String(req.params.id), a=res.locals.actor as AccessActor;
   if(!validId(id)||!exists(id)){res.status(404).json({error:'Institución inexistente.'});return;}
   try {if(!canManageAccess(a,id,await currentAccess(id))){res.status(403).json({error:'Sin permiso.'});return;}
     res.json({events:await accessEvents(id)});
   } catch {res.status(503).json({error:'No se pudo consultar la auditoría.'});}
 });
 router.put('/:id',async(req,res)=>{
   const id=String(req.params.id), a=res.locals.actor as AccessActor; const {policy,expectedRevision,reason,approved}=req.body||{};
   if(!validId(id)||!exists(id)){res.status(404).json({error:'Institución inexistente.'});return;}
   if(!validPolicy(policy)||approved!==true||!Number.isInteger(expectedRevision)||typeof reason!=='string'||!reason.trim()||reason.length>500){res.status(400).json({error:'Revisá la propuesta, el motivo y la aprobación.'});return;}
   try {
     const current=await currentAccess(id); if(!canManageAccess(a,id,current)){res.status(403).json({error:'Sin permiso para administrar accesos.'});return;}
     if((current?.revision||0)!==expectedRevision){res.status(409).json({error:'La política cambió. Recargá antes de guardar.'});return;}
     if(!policy.members.some(m=>m.status==='active' && decideAccess(policy,m.email,'institution:access','administer'))){res.status(400).json({error:'Debe quedar al menos un gestor activo sin restricciones de alcance.'});return;}
     const v:Version={revision:expectedRevision+1,policy,actor:a.email,reason:reason.trim(),createdAt:new Date().toISOString()};
     try {await append(id,v);} catch(e) {if(['23505','EEXIST'].includes((e as {code:string}).code)){res.status(409).json({error:'La política cambió. Recargá antes de guardar.'});return;} throw e;}
     res.json({current:v});
   } catch {res.status(503).json({error:'No se pudo guardar la política.'});}
 });
 return router;
}
