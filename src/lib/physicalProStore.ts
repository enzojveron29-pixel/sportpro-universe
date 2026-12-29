import { collection, doc, onSnapshot, serverTimestamp, writeBatch } from 'firebase/firestore';
import { auth, db } from './firebase';
import { components, defaultGuides, newId, type TestGuide } from './physicalProGuides';

export interface PhysicalProfile {
 id:string; name:string; birth:string; sex:'No indicado'|'Femenino'|'Masculino'|'Otro';
 goal:string; activity:string; experience:string; limitations:string; notes:string;
}
export interface BodyMeasures {
 weight:string; height:string; fat:string; muscle:string; muscleMethod:string; fatMethod:string;
 waist:string; hip:string; abdomen:string; arm:string; thigh:string;
}
export interface Reference {
 source:string; version:string; minAge:number; maxAge:number; sex:'Todos'|PhysicalProfile['sex'];
 min:number|null; max:number|null; favorableMin:number|null; favorableMax:number|null;
}
export interface ConfigGuide extends TestGuide { references:Reference[] }
export interface TestResult {
 guide:ConfigGuide; value:string; notes:string; read:boolean; started:boolean; alarm:boolean; verified?:boolean;
}
export interface PhysicalEvaluation {
 id:string; profileId:string; profile:PhysicalProfile; date:string; body:BodyMeasures;
 results:TestResult[]; notes:string; updated:string; evaluator:string;
}
export const emptyBody = ():BodyMeasures => ({weight:'',height:'',fat:'',muscle:'',muscleMethod:'',fatMethod:'',waist:'',hip:'',abdomen:'',arm:'',thigh:''});
export const emptyProfile = ():PhysicalProfile => ({id:newId(),name:'',birth:'',sex:'No indicado',goal:'',activity:'',experience:'',limitations:'',notes:''});
export const baseGuides:ConfigGuide[] = defaultGuides.map(g => ({...g,references:[]}));
export function ageAt(birth:string, date:string) {
 if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || birth > date) return null;
 const b = new Date(birth+'T12:00:00'), d = new Date(date+'T12:00:00');
 if (!Number.isFinite(+b) || !Number.isFinite(+d)) return null;
 let age = d.getFullYear()-b.getFullYear();
 if (d.getMonth()<b.getMonth() || (d.getMonth()===b.getMonth() && d.getDate()<b.getDate())) age--;
 return age >= 0 && age <= 120 ? age : null;
}
export function positive(value:string):number|null {
 if (!value.trim()) return null;
 const n = Number(value.replace(',','.'));
 return Number.isFinite(n) && n > 0 ? n : null;
}
export function bodyIndicators(b:BodyMeasures) {
 const w=positive(b.weight), h=positive(b.height), waist=positive(b.waist), hip=positive(b.hip), fat=positive(b.fat);
 return {bmi:w && h ? w/(h/100)**2 : null, waistHip:waist && hip ? waist/hip : null, fatMass:w && fat && fat<=100 ? w*fat/100 : null};
}
export function validResult(r:TestResult) {
 const value=positive(r.value);
 return value!==null && (!suspicious(r) || !!r.verified) && r.read && r.started && !r.alarm && !!r.notes.trim();
}
export function suspicious(r:TestResult) {
 const v=positive(r.value);
 // Data-entry checks only; these are not clinical reference ranges.
 const ceilings:Record<string,number>={lpm:250,kg:1000,cm:300,'°':360,rep:1000,s:86400,m:100000};
 return v!==null && v>(ceilings[r.guide.unit]??100000);
}
export type Outcome = 'Favorable'|'Adecuado'|'A mejorar'|'Sin referencia'|'Incompleto'|'Requiere atención';
export function interpret(r:TestResult, p:PhysicalProfile, date:string):Outcome {
 if (r.alarm) return 'Requiere atención';
 if (!validResult(r)) return 'Incompleto';
 const age=ageAt(p.birth,date), value=positive(r.value)!;
 if (age===null) return 'Sin referencia';
 const matches=r.guide.references.filter(x => x.source.trim() && x.version.trim() && age>=x.minAge && age<=x.maxAge &&
   (x.sex==='Todos' || x.sex===p.sex) && (x.min!==null || x.max!==null));
 // Ambiguous references must be resolved by the administrator.
 if (matches.length!==1) return 'Sin referencia';
 const x=matches[0];
 if ((x.min!==null && value<x.min) || (x.max!==null && value>x.max)) return 'A mejorar';
 if ((x.favorableMin!==null || x.favorableMax!==null) &&
   (x.favorableMin===null || value>=x.favorableMin) && (x.favorableMax===null || value<=x.favorableMax)) return 'Favorable';
 return 'Adecuado';
}
export function summarize(e:PhysicalEvaluation) {
 const outcomes=e.results.map(r=>({id:r.guide.id, component:r.guide.component, outcome:interpret(r,e.profile,e.date)}));
 const missing=components.filter(c=>!e.results.some(r=>r.guide.component===c && validResult(r)));
 const bodyOk=!!positive(e.body.weight) && positive(e.body.weight)!<=700 && !!positive(e.body.height) &&
   positive(e.body.height)!<=300 && (!e.body.fat || (positive(e.body.fat)!==null && positive(e.body.fat)!<=100)) &&
   (!e.body.muscle || (positive(e.body.muscle)!==null && !!e.body.muscleMethod.trim())) &&
   (!e.body.fat || !!e.body.fatMethod.trim()) &&
   (['waist','hip','abdomen','arm','thigh'] as const).every(k=>!e.body[k] || positive(e.body[k])!==null);
 const profileOk=!!e.profile.name.trim() && ageAt(e.profile.birth,e.date)!==null;
 let status:Outcome|'Evaluación incompleta'|'Sin referencia suficiente' = 'Evaluación incompleta';
 if (outcomes.some(x=>x.outcome==='Requiere atención')) status='Requiere atención';
 else if (profileOk && bodyOk && !missing.length && e.results.length && e.results.every(r=>!r.guide.required || validResult(r)) &&
   e.results.every(r=>!r.started || validResult(r))) {
   const completed=outcomes.filter(x=>x.outcome!=='Incompleto');
   if (completed.some(x=>x.outcome==='A mejorar')) status='A mejorar';
   else if (completed.some(x=>x.outcome==='Sin referencia')) status='Sin referencia suficiente';
   else if (completed.every(x=>x.outcome==='Favorable')) status='Favorable';
   else status='Adecuado';
 }
 return {status,outcomes,missing,bodyOk,profileOk};
}
export function comparable(a:TestResult,b:TestResult) {
 return validResult(a) && validResult(b) && a.guide.id===b.guide.id && a.guide.version===b.guide.version &&
   a.guide.unit===b.guide.unit && a.notes.trim()===b.notes.trim();
}
export type PhysicalCollection = 'physical_pro_profiles'|'physical_pro_protocols'|'physical_pro_evaluations';
export function subscribePhysical<T>(inst:string, name:PhysicalCollection, receive:(items:T[])=>void, error:(e:Error)=>void) {
 return onSnapshot(collection(db,'institutions',inst,name), snap=>receive(snap.docs.map(d=>d.data().data as T)), error);
}
export async function savePhysical(inst:string, name:PhysicalCollection, data:{id:string}, revision=false) {
 const uid=auth.currentUser?.uid;
 if (!uid || !auth.currentUser?.emailVerified) throw new Error('Se requiere una sesión verificada.');
 const clean=JSON.parse(JSON.stringify(data));
 const ref=doc(db,'institutions',inst,name,data.id);
 const batch=writeBatch(db);
 const payload=()=>({institutionId:inst,data:clean,updatedBy:uid,updatedAt:serverTimestamp()});
 batch.set(ref,payload());
 if (revision) batch.set(doc(ref,'revisions',newId()),payload());
 await batch.commit();
}
export function subscribeRevisions(inst:string,id:string,receive:(items:PhysicalEvaluation[])=>void,error:(e:Error)=>void) {
 return onSnapshot(collection(db,'institutions',inst,'physical_pro_evaluations',id,'revisions'),
   snap=>receive(snap.docs.map(d=>({data:d.data().data as PhysicalEvaluation,time:d.data().updatedAt?.toMillis?.() || 0}))
     .sort((a,b)=>b.time-a.time).map(x=>x.data)),error);
}

