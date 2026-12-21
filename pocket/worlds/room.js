const places=[
 {id:'kitchen',x:-4.7,z:-2.7,a:'Cuisiner'},
 {id:'bench',x:0,z:-3.2,a:'Décorer'},
 {id:'bed',x:4.7,z:-2.7,a:'Dormir'},
 {id:'exit',x:0,z:4.6,a:'Sortir'}
];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const target=r=>places.find(p=>dist(p,r)<2.33);
export function enterRoom(s,index){
 s.room={x:0,z:3.45,index,near:'exit',targets:places.map(p=>p.id)};
 s.dx=0;s.dz=-1;s.moving=false;s.event++;s.sound=[330,494];s.near=null;
}
export function stepRoom(s,u,a,b){
 const r=s.room,amount=Math.hypot(u.x,u.y);
 s.moving=amount>.12;
 if(s.moving){
   s.dx=u.x/amount;s.dz=-u.y/amount;
   r.x+=s.dx*.066*Math.min(1,amount);r.z+=s.dz*.066*Math.min(1,amount);
   for(const p of places){
     const d=dist(r,p);
     if(p.id!=='exit'&&d<1.24&&d>0){
       r.x=p.x+(r.x-p.x)*1.24/d;r.z=p.z+(r.z-p.z)*1.24/d;
     }
   }
   r.x=Math.max(-6.5,Math.min(6.5,r.x));r.z=Math.max(-4.6,Math.min(4.6,r.z));
 }
 r.near=target(r)?.id||null;
 if(b||a&&r.near==='exit'){
   s.room=null;s.moving=false;s.dz=1;s.dx=0;s.event++;s.sound=[494,330];return 'exit';
 }
 if(a&&r.near){s.event++;s.sound=[523,659];s.moving=false;return r.near}
 return null;
}
export function roomHUD(s){
 const item=target(s.room),home=s.homes[s.room.index];
 const prompt=s.day?{kitchen:'Regarde dans le panier de mamie.',bench:'Choisis la couleur du toit.',bed:'Repose-toi pour passer au jour suivant.'}:
 {kitchen:home.food?'La soupe est servie.':'Prépare un repas pour la maison.',bench:home.decor?'La lanterne est allumée.':'Répare la lanterne.',bed:home.rest?'Le soleil se lève.':'Repose-toi un instant.'};
 const hint=prompt[item?.id]||'Cuisine à gauche, établi au fond, lit à droite.';
 return {hint,stat:(s.day?'Jour '+s.day+' · Chez toi':'Maison '+(s.room.index+1)+' · '+['food','decor','rest'].filter(k=>home[k]).length+'/3'),a:item?.id==='kitchen'&&s.day?'Fouiller':item?.a||'',b:item?.id==='exit'?'':'Sortir'};
}
export function seekRoom(s,id){
 const p=places.find(t=>t.id===id),r=s.room;
 if(r.near===id)return {a:true};
 if(Math.abs(r.x-p.x)>.35&&r.z<.2)return {y:-1};
 const axis=d=>Math.abs(d)<.12?0:Math.sign(d);
 return {x:axis(p.x-r.x),y:axis(r.z-p.z)};
}
