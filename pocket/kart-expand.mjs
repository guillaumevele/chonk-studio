import assert from 'node:assert/strict';
import {compile} from './worlds/catalog.js';
import {expand} from './worlds/expand.js';
import {render,saveKey} from './worlds/render.js';
import {progress} from './worlds/progress.js';

const shape={mode:'library',name:'Garage',projectId:'test-kart-studio'};
const solo={...shape,missions:[{id:'race'}]};
const mixed={...shape,missions:[{id:'race'},{id:'village'},{id:'escale'}]};
const history=[[60601,9]];
const source=JSON.stringify({index:0,levels:{
  0:{won:true,last:{fin:'alt'},history},1:{history},2:{won:true,paths:['main','alt'],keepsake:true,history}
},alternates:{'1-0':history,'2-1':history}});
async function verify(p,prior,{resetRace=true,resetStop=false,absent=false,revise}={}){
 const proj=expand(p,{before:[1]});
 if(revise)proj.missions[1].rules={...proj.missions[1].rules,circuit:revise};
 const html=await render(compile(proj));
 const [,key,json]=html.match(/id="project" data-key="([^"]+)">([^<]+)<\/script>/);
 const book=JSON.parse(json),old='pocket.u1.'+prior,dest='pocket.u1.'+key;
 const mem=new Map([[old,source]]),notes=[];
 const load=()=>progress(book,key,t=>notes.push(t),{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)});
 const state=load();
 assert.equal(mem.get(old),source);
 if(absent){assert(!state.get(1)?.won);return}
 assert.equal(state.initial,1,'Retrouver la course après insertion de l’escale');
 assert.equal(state.get(1).won,true);
 assert.equal(state.get(1).last.fin,'alt');
 const data=JSON.parse(mem.get(dest));
 assert.deepEqual(data.levels[1].history,resetRace?[]:history);
 if(p===mixed){
   // The village rules changed too, so its replay restarts with the race.
   assert.deepEqual(data.levels[2].history,resetRace?[]:history);
   assert.deepEqual(data.alternates['2-1'],resetRace?undefined:history);
   assert.deepEqual(data.levels[3].history,resetStop?[]:history);
   assert.equal(data.levels[3].keepsake,true);
   assert.deepEqual(data.alternates['3-2'],resetStop?undefined:history);
 }
 assert.equal(load().initial,1);
 assert.equal(notes.length,1);
}
// Keys taken from version VIII. No intermediate cartridge is opened.
await verify(solo,'a5670ddcb7a4c3f1e305b0458fab8294');
await verify(mixed,'ee99df7441b1078bbe24e9f48267e05e');
await verify(mixed,'4d789669a22c04ac5e59574d9fe5328d',{resetStop:true});
await verify(mixed,saveKey(compile(mixed)),{resetRace:false});
await verify({...solo,missions:[{id:'race',rules:{circuit:2}}]},'a5670ddcb7a4c3f1e305b0458fab8294',{absent:true});
await verify(solo,'a5670ddcb7a4c3f1e305b0458fab8294',{revise:2,absent:true});
await verify(solo,saveKey(compile(solo)),{revise:3,absent:true});
const ski={...solo,missions:[{id:'race',rules:{circuit:2}}]};
await verify(ski,saveKey(compile(ski)),{resetRace:false});
await verify(ski,saveKey(compile(ski)),{revise:1,absent:true});
// The race was reached in a campaign. Losing its old podium must not erase the route into it.
for(const before of [[1],[2]]){
 const campaign={...shape,mode:'campaign',missions:[{id:'village',routes:[{to:2,label:'Vers la piste',gift:'agile'}]},{id:'race'}]};
 const ext=expand(campaign,{before});
 ext.missions[2].rules={circuit:2};
 const html=await render(compile(ext));
 const [,key,json]=html.match(/id="project" data-key="([^"]+)">([^<]+)<\/script>/);
 const save=JSON.stringify({index:1,levels:{0:{won:true,last:{fin:'main'}},1:{from:0,via:0,won:true,last:{fin:'alt'},history}}});
 const mem=new Map([['pocket.u1.'+ext.prior.key,save]]);
 const state=progress(JSON.parse(json),key,()=>{},{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)});
 assert(state.accessible(2),'La campagne doit garder la course débloquée');
 assert.equal(state.initial,2);
 assert.equal(state.get(2).via,ext.prior.slots[0].at);
 assert(!state.get(2).won);
 assert.deepEqual(state.get(2).history,[]);
}
console.log('Transfert direct de la côte vers une campagne étendue, reprise compatible, changement de circuit et anciennes escales vérifiés.');
