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
