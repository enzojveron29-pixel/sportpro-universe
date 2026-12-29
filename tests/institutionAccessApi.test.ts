import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { proposePolicy } from '../src/lib/institutionAccess';

test('API: aprobación, aislamiento, invitación, conflicto y restauración',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'sportpro-access-test-'));
 const dataDir=process.env.SPORTPRO_ACCESS_DATA_DIR; const db=process.env.SUPABASE_DATABASE_URL, pg=process.env.POSTGRES_URL, vercel=process.env.VERCEL;
 delete process.env.SUPABASE_DATABASE_URL;delete process.env.POSTGRES_URL;delete process.env.VERCEL;
 process.env.SPORTPRO_ACCESS_DATA_DIR=dir;
 let server:ReturnType<ReturnType<typeof express>['listen']>|undefined;
 try {
   const {institutionAccessRouter}=await import('../src/server/institutionAccess');
   const {physicalRecordsRouter}=await import('../src/server/institutionRecords');
   const app=express();app.use(express.json());
   const resolveActor=async (req:import('express').Request)=>{
     const email=String(req.headers['x-test-email']||'');
     if(!email)return null;
     return {uid:email,email,role:email==='admin@example.org'?'Administrador':'Profesor',institutionId:'club',isSuperadmin:false};
   };
   app.use('/access',institutionAccessRouter(resolveActor,id=>['club','bank'].includes(id),()=>[],()=> 'Club de fútbol',()=>[{id:'club',name:'Club'},{id:'bank',name:'Banco'}]));
   app.use('/records',physicalRecordsRouter(resolveActor,id=>['club','bank'].includes(id)));
   server=app.listen(0); await new Promise<void>(r=>server!.once('listening',r));
   const address=server.address();assert.ok(address&&typeof address!=='string');
   const call=async(route:string,email:string,method='GET',body?:unknown)=>{
     const res=await fetch('http://127.0.0.1:'+address.port+'/'+(route.startsWith('records/')?route:'access/'+route),{method,headers:{'x-test-email':email,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
     return {status:res.status,data:await res.json() as any};
   };
   assert.equal((await call('club','')).status,401);
   assert.equal((await call('bank','admin@example.org')).status,403);
   const policy=proposePolicy('futbol',[],'admin@example.org');
   policy.roles.find(r=>r.id==='dt')!.grants.push(...(['view','create','edit'] as const).map(action=>({feature:'evaluaciones:perfiles',action,effect:'allow' as const})));
   policy.members.push({email:'coach@example.org',roles:['dt'],status:'pending',scope:{person:['p1']},exceptions:[]});
   const payload={policy,expectedRevision:0,reason:'Revisión inicial',approved:true};
   assert.equal((await call('club','admin@example.org','PUT',{...payload,approved:false})).status,400);
   assert.equal((await call('club','admin@example.org','PUT',payload)).status,200);
   assert.equal((await call('club','admin@example.org','PUT',payload)).status,409);
   assert.equal((await call('club','coach@example.org')).status,403);
   assert.equal((await call('memberships','coach@example.org')).data.memberships[0].status,'pending');
   assert.equal((await call('club/accept','coach@example.org','POST',{})).status,200);
   const me=await call('club/me','coach@example.org');
   assert.equal(me.data.active,true);assert.equal(me.data.canManage,false);
   const resource='records/club/evaluaciones%3Aperfiles';
   assert.equal((await call(resource+'/p1','coach@example.org','PUT',{data:{id:'p1',name:'Perfil'},expectedRevision:0})).status,200);
   assert.equal((await call(resource+'/p2','coach@example.org','PUT',{data:{id:'p2'},expectedRevision:0})).status,403);
   assert.equal((await call(resource,'coach@example.org')).data.records.length,1);
   assert.equal((await call(resource+'/p1/authorize','coach@example.org','POST',{})).status,403);
   assert.equal((await call(resource+'/p1','coach@example.org','PUT',{data:{id:'p1',name:'Cambio'},expectedRevision:1})).status,200);
   assert.equal((await call(resource+'/p1/history','coach@example.org')).data.records.length,2);
   assert.equal((await call('bank/me','coach@example.org')).data.active,false);
   const history=await call('club','admin@example.org');
   assert.equal(history.data.history.length,2);
   const old=await call('club/versions/1','admin@example.org');
   assert.equal((await call('club','admin@example.org','PUT',{policy:old.data.policy,expectedRevision:2,reason:'Restauración',approved:true})).status,200);
   assert.equal((await call('club/me','coach@example.org')).data.modules.length,0);
 } finally {
   if(server) await new Promise<void>((resolve,reject)=>server!.close(e=>e?reject(e):resolve()));
   if(dataDir===undefined)delete process.env.SPORTPRO_ACCESS_DATA_DIR;else process.env.SPORTPRO_ACCESS_DATA_DIR=dataDir;
   if(db===undefined)delete process.env.SUPABASE_DATABASE_URL;else process.env.SUPABASE_DATABASE_URL=db;
   if(pg===undefined)delete process.env.POSTGRES_URL;else process.env.POSTGRES_URL=pg;
   if(vercel===undefined)delete process.env.VERCEL;else process.env.VERCEL=vercel;
   await rm(dir,{recursive:true,force:true});
 }
});
