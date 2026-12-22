// Real browser inputs on exported cartridges; no renderer or game hooks.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const assert=require('node:assert/strict');
module.exports=async function checkPages(run){
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--mute-audio']});
 const errors=[],requests=[];
 try{
 for(const lang of ['fr','en']){
  const touch=lang==='fr',p=await b.newPage({offline:true,viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch,reducedMotion:touch?'no-preference':'reduce'});
  const cd=await p.context().newCDPSession(p);
  const el=id=>p.locator('#'+id),txt=id=>el(id).innerText(),score=async()=>Number(await txt('score'));
  const load=async file=>p.goto(pathToFileURL(path.resolve(run,file+'-'+lang+'.html')).href)
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url())});
  const time=new Date('2026-03-26T14:00:00Z');
  await p.clock.install({time});
  await p.clock.pauseAt(new Date(time.getTime()+1200));
  const advance=ms=>p.clock.runFor(ms)
  await load('arcade');await advance(70)
  const click=async id=>{if(touch)await el(id).tap();else await el(id).click();await advance(40)};
  const state=()=>el('machine').getAttribute('data-state');
  const start=async()=>{
    if(!touch)return p.keyboard.down('Space');
    const r=await el('pad').boundingBox();
    return cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width*.5,y:r.y+12}]})
  };
  const end=async()=>touch?cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}):p.keyboard.up('Space');
  await click('sound');assert.equal(await el('sound').getAttribute('aria-pressed'),'false');
  // V11 free-play highs remain available to the old file only.
  const legacy='pocket.arcade.1.claw.1.37';
  await p.evaluate(k=>localStorage.setItem(k,'89001'),legacy);
  await click('claw');
  assert.equal(await txt('best'),'0','incompatible V11 claw score');
  await start();await advance(525);await end();await advance(220);
  console.log(lang,'claw',await score(),await state(),await txt('mission'))
  assert.equal(await score(),10);
  await click('pause');assert.equal(await state(),'paused');const text=await txt('status')
  await advance(1200);assert.equal(text,await txt('status'));
  await click('resume');assert.equal(await state(),'playing');
  await advance(1080);assert.notEqual(text,await txt('status'));
  await click('restart');assert.equal(await score(),0);assert.equal(await txt('best'),'10')
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),legacy),'89001');
  await click('bank');
  if(touch){
    const r=await el('field').boundingBox()
    const pos=(x,y)=>[{x:r.x+x/800*r.width,y:r.y+y/600*r.height}]
    await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:pos(405,281)});
    await advance(90);
    await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:pos(300,422)});
    await advance(100);await end()
  }else await p.keyboard.press('Space')
  await advance(1650);
  console.log(lang,'bank',await score(),await state(),await txt('mission'))
  assert((await score())>=10)
  // Some touch browsers omit the synthetic click after an aiming gesture.
  if(touch)await p.evaluate(()=>document.querySelector('nav').addEventListener('touchend',e=>e.preventDefault(),{once:true,passive:false}));
  await click('ray');
  assert.equal(await el('ray').getAttribute('aria-pressed'),'true');
  // The crossing pays at tick 174, after the tail of the reef has passed.
  await start();await advance(1690);await end();await advance(1450);
  console.log(lang,'ray',await score(),await state(),await txt('mission'))
  assert((await score())>0);
  await advance(6200);assert.equal(await state(),'over');
  await click('resume');assert.equal(await state(),'ready');
  await p.reload();await advance(180);
  assert(+await txt('best')>0)
  await el('level').selectOption('3');await advance(80);
  assert.equal(await txt('best'),'0');
  await el('level').selectOption('1');await advance(80);
  assert(+await txt('best')>0)
  await click('shuffle');assert.equal(await state(),'ready')
  assert.equal(await txt('best'),'0')
  for(let id of ['bank','ray','claw','fox']){
    await load(id);await advance(84);assert.equal(await state(),'ready')
    assert.equal(await p.locator('nav').isVisible(),false)
    assert.equal(await p.locator('html').getAttribute('lang'),lang);
    await start();await advance(270);assert.equal(await state(),'playing')
    await end();await advance(190);await p.keyboard.press('p');await advance(45);
    assert.equal(await state(),'paused')
  }
  await p.close();console.log(lang,'OK four singles, trio, pause, replay, level, offline, storage')
 }
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 console.log('OK Chrome offline, no network attempts or page errors.')
 }finally{await b.close()}
}
