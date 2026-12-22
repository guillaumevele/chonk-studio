import {compile,switches} from './worlds/catalog.js';
import {saveKey} from './worlds/render.js';
import assert from 'node:assert/strict';
// The studio stores the default slider value, whereas an MCP draft may omit it.
for(const id of ['village','race','swim','brawl','pulse','watch','bloom','forge']){
 const slider=switches[id][0];
 const pair=value=>compile({mode:'library',name:id,missions:[{id},{id,rules:{[slider]:value}}]});
 assert.throws(()=>pair(2),/Même parcours deux fois/,id+' default '+slider);
 assert.equal(pair(3).games.length,2);
}
for(const [id,name] of Object.entries({village:'climate',race:'turbo',swim:'current',brawl:'supplies',pulse:'volley'})){
 const m=await import('./worlds/'+id+'.js');
 assert.deepEqual(switches[id],{race:[name,'circuit','snow','pit','secret'],swim:[name,'rescue','secret'],village:[name,'build']}[id]||[name,'secret']);
 const report=[];
 for(const n of [1,2,3]){
  const game=compile({mode:'library',name:id,missions:[{id,rules:{[name]:n}}]});
  const c=game.games[0],s=m.create(c);
  let sample='';
  for(let f=0;f<10800&&s.status==='playing';f++){
    const u=m.solve(s,c,false);
    m.step(s,{x:0,y:0,a:false,b:false,...u},c);
    if(f%30===0)sample+=JSON.stringify([s.weather,s.day,s.hp,s.taken,s.boost,s.y,s.supplies,s.warn?.fan]);
  }
  assert.equal(s.status,'won',id+' '+n);
  report.push({key:saveKey(game),sample});
 }
 assert.equal(new Set(report.map(x=>x.key)).size,3);
 assert(new Set(report.map(x=>x.sample)).size>=2,'Réglage sans effet '+id);
 assert.throws(()=>compile({mode:'library',name:id,missions:[{id,rules:{[name]:4}}]}));
 console.log(id,name,'OK');
}

// A charged sweep must not hide a pending hit. Check the actual hit, the
// warning and its translation on both edges and with either facing.
{
  const duel=await import('./worlds/brawl.js');
  const {englishHUD}=await import('./worlds/game-en.js');
  const c={...duel.template,difficulty:2,trait:'agile'}
  const {create,step,hud}=duel
  const empty={x:0,y:0,a:false,b:false}
  const state=(face=1,big=false)=>{
   const s=create(c),p=s.foes[0]
   s.x=s.z=0;s.foes=[p]
   Object.assign(p,{x:-1.6*face,z:0,face,wind:25,total:38,big})
   return s
  }
  const s=state()
  s.charge=27
  assert.match(hud(s,c).hint,/Esquive/)
  let count=0
  for(const face of [-1,1])for(const dx of [-.401,-.4,0,2.49,2.5])for(const z of [-1.18,0,1.179,1.18]){
   const s=state(face),p=s.foes[0]
   p.x=-dx*face;p.z=z;p.wind=1
   const expected=dx>=-.4&&dx<2.5&&Math.abs(z)<1.18
   assert.equal(duel.inLane(s,p),expected)
   const h=hud(s,c)
   assert.equal(h.hint.includes('Esquive'),expected)
   assert.notEqual(englishHUD('brawl',h,c).hint,h.hint)
   step(s,empty,c)
   assert.equal(s.life,expected?6:7)
   count++
  }
  const big=state(-1,true)
  big.foes[0].wind=20
  assert.match(hud(big,c).hint,/maintenant/)
  step(big,{...empty,b:true,x:1},c)
  assert(big.foes[0].open&&big.foes[0].wind===0)
  assert.match(hud(big,c).hint,/ouverte/)
  const interrupted=state()
  interrupted.charge=2
  step(interrupted,empty,c)
  assert(!interrupted.foes[0].wind)
  const cooling=state()
  cooling.rest=12
  assert(!hud(cooling,c).hint.includes('B'))
  console.log('OK',count,'edge/translation cases + dash, interrupt, charge, cooldown')
}

// The normal opponent keeps charging during a successful dodge.
{
 const m=await import('./worlds/brawl.js');
 const c={...m.template,difficulty:2,trait:'agile'},s=m.create(c);
 s.x=s.z=0;
 Object.assign(s.foes[0],{x:-1.6,z:0,face:1,wind:12,total:38});
 m.step(s,{x:-1,b:true,y:0,a:false},c);
 assert(s.dash&&s.foes[0].wind);
 assert.equal(m.hud(s,c).hint,'Esquive en cours');
}

// Dive choices and the two exits are independent. Replay real inputs through
// the storage codec even halfway through the two different current crossings.
{
 const m=await import('./worlds/swim.js');
 const {progress}=await import('./worlds/progress.js');
 const {compose}=await import('./worlds/compose.js');
 const request={mode:'studio',adventure:'reef'};
 assert.throws(()=>compose({...request,games:['forge']}));
 assert.throws(()=>compile({name:'Test',mode:'library',missions:[{id:'race',rules:{rescue:'expedition'}}]}));
 const old=compile({name:'Test',mode:'library',missions:[{id:'swim'}]});
 const next=compile({name:'Test',mode:'library',missions:[{id:'swim',rules:{rescue:'expedition'}}]});
 assert.notEqual(saveKey(old),saveKey(next));
 assert.equal(m.create(old.games[0]).x,0);
 const idle={x:0,y:0,a:false,b:false};
 for(const moored of [true,false])for(const upper of [true,false]){
  const book=compile(compose({...request,lang:upper?'en':'fr'}));
  const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
  const resume=()=>progress(book,'reef',msg=>assert.fail(msg),storage).setup(0,m);
  let live=resume(),saved=false;
  for(let f=0;f<10800&&live.state.status==='playing';f++){
   const {state:s,c}=live;
   const input={...idle,...m.solve(s,c,s.passed?!upper:moored)};
   m.step(s,input,c);
   live.append(input);
   if(!saved&&(s.shield===183||s.taut&&s.cut===29)){
    live.checkpoint();live=resume();saved=true;
    assert(live.resumed);
    assert.deepEqual(live.state,s);
   }
  }
  const s=live.state;
  assert(saved&&s.passed&&s.status==='won'&&s.notes===3);
  assert.equal(s.moored,moored);
  assert.equal(s.fin,upper?'main':'alt');
  assert.equal(book.games[0].routes.find(r=>r.when===s.fin).to,upper?2:3);
  assert.equal(s.misses,0);
 }
 const c=next.games[0],s=m.create(c);
 const tick=u=>m.step(s,{...idle,...u},c);
 for(let i=0;i<600&&!s.linked;i++)tick(m.solve(s,c));
 assert(s.linked);
 for(let i=0;i<18;i++)tick({x:-1,a:true});
 assert(s.startled&&!s.linked);
 tick({});tick({b:true});assert(s.linked);
 tick({});
 s.x=3;s.y=-2.9*s.song[0];tick({b:true});
 assert(s.wrong&&!s.notes);
 tick({});
 s.air=.01;tick({});
 assert(s.misses===1&&s.air===100);
 for(let i=0;i<10800&&s.status==='playing';i++)tick(m.solve(s,c));
 assert.equal(s.status,'won');
 console.log('Reef · four routes, two mid-crossing saves, recall, failed signal and air reset OK');
}
