import { createHash, randomUUID } from 'node:crypto';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { database, supabaseStoreEnabled } from './supabaseStore.ts';

type Event={id:string;actor:string;feature:string;action:string;resourceHash:string;createdAt:string};
const dir=path.resolve(process.env.SPORTPRO_ACCESS_DATA_DIR||'.registration_data','access-events');
const safe=(id:string)=>{if(!/^[a-zA-Z0-9_-]{1,128}$/.test(id))throw new Error('Institución inválida.');return id;};
export async function recordAccessEvent(inst:string,actor:string,feature:string,action:string,resource:string) {
 const event:Event={id:randomUUID(),actor,feature,action,resourceHash:createHash('sha256').update(resource).digest('hex'),createdAt:new Date().toISOString()};
 if(supabaseStoreEnabled) await database()`insert into sportpro_app.institution_access_events
   (institution_id,event_id,actor,feature,action,resource_hash,created_at) values
   (${safe(inst)},${event.id},${actor},${feature},${action},${event.resourceHash},${event.createdAt})`;
 else {
   if(process.env.VERCEL)throw new Error('Supabase no está configurado.');
   await mkdir(dir,{recursive:true});await appendFile(path.join(dir,safe(inst)+'.jsonl'),JSON.stringify(event)+'\n');
 }
}
export async function accessEvents(inst:string):Promise<Event[]> {
 safe(inst);
 if(supabaseStoreEnabled) return (await database()`select event_id as id,actor,feature,action,resource_hash as "resourceHash",created_at as "createdAt"
   from sportpro_app.institution_access_events where institution_id=${inst} order by created_at desc limit 500`).map(r=>({...r,createdAt:new Date(r.createdAt).toISOString()})) as Event[];
 try{return (await readFile(path.join(dir,inst+'.jsonl'),'utf8')).trim().split('\n').filter(Boolean).slice(-500).reverse().map(s=>JSON.parse(s) as Event);}
 catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return [];throw e;}
}
