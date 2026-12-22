import {lap,track} from './circuits.js';
import {pitting} from './pit.js';
// Shared silhouettes keep the box and the held power identifiable without colour.
export const powers={
 boost:['Turbo','#ffac3a','M4 5l7 7-7 7M13 5l7 7-7 7'],
 pulse:['Tir','#ff6579','M4 20L12 3l8 17-8-4z'],
 shield:['Bouclier','#55e4d3','M12 2l8 3v6q0 7-8 11Q4 18 4 11V5zM9 11l2 2 4-4'],
 trap:['Piège','#be9aff','M3 19l9-15 9 15zM12 10v3m0 3v.1']
};
export const rivalColors=['#328cf7','#ffab26','#a576ef','#34e1b5'];
export function instruments(el,text,show,en=false){
 const items={boost:'Boost',pulse:'Shot',shield:'Shield',trap:'Trap'};
 const alerts={'Tir bloqué · turbo':'Blocked · boost','Piège déclenché':'Trap triggered','Rival touché':'Rival hit','Bouclier actif':'Shield active','Tir adverse · change de ligne':'Incoming · switch lanes'};
 let game,last,frame=0;
 const name=el('kartLabel'),action=el('kartUse'),rear=el('kartRear'),ring=el('kartMap');
 const colors=[...rivalColors,'#ff553d'];
 const markers=colors.map((color,i)=>{
   const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');
   dot.setAttribute('r',i===4?5.4:4.2);dot.setAttribute('fill',color);dot.setAttribute('stroke',i===4?'white':'#152237');
   dot.setAttribute('stroke-width',i===4?2:1.6);ring.appendChild(dot);return dot;
 });
 let point;
 function map(c){
   const sample=d=>track(d,c.seed,c.rules?.circuit);
   const pts=Array.from({length:120},(_,i)=>sample(i*lap/120));
   const range=k=>{const a=pts.map(p=>p[k]);return [Math.min(...a),Math.max(...a)]};
   const [l,r]=range('x'),[t,b]=range('z'),k=Math.min(108/(r-l),83/(b-t));
   point=(d,x=0)=>{const p=sample(d);return [64+k*(p.x-(l+r)*.5)+x*.6*Math.cos(p.yaw),52+k*(p.z-(t+b)*.5)-x*.6*Math.sin(p.yaw)]};
   const path='M'+pts.map((_,i)=>point(i*lap/120).map(Math.round).join(' ')).join('L')+'Z';
   for(const p of ring.querySelectorAll('path'))p.setAttribute('d',path);
 }
 return function update(c,s,dialog){
   const active=c.id==='race'&&!dialog&&!pitting(s);
   show('kartHud',active);
   if(!active)return;
   if(game!==c){game=c;map(c);frame=0;last=undefined}
   if(!(frame++%2))markers.forEach((dot,i)=>{
     const car=i===4?s:s.cars[i], [x,y]=point(car.d,car.x);
     dot.setAttribute('cx',x.toFixed(1));dot.setAttribute('cy',y.toFixed(1));
   });
   if(last!==s.item){
     last=s.item;
     const [fr,color,d]=powers[last]||['Caisse','#dbe7fd','M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10'];
     const label=en?items[last]||'Crate':fr;
     name.textContent=label;action.dataset.item=last;
     action.setAttribute('aria-label',last?(en?'Use · ':'Utiliser · ')+label:(en?'Empty slot':'Emplacement vide'));
     action.style.setProperty('--item',color);el('kartGlyph').setAttribute('d',d);
   }
   rear.setAttribute('aria-pressed',String(s.rear));
   const incoming=s.warning||s.shots.find(p=>p.owner>=0&&p.kind==='pulse'&&((s.d-p.d+lap*4)%lap)<38);
   const impact=s.hit&&s.age-s.hit.t<.83?s.hit:null;
   const confirm=impact?.kind==='shield'?'Tir bloqué · turbo':impact?.owner===-1&&impact.target>=0&&['pulse','trap'].includes(impact.kind)?(impact.kind==='trap'?'Piège déclenché':'Rival touché'):'';
   const message=incoming?(s.shield?'Bouclier actif':'Tir adverse · change de ligne'):confirm;
   text('kartAlert',en?alerts[message]||message:message);show('kartAlert',!!message);
   el('kartAlert').classList.toggle('danger',!!incoming&&!s.shield);
 }
}
