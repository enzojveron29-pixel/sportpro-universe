import { SYSTEM_MODULES } from '../data/catalog.ts';

export const accessActions = ['view','create','edit','delete','approve','reject','download','export','share','assign','configure','administer'] as const;
export type AccessAction = typeof accessActions[number];
export const actionLabels:Record<AccessAction,string> = {view:'Ver',create:'Crear',edit:'Editar',delete:'Eliminar',approve:'Aprobar',reject:'Rechazar',download:'Descargar',export:'Exportar',share:'Compartir',assign:'Asignar',configure:'Configurar',administer:'Administrar'};
export type Scope = Partial<Record<'department'|'discipline'|'team'|'category'|'area'|'person'|'resource',string[]>>;
export const scopeKeys = ['department','discipline','team','category','area','person','resource'] as const;
export type Grant = {feature:string; action:AccessAction; effect:'allow'|'deny'};
export type AccessRole = {id:string; name:string; grants:Grant[]};
export type Assignment = {email:string; roles:string[]; status:'pending'|'active'|'suspended'|'inactive'; scope:Scope; exceptions:Grant[]};
export type SavedAccessTemplate = {id:string;name:string;template:string;activities:string[];departments:string[];modules:AccessPolicy['modules'];roles:AccessRole[]};
export type AccessPolicy = {version:1; template:string; activities:string[]; description?:string; departments:string[]; modules:Record<string,'essential'|'recommended'|'optional'|'none'>; roles:AccessRole[]; members:Assignment[]; savedTemplates?:SavedAccessTemplate[]};
export type AccessFeature = {id:string; module:string; title:string};

// Feature names describe operations in the existing modules. Whole-store access is
// separate from individual features so a narrow grant cannot authorize a bulk write.
const features:Record<string,Record<string,string>> = {
 personas:{plantel:'Plantel y fichas',miembros:'Socios y miembros'}, categorias:{disciplinas:'Disciplinas',categorias:'Categorías y grupos'},
 entrenamientos:{sesiones:'Sesiones',resultados:'Resultados'}, planificaciones:{plan:'Planificación',cargas:'Cargas'},
 tactica:{formaciones:'Formaciones',estrategias:'Estrategias'}, partidos:{partidos:'Partidos',resultados:'Resultados'},
 competencias:{torneos:'Competencias',estadisticas:'Estadísticas'}, convocatorias_citaciones:{convocatorias:'Convocatorias'},
 evaluaciones:{perfiles:'Perfiles físicos',pruebas:'Evaluaciones físicas',protocolos:'Protocolos',informes:'Informes físicos'}, asistencia:{registros:'Asistencia'},
 gimnasio:{socios:'Socios',rutinas:'Rutinas',cuotas:'Cuotas'}, progreso_360:{seguimiento:'Seguimiento'},
 finanzas:{movimientos:'Movimientos',cuentas:'Cuentas',presupuestos:'Presupuestos',informes:'Informes financieros'},
 recursos_humanos:{legajos:'Legajos',personal:'Personal'}, ficha_medica:{fichas:'Fichas clínicas'},
 nutricion:{planes:'Planes nutricionales'}, videolab:{analisis:'Análisis de video'},
 administracion_institucional:{gobierno:'Gobierno',usuarios:'Usuarios',permisos:'Roles y permisos'},
 institution:{access:'Gestión de institución y permisos'},
};
export const accessFeatures:AccessFeature[] = [
 ...SYSTEM_MODULES.filter(m=>m.areaId!=='area_superadmin').flatMap(m=>[
   {id:`${m.id}:access`,module:m.id,title:`Acceso al almacén de ${m.title}`},
   ...Object.entries(features[m.id]||{}).map(([id,title])=>({id:`${m.id}:${id}`,module:m.id,title})),
 ]), {id:'institution:access',module:'institution',title:'Gestión de institución y permisos'},
];
export const featureIds = new Set(accessFeatures.map(f=>f.id));
const featureModules = new Map(accessFeatures.map(f=>[f.id,f.module]));
export const accessModules = [...new Set(accessFeatures.map(f=>f.module).filter(m=>m!=='institution'))];
const templates:Record<string,{label:string; essential:string[]; recommended:string[]; departments:string[]}> = {
 multideporte:{label:'Club multideportivo',essential:['categorias','personas','entrenamientos','evaluaciones','progreso_360','competencias','calendario','asistencia','administracion_institucional'],recommended:['tactica','partidos','finanzas','nutricion'],departments:['Deportes','Preparación física','Administración']},
 futbol:{label:'Club o escuela de fútbol',essential:['personas','categorias','entrenamientos','planificaciones','tactica','partidos','competencias','convocatorias_citaciones','videolab','evaluaciones','asistencia'],recommended:['progreso_360','calendario','finanzas'],departments:['Fútbol','Cuerpo técnico','Preparación física']},
 dt:{label:'Dirección técnica de fútbol',essential:['personas','entrenamientos','planificaciones','tactica','partidos','convocatorias_citaciones','videolab','evaluaciones'],recommended:['progreso_360','competencias'],departments:['Cuerpo técnico','Análisis']},
 gimnasio:{label:'Gimnasio y fitness',essential:['personas','gimnasio','entrenamientos','evaluaciones','progreso_360','asistencia','finanzas'],recommended:['nutricion','calendario'],departments:['Sala','Recepción','Preparación física']},
 finanzas:{label:'Institución financiera',essential:['finanzas','administracion_institucional','documentos'],recommended:['recursos_humanos'],departments:['Finanzas','Contabilidad','Operaciones']},
 educacion:{label:'Educación y formación',essential:['personas','asistencia','calendario','contenidos'],recommended:['recursos_humanos','finanzas'],departments:['Enseñanza','Administración']},
 empresa:{label:'Empresa u organización',essential:['administracion_institucional','finanzas','recursos_humanos'],recommended:['documentos','calendario'],departments:['Administración','Operaciones']},
 salud:{label:'Salud y bienestar',essential:['personas','calendario','ficha_medica','evaluaciones'],recommended:['nutricion','recuperacion_wellness'],departments:['Atención','Administración']},
};
export const accessTemplates = Object.entries(templates).map(([id,t])=>({id,label:t.label}));
const activityWords:Record<string,RegExp>={
 multideporte:/multideport|multisport|basquet|voley|natacion|polideport/g,
 futbol:/futbol|soccer|futsal/g,dt:/director tecnic|cuerpo tecnic|direccion tecnica/g,
 gimnasio:/gimnasio|fitness|musculacion|entrenamiento personal|funcional/g,
 finanzas:/financier|contab|bancari|tesorer|inversion/g,
 educacion:/educa|enseñanza|escuela|capacitacion|docencia/g,
 empresa:/empresa|comercial|corporativ|organizacion publica/g,
 salud:/salud|clinica|rehabilit|consultorio|kinesiolog|bienestar/g,
};
export function analyzeActivities(description:string):string[] {
 const text=description.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 return Object.entries(activityWords).map(([id,re])=>({id,score:[...text.matchAll(re)].length}))
   .filter(x=>x.score>0).sort((a,b)=>b.score-a.score).map(x=>x.id);
}
export function proposePolicy(template:string, activities:string[]=[], managerEmail=''):AccessPolicy {
 const chosen = [template,...activities].filter((v,i,a)=>v in templates && a.indexOf(v)===i);
 const selected=chosen.length?chosen:['multideporte'];
 const modules:AccessPolicy['modules']={};
 for(const key of selected) for(const level of ['recommended','essential'] as const) for(const m of templates[key][level]) if(accessModules.includes(m) && (level==='essential'||!modules[m])) modules[m]=level;
 const departments=[...new Set(selected.flatMap(k=>templates[k].departments))];
 const manager:AccessRole={id:'gestor',name:'Gestor institucional',grants:[{feature:'institution:access',action:'administer',effect:'allow'}]};
 const roleSpecs:[string,string,string[]][]=[
 ['dt','Director técnico',['personas','entrenamientos','planificaciones','tactica','partidos','convocatorias_citaciones','videolab']],
 ['entrenador','Entrenador',['personas','categorias','entrenamientos','asistencia']],['analista','Analista de rendimiento',['videolab','progreso_360','partidos']],
 ['coordinador','Coordinación deportiva',['categorias','competencias','calendario']],['fisico','Preparación física',['entrenamientos','evaluaciones','progreso_360','asistencia']],
 ['gimnasio','Entrenador personal',['gimnasio','entrenamientos','evaluaciones']],['recepcion','Recepción',['gimnasio','asistencia','calendario']],
 ['financiero','Director financiero',['finanzas']],['contador','Contador',['finanzas']],['auditor','Auditor',['finanzas','documentos']],
 ['docente','Docente',['contenidos','asistencia','calendario']],['clinico','Profesional de salud',['ficha_medica','evaluaciones','nutricion']],
 ['administrativo','Administración',['recursos_humanos','documentos','calendario']]];
 const sensitive=new Set(['ficha_medica','nutricion','evaluaciones','finanzas','recursos_humanos']);
 const roles=[manager,...roleSpecs.filter(([, ,ms])=>ms.some(m=>modules[m])).map(([id,name,ms])=>({id,name,grants:ms.filter(m=>modules[m]&&!sensitive.has(m)).map(m=>({feature:`${m}:access`,action:'view' as const,effect:'allow' as const}))}))];
 return {version:1,template:selected[0],activities:selected.slice(1),departments,modules,roles,members:managerEmail?[{email:managerEmail.toLowerCase(),roles:['gestor'],status:'active',scope:{},exceptions:[]}]:[]};
}
export function decideAccess(policy:AccessPolicy, email:string, feature:string, action:AccessAction, resource?:Scope):boolean {
 if(!featureIds.has(feature) || !accessActions.includes(action)) return false;
 const module=featureModules.get(feature);
 if(module!=='institution' && (!module || !policy.modules[module] || policy.modules[module]==='none')) return false;
 const member=policy.members.find(m=>m.email.toLowerCase()===email.toLowerCase());
 if(!member || member.status!=='active') return false;
 for(const key of scopeKeys) {
   const allowed=member.scope[key];
   if(allowed?.length && (!resource?.[key]?.length || !resource[key]!.every(v=>allowed.includes(v)))) return false;
 }
 const matching=[...member.exceptions,...policy.roles.filter(r=>member.roles.includes(r.id)).flatMap(r=>r.grants)].filter(g=>g.feature===feature&&g.action===action);
 return !matching.some(g=>g.effect==='deny') && matching.some(g=>g.effect==='allow');
}
export function visibleModule(policy:AccessPolicy,email:string,module:string):boolean {
 const member=policy.members.find(m=>m.email.toLowerCase()===email.toLowerCase() && m.status==='active');
 if(!member || !policy.modules[module] || policy.modules[module]==='none') return false;
 // Visibility is only a navigation hint; resource checks still require a scope.
 const unrestricted={...policy,members:[{...member,scope:{}}]};
 if(module==='evaluaciones') return accessFeatures.some(f=>f.module===module&&decideAccess(unrestricted,email,f.id,'view'));
 return decideAccess(unrestricted,email,module+':access','view');
}
export function policyWarnings(p:AccessPolicy):string[] {
 const out:string[]=[];
 if(p.members.some(m=>!m.roles.length)) out.push('Hay usuarios sin rol.');
 if(p.roles.some(r=>!r.grants.length)) out.push('Hay roles sin permisos.');
 if(new Set(p.roles.map(r=>r.name.toLowerCase())).size!==p.roles.length) out.push('Hay nombres de roles duplicados.');
 if(p.members.some(m=>m.roles.some(id=>!p.roles.some(r=>r.id===id)))) out.push('Hay asignaciones a roles inexistentes.');
 if(p.members.some(m=>m.roles.length>1)) out.push('Los roles se combinan; las denegaciones prevalecen.');
 if(p.roles.some(r=>r.grants.some(g=>/^(ficha_medica|nutricion|evaluaciones|finanzas):/.test(g.feature)))) out.push('Revisá los permisos de salud y finanzas antes de aprobar.');
 return out;
}
