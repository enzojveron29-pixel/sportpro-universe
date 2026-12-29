import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageAt, bodyIndicators, emptyBody, emptyProfile, baseGuides, summarize, interpret, comparable, type PhysicalEvaluation, type TestResult } from '../src/lib/physicalProStore';

const profile={...emptyProfile(),name:'Perfil de prueba',birth:'1990-01-10'};
const result=(i:number):TestResult=>({guide:{...baseGuides[i],references:[]},value:'10',notes:'Protocolo A',read:true,started:true,alarm:false});
const evaluation=():PhysicalEvaluation=>({id:'test',profileId:profile.id,profile,date:'2026-01-10',body:{...emptyBody(),weight:'80',height:'200'},
 results:[result(2),result(5),result(7),result(11),result(14)],notes:'',updated:'',evaluator:''});
test('indicadores y edad se recalculan al editar',()=>{
 assert.equal(ageAt(profile.birth,'2026-01-10'),36);
 const b={...emptyBody(),weight:'80',height:'200',waist:'80',hip:'100',fat:'20'};
 assert.equal(bodyIndicators(b).bmi,20); assert.equal(bodyIndicators(b).waistHip,0.8);
 assert.equal(bodyIndicators({...b,weight:'100'}).bmi,25);
 assert.equal(bodyIndicators(b).fatMass,16);
});
test('sin referencias no se inventa una clasificación',()=>{
 assert.equal(summarize(evaluation()).status,'Sin referencia suficiente');
});
test('faltantes y síntomas impiden la conclusión',()=>{
 const e=evaluation(); e.results[0].value='';
 assert.equal(summarize(e).status,'Evaluación incompleta');
 e.results[0].alarm=true; assert.equal(summarize(e).status,'Requiere atención');
});
test('referencia explícita y recálculo por valor',()=>{
 const r=result(2);
 r.guide.references=[{source:'Referencia sintética para prueba unitaria',version:'test',minAge:18,maxAge:60,sex:'Todos',min:8,max:15,favorableMin:12,favorableMax:null}];
 assert.equal(interpret(r,profile,'2026-01-10'),'Adecuado');
 assert.equal(interpret({...r,value:'13'},profile,'2026-01-10'),'Favorable');
 assert.equal(interpret({...r,value:'5'},profile,'2026-01-10'),'A mejorar');
 assert.equal(interpret(r,profile,'2060-01-10'),'Sin referencia');
});
test('comparaciones requieren protocolo y condiciones iguales',()=>{
 const r=result(2); assert.equal(comparable(r,{...r,value:'12'}),true);
 assert.equal(comparable(r,{...r,notes:'Otro recorrido'}),false);
 assert.equal(comparable(r,{...r,guide:{...r.guide,version:'2'}}),false);
});
test('valores inválidos o sospechosos requieren revisión',()=>{
 const e=evaluation(); e.body.fat='120'; assert.equal(summarize(e).bodyOk,false);
 const r=result(0); r.value='999'; assert.equal(interpret(r,profile,e.date),'Incompleto');
 assert.notEqual(interpret({...r,verified:true},profile,e.date),'Incompleto');
});

