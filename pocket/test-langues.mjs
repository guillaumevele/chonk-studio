import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {join,resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const dir=resolve(process.argv[2]);
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
try{
 for(const [width,height] of [[1366,900],[320,680],[390,844]]){
  const page=await browser.newPage({offline:true,viewport:{width,height},isMobile:width<600,hasTouch:width<600});
  page.on('pageerror',e=>errors.push(e.message));
  const el=id=>page.locator('#'+id);
  const ready=()=>page.frameLocator('#preview').locator('#go:enabled').waitFor();
  const lang=value=>el('language').selectOption(value);
  await page.goto(pathToFileURL(join(dir,'Pocket-Studio.html')).href);
  await ready();
  assert.equal(await el('language').inputValue(),'fr');
  await el('seed').fill('533');
  await el('value').selectOption('3');
  const recipe=async()=>{
   const [file]=await Promise.all([page.waitForEvent('download'),el('recipe').click()]);
   return readFileSync(await file.path());
  };
  const raw=await recipe();
  const before=await el('preview').getAttribute('srcdoc');
  await lang('en');
  assert.equal(await el('preview').getAttribute('srcdoc'),before);
  assert.equal(await el('rule').textContent(),'Wind');
  assert.equal(await el('value').inputValue(),'3');
  assert.equal(await el('apply').textContent(),'Preview');
  assert.deepEqual(await recipe(),raw);
  await el('save').click();
  await page.reload();
  await ready();
  assert.equal(await el('language').inputValue(),'en');
  await page.screenshot({path:join(dir,'en-'+width+'.png'),fullPage:true});
  const measure=()=>page.evaluate(()=>({
   width:document.documentElement.scrollWidth,
   bottom:document.querySelector('#frame').getBoundingClientRect().bottom+scrollY,
   clipped:[...document.querySelectorAll('button,h1,summary')].filter(e=>e.scrollWidth>e.clientWidth).map(e=>e.textContent)
  }));
  const m=await measure();
  console.log(width,m);
  assert.equal(m.width,width);assert(m.bottom>0&&m.bottom<=height);assert.deepEqual(m.clipped,[]);
  await el('saves').click();
  assert.equal(await page.locator('#shelf button').count(),1);
  await el('upload').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await page.locator('#importNote.error').waitFor();
  assert.match(await el('importNote').textContent(),/^Choose a JSON/);
  await page.screenshot({path:join(dir,'import-'+width+'.png')});
  await el('upload').setInputFiles({name:'valid.json',mimeType:'application/json',buffer:raw});
  await el('library').waitFor({state:'hidden'});
  assert.match(await el('note').textContent(),/^Project opened/);
  assert.deepEqual(await recipe(),raw);
  await page.locator('[data-id=escale]').click();
  await el('stopBox').locator('summary').click();
  await el('variant').selectOption('duet');
  await el('treasure').fill('Le carnet de bord');
  await lang('fr');
  assert.equal(await el('apply').textContent(),'Essayer');
  assert.equal(await el('treasure').inputValue(),'Le carnet de bord');
  await lang('en');
  assert.equal(await el('variant').inputValue(),'duet');
  assert.equal((await measure()).width,width);
  const untranslated=await page.locator('#settings input:not([type]),#settings textarea,#settings input[type=text]').evaluateAll(nodes=>nodes.filter(n=>n.closest('[lang]').lang!=='fr').map(n=>n.id))
  const option=await el('optionB').inputValue()
  await el('optionB').fill(await el('optionA').inputValue())
  await el('apply').click()
  await page.locator('#note.error').waitFor()
  const issue=await el('note').textContent()
  await el('optionB').fill(option)
  await el('storyBox').locator('summary').click()
  const ending=await el('alternate').inputValue()
  await el('alternate').fill(await el('ending').inputValue())
  await el('apply').click()
  await page.locator('#note.error').waitFor()
  const finale=await el('note').textContent()
  await el('alternate').fill(ending)
  await el('storyBox').locator('summary').click()
  console.log({issue,finale,untranslated})
  assert.deepEqual([issue,finale,untranslated],['Write two different replies.','Write two different endings.',[]])
  await page.locator('[data-id=soar]').click()
  assert.deepEqual(await recipe(),raw)
  await page.locator('[data-id=escale]').click()
  assert.equal(await el('treasure').inputValue(),'Le carnet de bord')
  assert.equal(await el('variant').inputValue(),'duet')
  await page.locator('#note:not(.error)').waitFor()
  await page.screenshot({path:join(dir,'port-'+width+'.png'),fullPage:true});
  await lang('fr');await page.reload();await ready();
  assert.equal(await el('language').inputValue(),'fr');
  await page.close();
 }
 assert.deepEqual(errors,[]);
 console.log('FR/EN, drafts, iframe, JSON round-trip, invalid import, saved settings and viewport checks OK');
}finally{await browser.close()}
