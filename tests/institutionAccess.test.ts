import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeActivities, decideAccess, proposePolicy, visibleModule, type AccessPolicy } from '../src/lib/institutionAccess';
import { validPolicy, canManageAccess } from '../src/server/institutionAccess';
import { cloudAccessModule } from '../src/server/cloudDocuments';

const manager='admin@example.org';
function fixture(template:string):AccessPolicy {
 const p=proposePolicy(template,[],manager);
 p.roles.push({id:'worker',name:'Profesional',grants:[
   {feature:'entrenamientos:access',action:'view',effect:'allow'},
   {feature:'entrenamientos:sesiones',action:'create',effect:'allow'},
 ]});
 p.members.push({email:'worker@example.org',roles:['worker'],status:'active',scope:{},exceptions:[]});
 return p;
}
test('actividades combinadas y plantillas por sector',()=>{
 assert.deepEqual(analyzeActivities('Club de fútbol y gimnasio').sort(),['futbol','gimnasio'].sort());
 const sport=proposePolicy('multideporte',['gimnasio']);
 assert.equal(sport.modules.evaluaciones,'essential');
 const finance=proposePolicy('finanzas');
 assert.equal(finance.modules.finanzas,'essential');
 assert.equal(finance.modules.tactica,undefined);
 const dt=proposePolicy('dt');
 assert.equal(dt.modules.tactica,'essential');
 assert.equal(dt.modules.finanzas,undefined);
 const gym=proposePolicy('gimnasio');
 for(const m of ['gimnasio','entrenamientos','asistencia','evaluaciones','finanzas']) assert.equal(gym.modules[m],'essential');
 assert.equal(validPolicy(sport),true);
});
test('acciones, denegaciones, estados y alcance se evalúan por recurso',()=>{
 const p=fixture('futbol'), email='worker@example.org';
 assert.equal(decideAccess(p,email,'entrenamientos:sesiones','create'),true);
 assert.equal(decideAccess(p,email,'entrenamientos:sesiones','delete'),false);
 p.members[1].scope={team:['a']};
 assert.equal(decideAccess(p,email,'entrenamientos:sesiones','create',{team:['a']}),true);
 assert.equal(decideAccess(p,email,'entrenamientos:sesiones','create',{team:['b']}),false);
 assert.equal(decideAccess(p,email,'entrenamientos:access','view'),false);
 assert.equal(visibleModule(p,email,'entrenamientos'),true);
 p.members[1].exceptions=[{feature:'entrenamientos:sesiones',action:'create',effect:'deny'}];
 assert.equal(decideAccess(p,email,'entrenamientos:sesiones','create',{team:['a']}),false);
 p.members[1].status='suspended';
 assert.equal(visibleModule(p,email,'entrenamientos'),false);
});
test('una persona puede tener roles distintos en instituciones independientes',()=>{
 const club=fixture('futbol'), bank=fixture('finanzas');
 bank.members[1].roles=[];
 assert.equal(decideAccess(club,'worker@example.org','entrenamientos:access','view'),true);
 assert.equal(decideAccess(bank,'worker@example.org','entrenamientos:access','view'),false);
 assert.equal(canManageAccess({uid:'u',email:'worker@example.org',isSuperadmin:false},'bank',{revision:1,policy:bank,actor:manager,reason:'test',createdAt:''}),false);
 assert.equal(canManageAccess({uid:'u',email:manager,isSuperadmin:false},'bank',{revision:1,policy:bank,actor:manager,reason:'test',createdAt:''}),true);
});
test('salud y finanzas requieren autorización expresa y los almacenes no son permisos de función',()=>{
 const p=proposePolicy('salud',['finanzas'],manager);
 p.members.push({email:'professional@example.org',roles:['clinico'],status:'active',scope:{},exceptions:[]});
 assert.equal(decideAccess(p,'professional@example.org','ficha_medica:fichas','view'),false);
 assert.equal(decideAccess(p,manager,'finanzas:access','view'),false);
 p.members[1].exceptions=[{feature:'ficha_medica:fichas',action:'view',effect:'allow'}];
 assert.equal(decideAccess(p,'professional@example.org','ficha_medica:fichas','view'),true);
 assert.equal(decideAccess(p,'professional@example.org','ficha_medica:access','view'),false);
 assert.equal(cloudAccessModule('sportpro_eval_fisica_pro_v2_inst','inst'),'evaluaciones');
 assert.equal(cloudAccessModule('sportpro_eval_fisica_pro_v2_other','inst'),null);
});
test('rechaza roles inválidos y permisos desconocidos',()=>{
 const p=fixture('gimnasio');
 p.members[1].roles=['missing']; assert.equal(validPolicy(p),false);
 p.members[1].roles=['worker']; p.roles[1].grants[0].feature='unknown:access';
 assert.equal(validPolicy(p),false);
});
