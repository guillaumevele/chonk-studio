// Rebuild the hamlet. Wood and stone lie about and come back every night; three
// pages of grandma's notebook are hidden round the map, one for each building.
// One ruin to raise again, two empty lots where the player chooses what stands
// there, and every finished building changes the days that follow.
const {hypot,min}=Math;
export const lots=[{x:-6.6,z:-6.7,r:1.75,options:['mill']},{x:7.6,z:7.5,r:1.75,options:['well','coop']},{x:-12.4,z:1.9,r:1.75,options:['bandstand','cabin']}];
export const pages=[[-14.1,-10.1],[14.1,-.4],[-6.4,10.4]];
const spots=[[-4.3,-2.4],[-8.9,1.4],[-3.9,6.4],[4.3,4.5],[10.5,5.6],[13,-1.5],[13.4,6.4],[-13.7,-5.7],[-9.6,-9.7],[-4,-9.5],[4.5,9.8],[-3.4,9.9],[-9.6,9.3],[12.7,9.6],[2.7,-3.3],[-13.4,5]];
// Wood and stone for each of the three steps.
export const costs=[[1,0],[0,1],[1,1]];
const words={
 mill:[['Moulin','le moulin','Chaque matin, un pain chaud : le premier mot échangé avec un voisin vaut un point d’amitié.'],['Mill','the mill','A warm loaf every morning: the first chat with each neighbour earns one friendship point.']],
 well:[['Puits','le puits','Les plants ne manquent plus d’eau : chaque récolte est double, même au soleil.'],['Well','the well','The beds never run dry: every harvest is doubled, even in the sun.']],
 coop:[['Poulailler','le poulailler','Chaque matin, les poules grattent la terre : une carotte et une fleur t’attendent.'],['Henhouse','the henhouse','The hens scratch about at dawn: one carrot and one flower are waiting every morning.']],
 bandstand:[['Kiosque','le kiosque','On joue en ton honneur : chaque cadeau vaut un point d’amitié de plus.'],['Bandstand','the bandstand','They play in your honour: every gift earns one more friendship point.']],
 cabin:[['Cabane','la cabane','De là-haut, on voit tout : chaque trouvaille compte double.'],['Treehouse','the treehouse','You can see everything from up there: every find counts double.']],
};
const L=c=>c.lang==='en'?1:0,cap=t=>t[0].toUpperCase()+t.slice(1);
export const placeName=(kind,c)=>words[kind][L(c)][0];
export const siteName=(s,n,c)=>{const q=s.build.sites[+n.id[4]];return q.kind&&(q.step===3||n.id!=='site0')?placeName(q.kind,c):n.label};
export const has=(s,kind)=>!!s.build?.sites.some(q=>q.kind===kind&&q.step===3);
export const freshBuild=()=>({wood:0,stone:0,pages:[false,false,false],taken:[],sites:lots.map(l=>({kind:l.options.length===1?l.options[0]:'',step:0}))});
export const siteNodes=c=>lots.map((l,i)=>({kind:'site',id:'site'+i,x:l.x,z:l.z,r:l.r,label:c.lang==='en'?(i?'Empty lot':'Ruined mill'):(i?'Terrain':'Moulin en ruine')}));
// Six finds a day, three of each, shuffled by the seed.
export function finds(s,c){
 const out=[];let k=(c.seed*7+s.day*5)%spots.length;
 for(let i=0;i<6;i++){k=(k+3+(c.seed+i*s.day)%4)%spots.length;while(out.some(q=>q.k===k))k=(k+1)%spots.length;out.push({id:'find'+i,i,k,x:spots[k][0],z:spots[k][1],type:i%2?'stone':'wood'})}
 return out.filter(q=>!s.build.taken.includes(q.i));
}
export const spot=(s,c,id)=>id.startsWith('page')?{id,x:pages[+id[4]][0],z:pages[+id[4]][1],pick:true}:id.startsWith('find')?{...finds(s,c).find(q=>q.id===id),pick:true}:null;
const next=s=>s.build.sites.findIndex(q=>q.step<3);
export const complete=s=>next(s)<0;
const lack=(s,q)=>{const [w,r]=costs[q.step];return s.build.wood<w?'wood':s.build.stone<r?'stone':''};
const where=[['derrière les ruches','behind the hives'],['contre la barrière de l’est','by the eastern fence'],['près de la barrière du sud','near the southern fence']];
// Walking over a find is enough to pick it up.
export function gather(s,c,ring,talk){
 const b=s.build,en=L(c);
 for(const q of finds(s,c))if(hypot(q.x-s.x,q.z-s.z)<.95){const n=has(s,'cabin')?2:1;b.taken.push(q.i);b[q.type]=min(9,b[q.type]+n);ring(...(q.type==='wood'?[262,330]:[196,247]))}
 pages.forEach(([x,z],i)=>{if(b.pages[i]||hypot(x-s.x,z-s.z)>=1)return;b.pages[i]=true;ring(523,659,784,1047);
  talk(s,'note',en?'The miller’s notebook':'Le carnet du meunier',i?(en?'A torn page: two sketches for an empty lot. You will have to choose one.':'Une page arrachée : deux croquis pour un terrain vide. Il faudra choisir.'):(en?'A torn page: the plans of the mill. “It can stand again,” she wrote.':'Une page arrachée : les plans du moulin. « Il peut se relever », a-t-elle écrit.'))});
}
export function work(s,c,i,b,ring,talk){
 const q=s.build.sites[i],en=L(c),name=en?(i?'Empty lot':'The mill'):(i?'Terrain':'Le moulin');
 if(!s.build.pages[i])return talk(s,'note',name,en?'The plan is missing. A page of the notebook must be lying '+where[i][1]+'.':'Il manque le plan. Une page du carnet doit traîner '+where[i][0]+'.');
 if(!q.kind){s.build.at=i;const [x,y]=lots[i].options.map(k=>words[k][en]);return talk(s,'choose',name,x[0]+(en?': ':' : ')+x[2]+' '+y[0]+(en?': ':' : ')+y[2],x[0],y[0])}
 const w=words[q.kind][en];
 if(b||q.step===3)return talk(s,'note',w[0],w[2]+(q.step<3?(en?' Step ':' Étape ')+q.step+'/3.':''));
 const miss=lack(s,q);
 if(miss)return talk(s,'note',w[0],en?(miss==='wood'?'You need wood. Look for fallen branches; more come every night.':'You need stone. Look along the lanes; more turns up every night.'):(miss==='wood'?'Il faut du bois. Cherche les branches tombées, il en revient chaque nuit.':'Il faut de la pierre. Cherche le long des chemins, il en revient chaque nuit.'));
 const [wood,stone]=costs[q.step];s.build.wood-=wood;s.build.stone-=stone;q.step++;q.at=s.time;
 if(q.step<3)return ring(147,196,q.step>1?247:220);
 ring(392,523,659,784,1047);
 if(q.kind==='coop'){s.bag.carrot++;s.bag.flower++}
 talk(s,'note',w[0],(en?cap(w[1])+' stands! ':cap(w[1])+' est debout ! ')+w[2]);
}
export function choose(s,b,ring){const i=s.build.at;s.build.sites[i].kind=lots[i].options[Number(b)];delete s.build.at;ring(392,523)}
export function dawn(s){if(!s.build)return;s.build.taken=[];if(has(s,'coop')){s.bag.carrot++;s.bag.flower++}}
// What to do next, or null when only a new day can help.
export function buildAdvice(s,c){
 const i=next(s);if(i<0)return null;
 const en=L(c),q=s.build.sites[i],w=q.kind&&words[q.kind][en];
 if(!s.build.pages[i])return ['page'+i,en?'A page of the notebook is hidden '+where[i][1]+'.':'Une page du carnet se cache '+where[i][0]+'.'];
 if(!q.kind)return ['site'+i,en?'Choose what to build on the empty lot.':'Choisis quoi bâtir sur le terrain vide.','a'];
 const miss=lack(s,q);
 if(!miss)return ['site'+i,en?'Work on '+w[1]+' with A.':'Avance '+w[1]+' avec A.','a'];
 const near=finds(s,c).filter(f=>f.type===miss).sort((a,b)=>hypot(a.x-lots[i].x,a.z-lots[i].z)-hypot(b.x-lots[i].x,b.z-lots[i].z))[0];
 return near?[near.id,en?(miss==='wood'?'Pick up a fallen branch for '+w[1]+'.':'Pick up a stone for '+w[1]+'.'):(miss==='wood'?'Ramasse une branche pour ':'Ramasse une pierre pour ')+w[1]+'.']:null;
}
export const buildStat=(s,c)=>(c.lang==='en'?'Day ':'Jour ')+s.day+(c.lang==='en'?' · Wood ':' · Bois ')+s.build.wood+(c.lang==='en'?' · Stone ':' · Pierre ')+s.build.stone;
export const buildRecap=(s,c)=>{const n=s.build.sites.filter(q=>q.step===3);return c.lang==='en'?'Rebuilt '+n.length+'/3'+(n.length?' · '+n.map(q=>placeName(q.kind,c)).join(', '):'')+' · Day '+s.day:'Bâti '+n.length+'/3'+(n.length?' · '+n.map(q=>placeName(q.kind,c)).join(', '):'')+' · Jour '+s.day};
