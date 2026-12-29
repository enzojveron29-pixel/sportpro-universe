import { getAuthBearerToken } from './firebase';
import type { AccessPolicy } from './institutionAccess';
export type AccessSummary={active:boolean;revision:number;canManage:boolean;email:string;modules:string[];grants:{feature:string;action:string}[]};
export type AccessVersion={revision:number;policy:AccessPolicy;actor:string;reason:string;createdAt:string};
export async function accessRequest<T>(path:string,method='GET',body?:unknown):Promise<T> {
 return authenticatedRequest<T>('/api/institution-access/'+path,method,body);
}
export async function getAccessSummary(id:string):Promise<AccessSummary> {
 try{return await accessRequest<AccessSummary>(encodeURIComponent(id)+'/me');}
 catch(error) {
   // Institutions from the older Firebase directory may not exist in the
   // server directory. Only retain legacy navigation after checking that no
   // new policy exists; a failed status check must stay closed.
   const res=await fetch('/api/institution-access/status/'+encodeURIComponent(id),{cache:'no-store'});
   if(res.ok && (await res.json()).active===false) return {active:false,revision:0,canManage:false,email:'',modules:[],grants:[]};
   throw error;
 }
}
export async function authenticatedRequest<T>(url:string,method='GET',body?:unknown):Promise<T> {
 const token=await getAuthBearerToken();
 const headers=new Headers();
 if(token) headers.set('Authorization','Bearer '+token);
 if(body!==undefined) headers.set('Content-Type','application/json');
 const res=await fetch(url,{method,credentials:'same-origin',cache:'no-store',headers,body:body===undefined?undefined:JSON.stringify(body)});
 const data=await res.json().catch(()=>({}));
 if(!res.ok) throw new Error(data.error||'No se pudo consultar la gestión de accesos.');
 return data as T;
}
