import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ageAt, bodyIndicators, summarize, interpret, type PhysicalEvaluation } from './physicalProStore';
export function exportPhysicalReport(e:PhysicalEvaluation, institution:string) {
 const pdf=new jsPDF(); const summary=summarize(e), b=bodyIndicators(e.body);
 pdf.setFillColor(15,23,42); pdf.rect(0,0,210,33,'F');
 pdf.setTextColor(255); pdf.setFontSize(17); pdf.text('Evaluación Física PRO',14,15);
 pdf.setFontSize(10); pdf.text(institution.slice(0,75)+' | '+e.date,14,24);
 pdf.setTextColor(25); pdf.setFontSize(12); pdf.text(e.profile.name,14,43);
 pdf.setFontSize(10); pdf.text('Resultado general: '+summary.status,14,51);
 pdf.text('Edad: '+(ageAt(e.profile.birth,e.date)??'No indicada')+' | Sexo: '+e.profile.sex,14,57);
 const fmt=(n:number|null)=>n===null?'No disponible':n.toFixed(2);
 autoTable(pdf,{startY:63,head:[['Medidas','Valor']],body:[
 ['Peso',e.body.weight?e.body.weight+' kg':'No registrado'],['Altura',e.body.height?e.body.height+' cm':'No registrada'],
 ['IMC calculado',fmt(b.bmi)+' kg/m²'],['Cintura/cadera',fmt(b.waistHip)],['Masa grasa estimada',fmt(b.fatMass)+' kg'],
 ['Grasa / método',e.body.fat+' % · '+e.body.fatMethod],['Masa muscular / método',e.body.muscle+' kg · '+e.body.muscleMethod],
 ['Cintura / cadera / abdomen', [e.body.waist,e.body.hip,e.body.abdomen].join(' / ')+' cm'],
 ['Brazo / muslo',[e.body.arm,e.body.thigh].join(' / ')+' cm']
 ],styles:{fontSize:9},headStyles:{fillColor:[15,118,110]}});
 const end=()=>((pdf as unknown as {lastAutoTable?:{finalY:number}}).lastAutoTable?.finalY||60);
 autoTable(pdf,{startY:end()+8,head:[['Prueba y protocolo','Resultado','Interpretación']],body:e.results.filter(r=>r.started || r.alarm).map(r=>[
 r.guide.name+' v'+r.guide.version,r.value?r.value+' '+r.guide.unit:'Sin resultado',interpret(r,e.profile,e.date)
 ]),styles:{fontSize:9},headStyles:{fillColor:[15,118,110]}});
 let y=end()+10;
 if(y>220){pdf.addPage();y=18;}
 pdf.setFontSize(10);pdf.text('Pruebas registradas por capacidad',14,y);y+=6;
 const counts=new Map<string,number>();
 for(const r of e.results.filter(r=>r.started && !!r.value)) counts.set(r.guide.component,(counts.get(r.guide.component)||0)+1);
 const max=Math.max(1,...counts.values());
 for(const [name,count] of counts) {
   pdf.setTextColor(25);pdf.text(name,14,y+3);
   pdf.setFillColor(15,118,110);pdf.rect(65,y-1,90*count/max,4,'F');
   pdf.text(String(count),160,y+3);y+=7;
 }
 y+=5;
 const paragraphs=[
 'Fortalezas: '+(summary.outcomes.filter(x=>x.outcome==='Favorable').map(x=>x.component).join(', ')||'Sin referencias favorables confirmadas.'),
 'Aspectos a revisar: '+(summary.outcomes.filter(x=>x.outcome==='A mejorar'||x.outcome==='Requiere atención').map(x=>x.component).join(', ')||'Sin observaciones clasificadas.'),
 'Recomendaciones: '+recommendations(e).join(' '), 'Observaciones: '+(e.notes||'Sin observaciones.'),
 'Informe de condición física. No constituye diagnóstico ni certificado de aptitud médica.'
 ];
 for (const p of paragraphs) {
   const lines=pdf.splitTextToSize(p,180) as string[];
   if (y+lines.length*5>280) {pdf.addPage();y=18;}
   pdf.setFontSize(10);pdf.text(lines,14,y);y+=lines.length*5+5;
 }
 for (const r of e.results.filter(r=>r.started || r.alarm)) {
   if (y>245) {pdf.addPage();y=18;}
   const ref=r.guide.references.map(x=>x.source+' ('+x.version+')').join('; ')||'Sin referencia configurada';
   const lines=pdf.splitTextToSize(r.guide.name+' · '+r.notes+' · '+ref,180) as string[];
   pdf.text(lines,14,y);y+=lines.length*5+4;
 }
 pdf.save('evaluacion_fisica_'+e.date+'.pdf');
}
export function recommendations(e:PhysicalEvaluation) {
 const s=summarize(e);
 if (s.status==='Requiere atención') return ['Detener las pruebas y solicitar valoración profesional antes de retomarlas.'];
 return e.results.flatMap(r=>{
   const o=interpret(r,e.profile,e.date);
   if (o==='A mejorar') return ['Revisar '+r.guide.component.toLowerCase()+' con el profesional; acordar trabajo progresivo y repetir '+r.guide.name+' con el mismo protocolo tras un período definido por el equipo.'];
   if (o==='Sin referencia') return ['Interpretar '+r.guide.name+' de forma descriptiva hasta contar con una referencia aplicable.'];
   return [];
 });
}

