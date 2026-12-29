import ts from 'typescript-ast';
import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SYSTEM_MODULES } from '../src/data/catalog';
import { ATHLONIX_ORG_PROFILES } from '../src/data/athlonixOrgCatalog';
import { ATHLONIX_ROLE_PROFILES } from '../src/data/athlonixRoleCatalog';
import { accessFeatures } from '../src/lib/institutionAccess';

async function files(dir:string):Promise<string[]> {
 const out:string[]=[];
 for(const e of await readdir(dir,{withFileTypes:true})) {
   const p=path.join(dir,e.name);
   if(e.isDirectory()) out.push(...await files(p));
   else if(/\.[cm]?[jt]sx?$/.test(e.name)&&!e.name.includes('.test.')) out.push(p);
 }
 return out;
}
const ids=new Set(SYSTEM_MODULES.map(m=>m.id));
const sourceFiles:Record<string,unknown>={};
const dispatch:Record<string,{file:string;line:number}[]>={};
const input=[...await files('src'),'server.ts'];
for(const file of input) {
 if(/src[\\/]data[\\/]|roleCapabilityMatrix|institutionAccess/.test(file)) continue;
 const source=ts.createSourceFile(file,await readFile(file,'utf8'),ts.ScriptTarget.Latest,true,file.endsWith('x')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 const line=(n:ts.Node)=>source.getLineAndCharacterOfPosition(n.getStart(source)).line+1;
 const functions:{name:string;line:number}[]=[], controls:{label:string;event:string;line:number}[]=[], data:{call:string;paths:string[];line:number}[]=[], routes:{method:string;path:string;line:number}[]=[];
 function visit(n:ts.Node) {
   if(ts.isFunctionDeclaration(n)&&n.name) functions.push({name:n.name.text,line:line(n)});
   if(ts.isVariableDeclaration(n)&&ts.isIdentifier(n.name)&&n.initializer&&(ts.isArrowFunction(n.initializer)||ts.isFunctionExpression(n.initializer))) functions.push({name:n.name.text,line:line(n)});
   if(ts.isJsxAttribute(n)&&['onClick','onSubmit','onChange'].includes(n.name.getText(source))) {
     const parent=n.parent.parent;
     let label='';
     if(ts.isJsxOpeningElement(parent)&&ts.isJsxElement(parent.parent)) label=parent.parent.children.filter(ts.isJsxText).map(x=>x.text.trim()).join(' ').slice(0,100);
     if(!label&&ts.isJsxSelfClosingElement(parent)) {
       const aria=parent.attributes.properties.find(p=>ts.isJsxAttribute(p)&&['aria-label','title','placeholder'].includes(p.name.getText(source)));
       if(aria&&ts.isJsxAttribute(aria)) label=aria.initializer?.getText(source).replace(/^["']|["']$/g,'')||'';
     }
     controls.push({label,event:n.name.getText(source),line:line(n)});
   }
   if(ts.isCallExpression(n)) {
     const call=n.expression.getText(source);
     if(/^(collection|doc|onSnapshot|getDoc|getDocs|setDoc|addDoc|updateDoc|deleteDoc|writeBatch|fetch|savePhysical|subscribePhysical)$/.test(call)) {
       const paths=n.arguments.filter(ts.isStringLiteralLike).map(a=>a.text.slice(0,180));
       data.push({call,paths,line:line(n)});
     }
     if(/^(app|router)\.(get|post|put|patch|delete|use)$/.test(call)&&n.arguments[0]&&ts.isStringLiteralLike(n.arguments[0])) routes.push({method:call.split('.')[1],path:n.arguments[0].text,line:line(n)});
   }
   if(ts.isBinaryExpression(n)&&[ts.SyntaxKind.EqualsEqualsEqualsToken,ts.SyntaxKind.EqualsEqualsToken].includes(n.operatorToken.kind)) {
     const a=n.left,b=n.right;
     const str=ts.isStringLiteralLike(a)?a:ts.isStringLiteralLike(b)?b:null;
     const other=str===a?b:a;
     if(str&&ids.has(str.text)&&/moduleId|effectiveModuleId|activeModuleId/i.test(other.getText(source))) {
       (dispatch[str.text]??=[]).push({file:file.replaceAll('\\','/'),line:line(n)});
     }
   }
   ts.forEachChild(n,visit);
 }
 visit(source);
 if(functions.length||controls.length||data.length||routes.length) sourceFiles[file.replaceAll('\\','/')]={functions,controls,data,routes};
}
const report={
 generatedBy:'npm run access:audit',
 limits:'Inventario estático: referencias directas, controles y rutas por archivo. Los despachos por listas, funciones dinámicas y datos en vivo requieren revisión adicional. Los controles de un archivo no pertenecen necesariamente a cada módulo que lo utiliza.',
 modules:SYSTEM_MODULES.map(m=>({...m,features:accessFeatures.filter(f=>f.module===m.id),dispatch:dispatch[m.id]||[]})),
 organizationProfiles:ATHLONIX_ORG_PROFILES.map(p=>({id:p.id,title:p.title,sector:p.sectorName,description:p.description,disciplines:p.defaultDisciplinesOrServices,recommendedModules:p.recommendedModules})),
 roleProfiles:ATHLONIX_ROLE_PROFILES.map(p=>({id:p.id,title:p.title,baseRole:p.baseRole,scope:p.scopeLevel,clinicalTier:p.clinicalAccessTier,permissions:p.permissions,recommendedModules:p.recommendedModules})),
 sourceFiles
};
await mkdir('docs',{recursive:true});
await writeFile('docs/platform-access-inventory.json',JSON.stringify(report,null,2)+'\n');
console.log('Inventario:',report.modules.length,'módulos,',report.organizationProfiles.length,'perfiles institucionales,',report.roleProfiles.length,'roles,',Object.keys(sourceFiles).length,'archivos.');
