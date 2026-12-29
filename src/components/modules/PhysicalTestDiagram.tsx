import React from 'react';
import type { Pose } from '../../lib/physicalProGuides';

// Joint coordinates for each movement, in a 120 × 90 teaching diagram.
type J = [number,number];
type Shape = [J,J,J,J,J,J,J];
const standing:Shape = [[57,13],[57,27],[57,50],[43,40],[39,54],[48,67],[47,82]];
const shapes:Record<Pose,Shape> = {
 standing, seated:[[53,13],[53,27],[53,49],[66,39],[77,45],[76,52],[76,80]],
 walk:[[56,13],[57,27],[56,49],[43,40],[36,47],[69,65],[76,82]],
 run:[[63,13],[59,27],[52,48],[74,34],[80,26],[72,61],[83,75]],
 step:[[58,13],[58,27],[56,48],[43,39],[39,52],[72,57],[84,61]],
 push:[[92,39],[80,45],[48,55],[82,57],[88,72],[28,63],[12,74]],
 squat:[[62,19],[57,32],[43,51],[72,39],[83,38],[65,55],[66,81]],
 plank:[[94,37],[80,44],[48,54],[82,63],[99,72],[28,62],[12,72]],
 curl:[[72,39],[61,51],[48,64],[75,50],[83,56],[69,52],[84,75]],
 reach:[[67,30],[57,42],[39,61],[80,43],[97,49],[70,66],[99,72]],
 shoulder:[[57,13],[57,27],[57,50],[72,15],[80,4],[48,67],[47,82]],
 hip:[[53,13],[53,27],[53,49],[66,39],[77,45],[76,52],[91,75]],
 ankle:[[60,17],[57,31],[48,50],[70,42],[78,49],[69,57],[67,81]],
 press:[[30,45],[43,49],[66,53],[47,29],[46,13],[80,59],[90,77]],
 pull:[[57,13],[57,27],[57,50],[73,25],[76,9],[48,67],[47,82]],
};
export function TestDiagram({pose}:{pose:Pose}) {
 const s=shapes[pose];
 const draw=(bad:boolean)=>{
   const [head,shoulder,hip,elbow,hand,knee,foot]=s.map(([x,y])=>[x,y] as J);
   if(bad) {
     if(['push','plank'].includes(pose)) hip[1]+=13;
     else if(['squat','ankle','step'].includes(pose)) {knee[0]+=13; foot[1]-=6;}
     else if(['reach','curl'].includes(pose)) {head[1]-=9; knee[1]-=7;}
     else {shoulder[0]+=9; head[0]+=12; hip[0]-=4;}
   }
   const otherKnee:J=[knee[0]-10,knee[1]+4], otherFoot:J=[foot[0]-12,foot[1]+2];
   const line=(a:J,b:J)=> <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
   return <svg viewBox="0 0 120 90" role="img" aria-label={bad?'Ejemplo de compensación a evitar':'Esquema de postura del test'} className="w-full max-h-36">
     <path d="M5 85H115" stroke="currentColor" opacity=".3" />
     <g stroke={bad?'#e87954':'#10b981'} strokeWidth="4" strokeLinecap="round" fill="none">
       {line(shoulder,hip)}{line(shoulder,elbow)}{line(elbow,hand)}
       {line(hip,knee)}{line(knee,foot)}{line(hip,otherKnee)}{line(otherKnee,otherFoot)}
       <circle cx={head[0]} cy={head[1]} r="7" fill={bad?'#e87954':'#10b981'} />
       {line(head,shoulder)}
     </g>
   </svg>;
 };
 return <div className="grid grid-cols-2 gap-3">
   <div className="rounded-xl bg-emerald-500/10 p-2">{draw(false)}<p className="text-xs text-center">Postura orientativa</p></div>
   <div className="rounded-xl bg-orange-500/10 p-2">{draw(true)}<p className="text-xs text-center">Compensación a evitar</p></div>
 </div>;
}

