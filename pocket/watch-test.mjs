import assert from 'node:assert/strict';
import * as watch from './worlds/watch.js';
import {progress} from './worlds/progress.js';

const idle={x:0,y:0,a:false,b:false};
const config=(seed,difficulty,horde,trait)=>({...watch.template,id:'watch',seed,difficulty,trait,rules:{horde},routes:[]});
const c=config(613,2,2,'agile');
{
  const s=watch.create(c);
  assert.equal(watch.hud(s,c).recap,undefined);
  assert.equal(watch.hud({...s,status:'won'},c).recap,'Précision — · Meilleure série ×0');
  watch.step(s,{...idle,a:true},c);
  for(let i=0;i<10;i++)watch.step(s,idle,c);
  s.yaw=Math.PI;
  watch.step(s,{...idle,a:true},c);
  s.charge=3;s.foes[0].z=s.z-3;
  watch.step(s,{...idle,b:true},c);
  assert.equal(s.wave,26);
  assert.equal(s.shotsFired,2);assert.equal(s.shotsHit,1);
  assert.equal(watch.hud({...s,status:'won'},{...c,lang:'en'}).recap,'Accuracy 50% · Best streak ×'+s.best);
}
{
  const s=watch.create(c);
  assert.equal(s.aim,s.foes.find(f=>f.x===0).id);
  watch.step(s,{...idle,a:true},c);
  assert.equal(s.ammo,11);assert.equal(s.hit,12);
  watch.step(s,{...idle,b:true},c);
  assert.ok(s.reload);
  for(let i=0;i<66;i++)watch.step(s,idle,c);
  assert.equal(s.ammo,12);assert.equal(s.reserve,23+(s.kills*2));
  s.reserve=s.ammo=0;
  for(let i=0;i<66;i++)watch.step(s,idle,c);
  assert.equal(s.ammo,12);
  s.charge=3;
  watch.step(s,{...idle,b:true},c);
  assert.equal(s.wave,26);
  for(let i=0;i<400;i++)watch.step(s,{...idle,y:-1,b:true},c);
  assert.equal(s.wave,0);
  assert.equal(s.z,9);
  assert.ok(s.health<s.maxHp||s.misses);
  assert.match(watch.hud(s,{...c,lang:'en'}).stat,/HP/);
}
let routes=0,restores=0,longest=0,shortest=Infinity,waves=0,revives=0;
for(const difficulty of [1,2,3])for(const horde of [1,2,3])for(const alt of [false,true])for(const trait of ['agile','steady','swift']){
  const game=config(613+routes*23,difficulty,horde,trait);
  const book={mode:'library',games:[game]};
  const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  const resume=()=>progress(book,'last',e=>{throw Error(e)},storage).setup(0,watch);
  const live=resume(),s=live.state;
  const checks=new Set();
  let captain=false;
  for(let i=0;i<10800&&s.status==='playing';i++){
    const u=watch.solve(s,game,alt);
    watch.step(s,u,game);live.append(u);
    assert.ok(s.foes.length<=10&&s.ammo>=0&&s.reserve>=0&&s.charge<=3);
    assert.ok(s.foes.every(f=>Math.abs(f.x)<=9&&Math.abs(f.z)<=9&&f.hp>0));
    if(s.wave===26)waves++;
    if(s.status!=='playing')break;
    if(s.foes.some(f=>f.captain))captain=true;
    const mark=s.choice?'choice':s.beacon?.hold===30?'signal'+s.stage:s.wave?'wave':s.reload?'reload':'stage'+s.stage;
    if(checks.has(mark))continue;
    live.checkpoint();
    const restored=resume();
    assert.ok(restored.resumed);assert.deepEqual(restored.state,s);
    checks.add(mark);restores++;
  }
  assert.equal(s.status,'won');assert.equal(s.fin,alt?'alt':'main');
  assert.equal(s.kills,48+3*(difficulty-1));
  assert.ok(captain);
  for(const stage of [0,1,2])assert.ok(checks.has('signal'+stage));
  assert.equal(s.stage,3);
  assert.ok(checks.has('choice'));
  longest=Math.max(longest,s.tick);shortest=Math.min(shortest,s.tick);revives+=s.misses;routes++;
}
assert.ok(waves>0);
console.log({routes,restores,waves,revives,shortest,longest});

if(process.argv.includes('--browser')){
  const {Client}=await import('@modelcontextprotocol/sdk/client/index.js');
  const {StdioClientTransport}=await import('@modelcontextprotocol/sdk/client/stdio.js');
  const {chromium}=await import('playwright');
  const {mkdtempSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const {join,dirname}=await import('node:path');
  const {pathToFileURL,fileURLToPath}=await import('node:url');
  const {compile}=await import('./worlds/catalog.js');
  const root=mkdtempSync(join(tmpdir(),'tram-test-')),cwd=dirname(fileURLToPath(import.meta.url));
  const client=new Client({name:'last-tram-check',version:'1'});
  async function call(name,args){
    const packet=await client.callTool({name,arguments:args},undefined,{timeout:120000});
    assert.ok(!packet.isError,packet.content[0].text.slice(0,320));
    return JSON.parse(packet.content[0].text);
  }
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  try{
    await client.connect(new StdioClientTransport({command:process.execPath,args:[join(cwd,'src','univers.js')],cwd,env:{CHONK_OUTPUT:root}}));
    for(const lang of ['en','fr']){
      const project={mode:'library',lang,projectId:'test-tram-'+lang,name:'Last Tram',missions:[{id:'watch',rules:{horde:2}}]};
      const {draft}=await call('world_create',{project});
      const {page,report}=await call('world_export',{draft});
      assert.ok(report.passed&&report.runs.length===2&&report.runs.every(r=>r.won&&r.restored));
      const mobile=lang==='fr';
      const p=await browser.newPage({offline:true,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:960,height:600}});
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
      const press=s=>mobile?p.tap(s):p.click(s);
      await p.goto(pathToFileURL(page).href);
      await p.locator('#go:enabled').waitFor();
      const book=compile(project),game=book.games[0];
      assert.equal(await p.locator('#title').innerText(),game.title);
      await press('#go');
      const stat=p.locator('#stat');
      await stat.filter({hasText:'12/24'}).waitFor();
      if(mobile)await press('#a');
      else await p.keyboard.press('KeyA');
      await stat.filter({hasText:'11/'}).waitFor();
      await p.screenshot({path:join(root,lang+'-aim.png')});
      await press('#pause');
      await p.locator('#modal').waitFor();
      const key=await p.locator('#project').getAttribute('data-key');
      const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
      const live=progress(book,key,e=>{throw Error(e)},storage).setup(0,watch),s=live.state;
      for(let i=0;i<10800&&!s.ready;i++){
        const u=watch.solve(s,game,mobile);
        watch.step(s,u,game);live.append(u);
      }
      assert.ok(s.choice&&s.ready);live.checkpoint();
      await p.evaluate(([k,v])=>localStorage.setItem(k,v),['pocket.u1.'+key,mem.get('pocket.u1.'+key)]);
      await p.reload();await p.locator('#go:enabled').waitFor();await press('#go');
      await p.locator('#hint').filter({hasText:mobile?'Sauver':'Save'}).waitFor();
      if(mobile)await press('#b');
      else await p.keyboard.press('KeyA');
      await p.locator('#scores').waitFor();
      assert.equal(await p.locator('#summary').innerText(),mobile?game.alternate:game.ending);
      const rate=Math.round(100*s.shotsHit/s.shotsFired);
      const recap=mobile?'Précision '+rate+' % · Meilleure série ×'+s.best:'Accuracy '+rate+'% · Best streak ×'+s.best;
      assert.ok((await p.locator('#detail').innerText()).endsWith(recap));
      assert.ok(await p.evaluate(()=>{
        const box=id=>document.getElementById(id).getBoundingClientRect();
        return box('summary').bottom<=box('detail').top&&box('detail').bottom<box('actions').top&&box('actions').bottom<=innerHeight+1;
      }));
      await p.screenshot({path:join(root,lang+'-finish.png')});
      await press('#back');await press('#go');await p.locator('#scores').waitFor();
      assert.doesNotMatch(await p.locator('#detail').innerText(),/Accuracy|Précision/);
      await p.close();assert.deepEqual(errors,[]);
      console.log(lang,page,'MCP export, fire, pause, choice replay and ending OK');
    }
  }finally{await browser.close();await client.close()}
}
