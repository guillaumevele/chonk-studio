// Exercise the offline exports, including a real input journal just before delivery.
import {chromium} from 'playwright';
import {resolve,join} from 'node:path';
import {mkdirSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import * as engine from './worlds/soar.js';
import {progress} from './worlds/progress.js';
import {compile} from './worlds/catalog.js';
const root=resolve(process.argv[2]),dir=resolve(process.argv[3]);
mkdirSync(dir);
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--mute-audio']});
try {
 const errors=[];
 for(const [name,width,height] of [['La-valse-du-dimanche',390,844],['Coupe-des-balises',320,640],['Coupe-des-balises-Stick',1220,820],['La-valse-du-dimanche',1180,800]]){
  const flight=name.startsWith('La-'),stick=name.endsWith('Stick'),mobile=width<500;
  const p=await b.newPage({offline:true,isMobile:mobile,hasTouch:mobile,viewport:{width,height}});
  p.on('pageerror',err=>errors.push(err.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  const screen=s=>p.screenshot({path:join(dir,name+'-'+width+'-'+s+'.png')});
  await p.goto(pathToFileURL(join(root,name+'.html')).href);
  const dom=stick?p.frameLocator('iframe'):p;
  const loc=s=>dom.locator(s);
  const tap=async s=>mobile?loc(s).tap():loc(s).click();
  async function load(){
   if(flight)await tap('#presentPlay');
   await loc('#go:enabled').waitFor();
   await screen('cover');
  }
  await load();
  await tap('#records');
  await loc('#nickname').fill('');await loc('#nickname').pressSequentially('Az QB');
  assert.equal(await loc('#nickname').inputValue(),'Az QB');
  await tap('#podium [role=group] button:last-child');await screen('defis');
  await tap('#podium button[type=submit]');
  await loc('#podium').waitFor({state:'hidden'});
  assert.equal(await loc('#levelName').innerText(),'Expert');
  assert(await loc('#cover').isVisible());
  if(!flight){
   await p.reload();await load();await tap('#records');
   assert.equal(await loc('#nickname').inputValue(),'Az QB');
   await p.keyboard.press('Escape');
   assert(await loc('#cover').isVisible());assert(!await loc('#podium').isVisible());
   await tap('#go');await loc('#talk').waitFor();
  }else if(mobile){
   await tap('#go');await loc('#loop').waitFor();
   await tap('#loop');await loc('#hint').filter({hasText:'Looping'}).waitFor();
   await tap('#pause');await loc('#modal').waitFor();
   await p.reload();await load();
   assert.equal(await loc('#start').innerText(),'Reprendre');await tap('#go');
   await loc('#hint').filter({hasText:'300 pts'}).waitFor();await screen('bonus');
  }else{
   const book=compile(JSON.parse(readFileSync(join(root,name+'.json'),'utf8')));
   const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
   const key=await loc('#project').getAttribute('data-key');
   const store=progress(book,key,x=>{throw Error(x)},storage);
   store.chooseDifficulty(0,3);
   const live=store.setup(0,engine),s=live.state;
   for(let i=0;i<7200&&s.drop<64;i++){
    const u=engine.solve(s,live.c,true);
    if(!s.stage&&!s.loop&&s.used!==s.index&&s.d>(s.index?s.gates[s.index-1][0]:0)+61)u.loop=true;
    engine.step(s,u,live.c);live.append(u);
   }
   assert.equal(s.drop,64);assert.equal(s.loops,3);live.checkpoint();
   await p.evaluate(([k,v])=>localStorage.setItem(k,v),['pocket.u1.'+key,mem.get('pocket.u1.'+key)]);
   await p.reload();await load();await tap('#go');await loc('#scores').waitFor();
   await screen('fin');await tap('#scores');assert.match(await loc('#podium ol').innerText(),/Az QB/);
   await screen('classement');await tap('#boardClose');await tap('#back');
   await tap('#records');await loc('#nickname').fill('Jo');await tap('#podium button[type=submit]');
   await tap('#go');await tap('#scores');
   assert.equal(await loc('#podium li').count(),1);assert(!/Jo/.test(await loc('#podium ol').innerText()));
   await tap('#boardClose');await tap('#back');await tap('#records');await tap('#podium [role=group] button:first-child');
   assert.equal(await loc('#podium li').count(),0);
   await tap('#podium button[type=submit]');assert.equal(await loc('#start').innerText(),'Jouer');
  }
  await p.close();assert.deepEqual(errors,[]);console.log(name,width,'OK');
 }
} finally {await b.close()}
