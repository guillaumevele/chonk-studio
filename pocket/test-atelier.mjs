import {chromium} from 'playwright';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync as read} from 'node:fs';
import {compile} from './worlds/catalog.js';
import {saveKey} from './worlds/render.js';
import assert from 'node:assert/strict';
const dir=resolve(process.argv[2]);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
try{
 const page=await browser.newPage({offline:true,viewport:{width:1366,height:900}});
 page.setDefaultTimeout(15000);
 function watch(p){
  p.on('pageerror',err=>{errors.push(err.message);console.error(err)});
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}});
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
 }
 watch(page);
 const ready=async(title)=>{
  await page.frameLocator('#preview').locator('#title').getByText(title,{exact:true}).or(page.frameLocator('#preview').locator('#title').filter({hasText:title})).first().waitFor();
  await page.frameLocator('#preview').locator('#go:enabled').waitFor();
 };
 const down=async id=>{
  const [d]=await Promise.all([page.waitForEvent('download'),page.click('#'+id)]);
  const path=resolve('atelier-'+id+'-'+d.suggestedFilename());await d.saveAs(path);return path;
 };
 await page.goto(pathToFileURL(join(dir,'Pocket-Studio.html')).href);
 try{
 await ready('Le courrier des alizés');await page.screenshot({path:'atelier.png',fullPage:true});
 // The original shelf allowed omissions. Keep the saved copy intact.
 const legacy=JSON.stringify(['soar','swim'].map(id=>({name:id,mode:'library',missions:[{id}]})));
 const older=await browser.newPage({offline:true});watch(older);
 await older.goto(pathToFileURL(join(dir,'Pocket-Studio.html')).href);
 await older.evaluate(raw=>localStorage.setItem('pocket.studio.v5.shelf',raw),legacy);
 await older.reload();await older.click('#saves');await older.click('#composePack');
 for(const [i,id] of ['soar','swim'].entries()){
  const row=older.locator('#packQueue li').nth(i);
  const title=compile({mode:'library',name:id,missions:[{id}]}).games[0].title;
  assert((await row.innerText()).includes(title));
  assert.equal(await row.locator('[data-step="-1"]').getAttribute('aria-label'),'Monter · '+title);
 }
 const [oldPlan]=await Promise.all([older.waitForEvent('download'),older.click('#packRecipe')]);
 const buffer=read(await oldPlan.path());
 assert(JSON.parse(buffer).missions.every(m=>m.title&&m.seed&&m.color&&m.difficulty));
 await older.click('#close');await older.click('#saves');
 await older.setInputFiles('#upload',{name:'old.json',mimeType:'application/json',buffer});
 await older.locator('#packQueue input:checked').first().waitFor();
 assert.equal(await older.evaluate(()=>localStorage.getItem('pocket.studio.v5.shelf')),legacy);
 await older.click('#close');await older.click('#saves');
 const small={projectId:'pocket-six',lang:'en',name:'Pocket Six',mode:'library',missions:[{id:'race'},{id:'swim'},{id:'soar',rules:{wind:1}}]};
 await older.setInputFiles('#upload',{name:'six.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(small))});
 await older.locator('#packQueue input:checked').first().waitFor();
 const titles=compile(small).games.map(g=>g.title);
 const cards=older.locator('#packQueue li');
 for(const [i,title] of titles.entries()){
  assert((await cards.nth(i).innerText()).includes(title));
  assert.equal(await cards.nth(i).locator('[data-step="-1"]').getAttribute('aria-label'),'Monter · '+title);
 }
 await cards.nth(1).locator('[data-step="-1"]').click();
 const [compact]=await Promise.all([older.waitForEvent('download'),older.click('#packRecipe')]);
 const [one,two,three]=small.missions;
 assert.deepEqual(JSON.parse(read(await compact.path())),{...small,missions:[two,one,three]});
 await older.close();
 // Keep the new default separate from old cartridge recipes.
 {
  const page=await browser.newPage({offline:true,acceptDownloads:true});
  watch(page);
  const story=()=>Promise.all(['story','ending','alternate'].map(f=>page.inputValue('#'+f)));
  async function recipe(){
   const [file]=await Promise.all([page.waitForEvent('download'),page.click('#recipe')]);
   return JSON.parse(await read(await file.path(),'utf8'));
  }
  async function open(project){
   await page.click('#saves');
   await page.setInputFiles('#upload',{name:'swim.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(project))});
   await page.waitForSelector('#library',{state:'hidden'});
  }
  await page.goto(pathToFileURL(join(dir,'Pocket-Studio.html')).href+'?lang=fr#swim');
  await page.waitForSelector('#rescue');
  assert.equal(await page.inputValue('#rescue'),'expedition');
  assert.match(await page.textContent('#guide'),/lampe/);
  const fr=await story(),fresh=await recipe();
  assert.deepEqual(fresh.missions[0].rules,{current:2,rescue:'expedition'});
  for(const text of fr)assert.doesNotMatch(text,/\{(hero|companion)\}/);
  await page.selectOption('#language','en');
  assert.equal(await page.textContent('#rescue option[value=free]'),'Free dive');
  assert.match(await page.textContent('#guide'),/lamp/);
  assert.deepEqual(await story(),fr);
  await page.selectOption('#gameLang','en');
  const en=await story();
  en.forEach((text,i)=>assert.notEqual(text,fr[i]));
  await page.click('#storyBox summary');
  await page.fill('#ending','A quiet return.');
  await page.selectOption('#rescue','free');
  const free=await story();
  assert.equal(free[1],'A quiet return.');
  assert.notEqual(free[0],en[0]);
  assert.notEqual(free[2],en[2]);
  await page.selectOption('#gameLang','fr');
  await page.selectOption('#rescue','expedition');
  assert.deepEqual(await story(),[fr[0],'A quiet return.',fr[2]]);
  const old=structuredClone(fresh);
  delete old.missions[0].rules;
  await open(old);
  assert.equal(await page.inputValue('#rescue'),'free');
  await page.click('[data-id="soar"]');
  assert.equal(await page.isVisible('#rescue'),false);
  await page.click('[data-id="swim"]');
  assert.doesNotMatch(await page.textContent('#guide'),/lamp/);
  assert.deepEqual(await recipe(),old);
  await page.click('#save');
  fresh.missions[0].rules={rescue:'expedition'};
  await open(fresh);
  assert.deepEqual(await recipe(),fresh);
  await page.reload();
  await page.click('#saves');
  await page.click('#shelf button');
  assert.equal(await page.inputValue('#rescue'),'free');
  assert.deepEqual(await recipe(),old);
  await page.close();
 }

 await page.fill('#title','La baie de Lune');await page.fill('#seed','533');await page.selectOption('#value','3');
 await page.click('#apply');await ready('La baie de Lune');
 await page.click('#save');const recipe=JSON.parse(read(await down('recipe'))),key=saveKey(compile(recipe));
 assert.equal(recipe.missions[0].rules.wind,3);
 const solo=await down('download');
 for(const id of ['village','race','swim','pulse','brawl']){
  await page.click('[data-id="'+id+'"]');
  await ready(compile({name:'Atelier',mode:'library',missions:[{id}]}).games[0].title);
  const cartridge=await down('download');
  const file=read(cartridge,'utf8');
  assert.equal(JSON.parse(file.match(/id="project"[^>]+>(.*?)<\/script>/s)[1]).games[0].id,id);
 }
 await page.click('[data-id="bloom"]');await ready('Le jardin de Sève');
 await page.click('#reroll');await page.click('#save');
 await page.click('[data-id="escale"]');await ready('La poste des marées');
 await page.selectOption('#biome','snow');await page.selectOption('#variant','duet');
 await page.click('#stopBox summary');
 await page.fill('#treasure','Une carte déchirée');
 await page.fill('#title','Au pays des échos');
 await page.click('#apply');await ready('Au pays des échos');
 await page.screenshot({path:'atelier-escale.png',fullPage:true});
 const stopProject=JSON.parse(read(await down('recipe')));
 assert.equal(stopProject.missions[0].stop.treasure,'Une carte déchirée');
 assert.equal(stopProject.missions[0].stop.variant,'duet');
 assert.equal(stopProject.missions[0].stop.biome,'snow');
 assert(!stopProject.missions[0].rules);
 await page.click('[data-id="crossing"]');await ready('Le gant rouge');
 await page.click('[data-id="forge"]');await ready('Le cœur de bronze');
 await page.selectOption('#style','guard');await page.click('#storyBox summary');await page.fill('#hero','Alta');await page.click('#save');
 await page.reload();await ready('Le courrier des alizés');await page.click('#saves');
 assert.equal(await page.locator('#shelf button').count(),3);
 const pack=await down('pack');
 // Order, choose, then reopen without modifying the shelf or current draft.
 await page.click('#saves');
 assert.equal(await page.locator('#composePack:visible').count(),1,'Missing collection editor');
 await page.click('#composePack');
 await page.fill('#packName','Duo des îles');
 const rows=page.locator('#packQueue li');
 assert.equal(await rows.count(),3);
 await rows.last().locator('[data-step="-1"]').press('Enter');
 await rows.nth(1).locator('input').press('Space');
 assert.equal(await page.locator('#packQueue :checked').count(),2);
 await rows.nth(1).locator('input').uncheck();
 assert(await page.isDisabled('#pack'));
 await rows.nth(1).locator('input').check();
 await rows.nth(1).locator('[data-step="-1"]').click();
 const plan=JSON.parse(read(await down('packRecipe')));
 assert.equal(plan.name,'Duo des îles');
 assert.deepEqual(plan.missions.map(m=>m.id),['bloom','forge']);
 assert.equal(plan.missions[1].hero,'Alta');
 const custom=read(await down('pack'),'utf8');
 assert(custom.includes('data-key="'+saveKey(compile(plan))+'"'));
 await page.setViewportSize({width:320,height:680});
 await page.click('#saves');
 await page.setInputFiles('#upload',{name:'pack.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(plan))});
 await page.locator('#packQueue input:checked').first().waitFor();
 assert.deepEqual(JSON.parse(read(await down('packRecipe'))),plan);
 assert(await page.locator('#library').evaluate(d=>d.scrollWidth<=d.clientWidth));
 await page.screenshot({path:'atelier-collection-320.png'});
 await page.click('#close');
 await page.setViewportSize({width:1366,height:900});
 await page.click('#saves');await page.locator('#shelf button').last().click();await ready('La baie de Lune');
 await page.fill('#title','</script>');await page.click('#apply');await page.waitForSelector('#note.error');
 for(const [path,n] of [[solo,1],[pack,3]]){
  const game=await browser.newPage({offline:true});watch(game);
  await game.goto(pathToFileURL(path).href);
  await game.locator('#go:enabled').waitFor();
  const data=JSON.parse(await game.locator('#project').textContent());
  assert.equal(data.games.length,n);
  if(n===1)assert.equal(await game.locator('#project').getAttribute('data-key'),key);
  else {assert.equal(data.games[0].hero,'Alta');assert.equal(data.games[0].rules.style,'guard')}
  await game.click('#go');await game.waitForSelector('#hud');
  await game.keyboard.press('p');await game.waitForSelector('#modal');await game.click('#again');await game.waitForSelector('#hud');
  await game.close();
 }
 for(const v of [{width:390,height:844},{width:320,height:680}]){
  const mobile=await browser.newPage({offline:true,viewport:v,isMobile:true,hasTouch:true});watch(mobile);
  await mobile.goto(pathToFileURL(join(dir,'Pocket-Studio.html')).href);
  await mobile.frameLocator('#preview').locator('#go:enabled').waitFor();
  assert(await mobile.locator('#preview').evaluate(e=>e.clientHeight>e.clientWidth));
  await mobile.screenshot({path:'atelier-'+v.width+'.png',fullPage:true});
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await mobile.click('[data-id="escale"]');await mobile.frameLocator('#preview').locator('#book').waitFor();
  await mobile.click('#stopBox summary');
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await mobile.close();
 }
 assert.deepEqual(errors,[]);
 console.log('Atelier OK. Personnalisation, refus HTML, sauvegarde, collection, export, reprise et largeurs 1366, 390, 320.');
 }catch(e){console.error(await page.locator('#note').textContent());await page.screenshot({path:'err-atelier.png'});throw e}
}finally{await browser.close()}
