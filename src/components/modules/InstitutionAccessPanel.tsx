import React, { useEffect, useMemo, useState } from 'react';
import { accessActions, accessFeatures, accessModules, accessTemplates, actionLabels, analyzeActivities, policyWarnings, proposePolicy, scopeKeys, visibleModule, type AccessPolicy, type AccessRole, type Assignment, type Grant } from '../../lib/institutionAccess';
import { accessRequest, authenticatedRequest, type AccessSummary, type AccessVersion } from '../../lib/institutionAccessClient';
import { useSportPro } from '../../context/SportProContext';

const box='sp-card p-4 space-y-3';
const field='rounded-lg border border-slate-400/40 bg-transparent px-3 py-2 text-sm';
const button='rounded-lg border border-slate-400/40 px-3 py-2 text-sm font-semibold disabled:opacity-40';
const primary='rounded-lg bg-teal-700 text-white px-4 py-2 text-sm font-semibold disabled:opacity-40';
const scopeLabels:Record<typeof scopeKeys[number],string>={department:'Departamento',discipline:'Disciplina',team:'Equipo',category:'Categoría',area:'Área',person:'Persona',resource:'Recurso'};
const uid=()=>crypto.randomUUID().replaceAll('-','');
function GrantEditor({grants,onChange}:{grants:Grant[];onChange:(g:Grant[])=>void}) {
 const [module,setModule]=useState('institution');
 const features=accessFeatures.filter(f=>f.module===module);
 const modules=[...new Map(accessFeatures.map(f=>[f.module,f.module==='institution'?'Institución':f.module])).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
 const change=(feature:string,action:Grant['action'],effect:string)=>{
   const next=grants.filter(g=>g.feature!==feature||g.action!==action);
   if(effect==='allow'||effect==='deny') next.push({feature,action,effect});
   onChange(next);
 };
 return <div className="space-y-2">
   <select className={field} value={module} onChange={e=>setModule(e.target.value)}>{modules.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>
   <div className="overflow-x-auto"><table className="text-xs w-full"><thead><tr><th className="text-left p-2">Función</th>{accessActions.map(a=><th key={a} className="p-1">{actionLabels[a]}</th>)}</tr></thead>
   <tbody>{features.map(f=><tr key={f.id} className="border-t border-slate-400/25"><td className="p-2">{f.title}</td>{accessActions.map(a=><td key={a} className="p-1"><select aria-label={f.title+' '+actionLabels[a]} className={field+' px-1 py-1'} value={grants.find(g=>g.feature===f.id&&g.action===a)?.effect||''} onChange={e=>change(f.id,a,e.target.value)}>
     <option value="">—</option><option value="allow">Sí</option><option value="deny">No</option>
   </select></td>)}</tr>)}</tbody></table></div>
 </div>;
}
export function InstitutionAccessPanel() {
 const {activeInstitution,institutions,effectiveRole,switchInstitution}=useSportPro(); const id=activeInstitution.id;
 const [directory,setDirectory]=useState<{id:string;name:string;revision:number;template:string|null;roles:number;members:number}[]>([]);
 const [directoryLoaded,setDirectoryLoaded]=useState(false);
 const [importId,setImportId]=useState('');
 const [summary,setSummary]=useState<AccessSummary|null>(null);
 const [draft,setDraft]=useState<AccessPolicy|null>(null);
 const [original,setOriginal]=useState<AccessPolicy|null>(null);
 const [history,setHistory]=useState<Omit<AccessVersion,'policy'>[]>([]);
 const [revision,setRevision]=useState(0);
 const [error,setError]=useState(''); const [notice,setNotice]=useState('');
 const [section,setSection]=useState<'config'|'roles'|'users'|'templates'|'history'>('config');
 const [roleId,setRoleId]=useState(''); const [email,setEmail]=useState('');
 const [newRole,setNewRole]=useState(''); const [memberId,setMemberId]=useState('');
 const [previewEmail,setPreviewEmail]=useState('');
 const [reason,setReason]=useState(''); const [approved,setApproved]=useState(false);
 const [templateName,setTemplateName]=useState('');
 const [events,setEvents]=useState<{id:string;actor:string;feature:string;action:string;createdAt:string}[]>([]);
 const [busy,setBusy]=useState(false);
 const load=async()=>{
   if(!id)return;
   setError('');
   try {
     const s=await accessRequest<AccessSummary>(id+'/me');setSummary(s);
     if(!s.canManage){setDraft(null);return;}
     const r=await accessRequest<{current:AccessVersion|null;history:Omit<AccessVersion,'policy'>[]}>(id);
     const p=r.current?.policy||(await accessRequest<{policy:AccessPolicy}>(id+'/proposal')).policy;
     setDraft(p);setOriginal(p);setRevision(r.current?.revision||0);setHistory(r.history);
     setRoleId(p.roles[0]?.id||'');setMemberId(p.members[0]?.email||'');setApproved(false);setReason('');
   } catch(e){setError((e as Error).message);}
 };
 useEffect(()=>{setSummary(null);setDraft(null);setNotice('');void load();},[id]);
 useEffect(()=>{
   if(effectiveRole==='Superadmin') accessRequest<{institutions:typeof directory}>('directory').then(r=>{setDirectory(r.institutions);setDirectoryLoaded(true);}).catch(()=>{});
 },[effectiveRole,revision]);
 useEffect(()=>{
   if(section==='history'&&summary?.canManage) accessRequest<{events:typeof events}>(id+'/events').then(r=>setEvents(r.events)).catch(e=>setError(e.message));
 },[section,id,summary?.canManage,revision]);
 const warnings=useMemo(()=>draft?policyWarnings(draft):[],[draft]);
 const previewMember=draft?.members.find(m=>m.email===previewEmail);
 const previewModules=draft&&previewMember?accessModules.filter(m=>visibleModule(draft,previewMember.email,m)):[];
 const previousModules=original&&previewMember?accessModules.filter(m=>visibleModule(original,previewMember.email,m)):[];
 const role=draft?.roles.find(r=>r.id===roleId);
 const member=draft?.members.find(m=>m.email===memberId);
 const update=(patch:Partial<AccessPolicy>)=>{setDraft(p=>p?{...p,...patch}:p);setApproved(false);};
 const updateRole=(patch:Partial<AccessRole>)=>draft&&update({roles:draft.roles.map(r=>r.id===roleId?{...r,...patch}:r)});
 const updateMember=(patch:Partial<Assignment>)=>draft&&update({members:draft.members.map(m=>m.email===memberId?{...m,...patch}:m)});
 const save=async()=>{
   if(!draft||!approved||!reason.trim())return;setBusy(true);setError('');
   try {await accessRequest(id,'PUT',{policy:draft,expectedRevision:revision,reason,approved:true});
     await load();setNotice('Política guardada. Se registró una nueva versión.');window.dispatchEvent(new Event('sportpro-access-updated'));
   } catch(e){setError((e as Error).message);} finally{setBusy(false);}
 };
 const restore=async(n:number)=>{try {const v=await accessRequest<AccessVersion>(id+'/versions/'+n);setDraft(v.policy);setApproved(false);setNotice('Versión cargada como propuesta. Revisala antes de guardarla.');setSection('config');}catch(e){setError((e as Error).message);}};
 const registerExisting=async()=>{
   const i=institutions.find(x=>x.id===importId);if(!i)return;
   try {await authenticatedRequest('/api/institutions','POST',{id:i.id,name:i.name,code:i.code,rubro:i.rubro,commercialName:i.commercialName,
     primaryColor:i.primaryColor,secondaryColor:i.secondaryColor,crestInitials:i.crestInitials,plan:i.plan,feeStatus:i.feeStatus,currency:i.currency,
     ownerId:i.ownerId,orgProfileId:i.orgProfileId,sectorCode:i.sectorCode,orgProfileTitle:i.orgProfileTitle,branches:i.branches,
     enabledServices:i.enabledServices,minorGuardianRequired:i.minorGuardianRequired,clinicalPrivacyEnabled:i.clinicalPrivacyEnabled,createOnly:true});
     setImportId('');setNotice('Metadatos registrados. Seleccioná la institución para preparar sus permisos.');
     const r=await accessRequest<{institutions:typeof directory}>('directory');setDirectory(r.institutions);
   }catch(e){setError((e as Error).message);}
 };
 const directoryView=effectiveRole==='Superadmin'&&<details className={box}><summary className="font-semibold cursor-pointer">Directorio de instituciones</summary>
   {!directory.length&&<p>No hay instituciones disponibles en el directorio.</p>}
   {directory.map(i=><button key={i.id} className={button+' block w-full text-left'} onClick={()=>switchInstitution(i.id)}>{i.name} · {i.template||'Sin política'} · v{i.revision} · {i.roles} roles · {i.members} usuarios</button>)}
   {directoryLoaded&&institutions.some(i=>!directory.some(d=>d.id===i.id))&&<div className="space-y-2"><p className="text-sm">Instituciones del directorio anterior sin registro en el servidor</p>
     <select className={field} value={importId} onChange={e=>setImportId(e.target.value)}><option value="">Elegir institución</option>{institutions.filter(i=>!directory.some(d=>d.id===i.id)).map(i=><option key={i.id} value={i.id}>{i.name} · {i.code}</option>)}</select>
     {importId&&<><p className="text-xs">Se copiarán nombre, código y datos institucionales. Los usuarios y datos privados se revisan por separado.</p><button className={button} onClick={()=>void registerExisting()}>Registrar metadatos</button></>}
   </div>}
 </details>;
 if(!id)return <div className="space-y-3">{directoryView}<div className={box}>Seleccioná una institución para gestionar sus accesos.</div></div>;
 return <section className="space-y-4">
   {directoryView}
   <div className={box}><h2 className="text-xl font-bold">Gestión de institución y permisos</h2><p className="text-sm">{activeInstitution.name} · {summary?.active?'Política activa, versión '+revision:'Configuración anterior'}</p>
   {error&&<p className="text-red-500">{error}</p>}{notice&&<p className="text-teal-500">{notice}</p>}
   {summary&&!summary.canManage&&<p>No tenés permiso para administrar esta institución.</p>}</div>
   {summary?.canManage&&draft&&<>
     <nav className="flex flex-wrap gap-2">{([['config','Actividades y módulos'],['roles','Roles y matriz'],['users','Usuarios y alcances'],['templates','Plantillas'],['history','Historial']] as const).map(([k,t])=><button key={k} className={section===k?primary:button} onClick={()=>setSection(k)}>{t}</button>)}</nav>
     {section==='config'&&<div className={box}>
       <h3 className="font-bold">Configuración inteligente</h3>
       <label className="block text-sm">Descripción de la institución<textarea className={field+' block w-full'} maxLength={4000} value={draft.description||''} onChange={e=>update({description:e.target.value})}/></label>
       <button className={button} onClick={()=>{const found=analyzeActivities(draft.description||'');if(!found.length){setNotice('No se detectaron actividades. Elegí una plantilla manualmente.');return;}
         const p=proposePolicy(found[0],found.slice(1));update({template:p.template,activities:p.activities,modules:p.modules,departments:p.departments,roles:[...draft.roles,...p.roles.filter(r=>!draft.roles.some(x=>x.id===r.id))]});
         setNotice('Propuesta recalculada. Revisá los permisos antes de aplicar.');}}>Analizar actividades</button>
       <label className="block text-sm">Actividad principal <select className={field} value={draft.template} onChange={e=>{const p=proposePolicy(e.target.value,draft.activities);update({template:p.template,modules:p.modules,departments:p.departments});}}> {accessTemplates.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}</select></label>
       <p className="text-sm">Actividades secundarias</p><div className="flex flex-wrap gap-3">{accessTemplates.filter(t=>t.id!==draft.template).map(t=><label key={t.id} className="text-sm"><input type="checkbox" checked={draft.activities.includes(t.id)} onChange={e=>{const a=e.target.checked?[...draft.activities,t.id]:draft.activities.filter(x=>x!==t.id);const p=proposePolicy(draft.template,a);update({activities:a,modules:p.modules,departments:p.departments});}}/> {t.label}</label>)}</div>
       <label className="block text-sm">Departamentos (separados por coma)<input className={field+' block w-full'} value={draft.departments.join(',')} onChange={e=>update({departments:e.target.value.split(',').map(s=>s.trimStart())})}/></label>
       <h4 className="font-semibold">Propuesta de módulos</h4>
       <p className="text-xs opacity-70">Los módulos esenciales y recomendados requieren permisos de usuario. Los demás se consideran no aplicables hasta que los habilites.</p>
       <div className="max-h-80 overflow-auto grid sm:grid-cols-2 gap-2">{[...new Set(accessFeatures.map(f=>f.module))].filter(m=>m!=='institution').sort().map(m=><label key={m} className="flex items-center justify-between gap-2 text-xs border-b border-slate-400/20">{m}<select className={field} value={draft.modules[m]||'none'} onChange={e=>update({modules:{...draft.modules,[m]:e.target.value as AccessPolicy['modules'][string]}})}>
       <option value="none">No aplicable</option><option value="optional">Opcional</option><option value="recommended">Recomendado</option><option value="essential">Esencial</option></select></label>)}</div>
     </div>}
     {section==='roles'&&<div className={box}><h3 className="font-bold">Roles y permisos por acción</h3>
       <div className="flex flex-wrap gap-2"><select className={field} value={roleId} onChange={e=>setRoleId(e.target.value)}>{draft.roles.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select>
       <input className={field} placeholder="Nombre del nuevo rol" value={newRole} onChange={e=>setNewRole(e.target.value)}/>
       <button className={button} disabled={!newRole.trim()} onClick={()=>{const r={id:uid(),name:newRole.trim(),grants:[]};update({roles:[...draft.roles,r]});setRoleId(r.id);setNewRole('');}}>Crear rol</button></div>
       {role&&<><input className={field} value={role.name} onChange={e=>updateRole({name:e.target.value})}/>
       <button className={button} onClick={()=>{const r={...role,id:uid(),name:role.name+' copia',grants:[...role.grants]};update({roles:[...draft.roles,r]});setRoleId(r.id);}}>Copiar rol</button>
       <GrantEditor grants={role.grants} onChange={grants=>updateRole({grants})}/></>}
       <p className="text-xs opacity-70">«Acceso al almacén» autoriza el documento completo del módulo. Los permisos de funciones específicas no autorizan ese acceso. Una denegación prevalece sobre una autorización.</p>
     </div>}
     {section==='users'&&<div className={box}><h3 className="font-bold">Usuarios e invitaciones</h3>
       <div className="flex flex-wrap gap-2"><input className={field} type="email" placeholder="Correo del usuario" value={email} onChange={e=>setEmail(e.target.value)}/>
       <button className={button} disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||draft.members.some(m=>m.email===email.trim().toLowerCase())} onClick={()=>{const m:Assignment={email:email.trim().toLowerCase(),roles:[],status:'pending',scope:{},exceptions:[]};update({members:[...draft.members,m]});setMemberId(m.email);setEmail('');}}>Preparar invitación</button></div>
       <p className="text-xs opacity-70">Tras aprobar, la persona puede aceptar la invitación desde su cuenta. El envío de correo depende del servicio de invitaciones existente.</p>
       <select className={field} value={memberId} onChange={e=>setMemberId(e.target.value)}><option value="">Elegir usuario</option>{draft.members.map(m=><option key={m.email}>{m.email}</option>)}</select>
       {member&&<><select className={field} value={member.status} onChange={e=>updateMember({status:e.target.value as Assignment['status']})}>
       <option value="pending">Pendiente</option><option value="active">Activo</option><option value="suspended">Suspendido</option><option value="inactive">Inactivo</option></select>
       {member.status==='pending'&&original?.members.some(m=>m.email===member.email&&m.status==='pending')&&<button className={button} onClick={()=>{const link=window.location.origin+'/?access-invite='+encodeURIComponent(id)+'#login';
         if(!navigator.clipboard){setNotice('Enlace: '+link);return;}
         void navigator.clipboard.writeText(link).then(()=>setNotice('Enlace de invitación copiado.')).catch(()=>setNotice('Enlace: '+link));}}>Copiar enlace de invitación</button>}
       <div className="flex flex-wrap gap-3">{draft.roles.map(r=><label key={r.id} className="text-sm"><input type="checkbox" checked={member.roles.includes(r.id)} onChange={e=>updateMember({roles:e.target.checked?[...member.roles,r.id]:member.roles.filter(x=>x!==r.id)})}/> {r.name}</label>)}</div>
       <h4 className="font-semibold">Alcance</h4><p className="text-xs opacity-70">Usá identificadores separados por coma. Un alcance restringido requiere que la operación indique esos recursos.</p>
       <div className="grid sm:grid-cols-2 gap-2">{scopeKeys.map(k=><label key={k} className="text-sm">{scopeLabels[k]}<input className={field+' block w-full'} defaultValue={member.scope[k]?.join(', ')||''} key={member.email+k} onBlur={e=>updateMember({scope:{...member.scope,[k]:e.target.value.split(',').map(s=>s.trim()).filter(Boolean)}})}/></label>)}</div>
       <h4 className="font-semibold">Excepciones individuales</h4><GrantEditor grants={member.exceptions} onChange={exceptions=>updateMember({exceptions})}/></>}
     </div>}
     {section==='templates'&&<div className={box}><h3 className="font-bold">Plantillas de la institución</h3>
       <p className="text-sm">Guardá la configuración y los roles actuales como plantilla reutilizable. Las plantillas no incluyen usuarios.</p>
       <input className={field} placeholder="Nombre de la categoría o plantilla" value={templateName} onChange={e=>setTemplateName(e.target.value)}/>
       <button className={button} disabled={!templateName.trim()} onClick={()=>{const t={id:uid(),name:templateName.trim(),template:draft.template,activities:[...draft.activities],departments:[...draft.departments],modules:{...draft.modules},roles:structuredClone(draft.roles)};
         update({savedTemplates:[...(draft.savedTemplates||[]),t]});setTemplateName('');}}>Guardar plantilla en borrador</button>
       {(draft.savedTemplates||[]).map(t=><div key={t.id} className="flex flex-wrap gap-2 items-center border-b border-slate-400/25 p-2"><strong className="flex-1">{t.name}</strong>
       <button className={button} onClick={()=>{const roles=new Map(draft.roles.map(r=>[r.id,r]));t.roles.forEach(r=>roles.set(r.id,structuredClone(r)));
         update({template:t.template,activities:[...t.activities],departments:[...t.departments],modules:{...t.modules},roles:[...roles.values()]});setNotice('Plantilla cargada. Revisá los roles y accesos antes de aplicar.');}}>Cargar en borrador</button>
       <button className={button} onClick={()=>update({savedTemplates:(draft.savedTemplates||[]).filter(x=>x.id!==t.id)})}>Quitar</button></div>)}
     </div>}
     {section==='history'&&<div className={box}><h3 className="font-bold">Historial de cambios</h3>{!history.length&&<p>No hay versiones aprobadas.</p>}{history.map(v=><div key={v.revision} className="flex flex-wrap items-center gap-2 border-b border-slate-400/25 py-2"><span className="flex-1 text-sm">v{v.revision} · {v.createdAt} · {v.actor} · {v.reason}</span><button className={button} onClick={()=>void restore(v.revision)}>Preparar restauración</button></div>)}
       <h3 className="font-bold">Accesos a evaluaciones físicas</h3>{!events.length&&<p className="text-sm">Sin eventos registrados.</p>}
       {events.map(e=><div key={e.id} className="text-xs border-b border-slate-400/20 py-1">{e.createdAt} · {e.actor} · {e.feature} · {e.action}</div>)}
     </div>}
     <div className={box}><h3 className="font-bold">Revisión antes de aplicar</h3>
       <p className="text-sm">{Object.keys(draft.modules).length} módulos clasificados · {draft.roles.length} roles · {draft.members.length} usuarios. {original&&JSON.stringify(draft)!==JSON.stringify(original)?'Hay cambios pendientes.':'Sin cambios en el borrador.'}</p>
       {warnings.map(w=><p key={w} className="text-sm text-amber-500">{w}</p>)}
       <label className="block text-sm">Simular navegación de un usuario <select className={field} value={previewEmail} onChange={e=>setPreviewEmail(e.target.value)}><option value="">Elegir usuario</option>{draft.members.map(m=><option key={m.email}>{m.email}</option>)}</select></label>
       {previewMember&&<div className="text-sm space-y-1"><p>Accesos propuestos: {previewModules.join(', ')||'ninguno'}</p>
       {summary?.active&&<><p>Se agregan: {previewModules.filter(m=>!previousModules.includes(m)).join(', ')||'ninguno'}</p><p>Se retiran: {previousModules.filter(m=>!previewModules.includes(m)).join(', ')||'ninguno'}</p></>}
       {Object.values(previewMember.scope).some(v=>v?.length)&&<p className="text-amber-500">Tiene alcance limitado. Los almacenes completos no estarán disponibles.</p>}</div>}
       <p className="text-xs opacity-70">Activar la política cambia la navegación y el acceso a copias en la nube. Los módulos antiguos con acceso directo a Firebase conservan sus reglas existentes; revisá la auditoría técnica antes de migrarlos.</p>
       <input className={field+' w-full'} placeholder="Motivo del cambio" value={reason} onChange={e=>setReason(e.target.value)}/>
       <label className="text-sm"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/> Revisé los permisos y apruebo esta versión</label>
       <button className={primary} disabled={!approved||!reason.trim()||busy} onClick={()=>void save()}>Aplicar versión</button>
     </div>
   </>}
 </section>;
}
