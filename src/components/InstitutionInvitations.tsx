import React, { useEffect, useState } from 'react';
import { useSportPro } from '../context/SportProContext';
import { accessRequest } from '../lib/institutionAccessClient';
type Membership={institutionId:string;status:string;roles:string[]};
export function InstitutionInvitations() {
 const {user,institutions}=useSportPro();
 const [pending,setPending]=useState<Membership[]>([]);
 const [error,setError]=useState('');
 useEffect(()=>{
   if(!user?.uid){setPending([]);return;}
   let cancelled=false;
   accessRequest<{memberships:Membership[]}>('memberships').then(r=>{if(!cancelled)setPending(r.memberships.filter(m=>m.status==='pending'));}).catch(()=>{});
   return ()=>{cancelled=true;};
 },[user?.uid]);
 const accept=async(id:string)=>{
   try {await accessRequest(id+'/accept','POST',{});setPending(p=>p.filter(m=>m.institutionId!==id));setError('');window.dispatchEvent(new Event('sportpro-access-updated'));}
   catch(e){setError((e as Error).message);}
 };
 if(!pending.length&&!error)return null;
 return <aside className="sp-card p-3 m-3 space-y-2"><strong>Invitaciones a instituciones</strong>
   {pending.map(m=><div key={m.institutionId} className="flex flex-wrap items-center gap-3 text-sm"><span>{institutions.find(i=>i.id===m.institutionId)?.name||m.institutionId} · {m.roles.join(', ')}</span>
   <button className="rounded-lg bg-teal-700 px-3 py-2 text-white" onClick={()=>void accept(m.institutionId)}>Aceptar invitación</button></div>)}
   {error&&<p className="text-red-500">{error}</p>}
 </aside>;
}
