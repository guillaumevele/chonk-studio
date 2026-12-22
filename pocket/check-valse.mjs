import {chromium} from 'playwright';
import {readFileSync as read,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const dir=resolve(process.argv[2]),out=resolve(process.argv[3]);
mkdirSync(out);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
const errors=[];
try{
 const page=await browser.newPage({offline:true,viewport:{width:1180,height:800}});
 page.on('pageerror',err=>errors.push(err.message));page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('network')});
 const loc=id=>page.locator('#'+id),open=async name=>{await page.goto(pathToFileURL(join(dir,name+'.html')).href);await page.evaluate(()=>document.fonts.ready)};
 const shot=name=>page.screenshot({path:join(out,name+'.png')});
 for(const name of ['La-valse-du-dimanche','Pour-Lou']){
  // One Enter must reveal the cover without spending the same key on Start.
  await open(name);
  await shot(name);
  const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true,path:join(out,name+'.pdf')});
  assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1);
  assert.equal(await loc('presentTo').innerText(),'Lou');
  await page.keyboard.press('Enter');
  await page.locator('#cover #go:enabled').waitFor();
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  assert(await loc('cover').isVisible()&&!await loc('hud').isVisible(),'Un seul appui a aussi lancé la partie');
  await shot(name+'-couverture');
  await loc('go').click();
  await loc('hud').waitFor();
  if(name.startsWith('La-')){
   await page.waitForFunction(()=>document.querySelector('#task').innerText.length>2);
   await page.keyboard.down('ArrowUp');
   await page.waitForFunction(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))));
   await shot('vol');await page.keyboard.up('ArrowUp');
  }
  await page.reload();await loc('present').waitFor();
  console.log(name,'PDF 1p, entrée clavier, couverture, départ et carte au retour OK');
 }
 const json=join(dir,'La-valse-du-dimanche.json');
 await open('Pocket-Studio');await page.frameLocator('#preview').locator('#go:enabled').waitFor();
 await loc('saves').click();
 await loc('upload').setInputFiles(json);
 await loc('library').waitFor({state:'hidden'});
 assert.equal(await loc('hero').inputValue(),'Lou');
 const [dl]=await Promise.all([page.waitForEvent('download'),loc('recipe').click()]);
 assert.deepEqual(JSON.parse(read(await dl.path(),'utf8')),JSON.parse(read(json,'utf8')));
 await loc('gift').click();assert.equal(await loc('giftTo').inputValue(),'');
 assert.equal(await loc('giftName').innerText(),'La valse du dimanche');
 await page.keyboard.press('Escape');
 assert.deepEqual(errors,[]);
 console.log('Réouverture, réexport JSON identique, carte vierge. Aucune erreur.');
}finally{await browser.close()}
