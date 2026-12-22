// node cadeau-visite.mjs <dossier de livraison> <dossier de preuves vide>
// Un navigateur hors ligne, des profils neufs et les seuls fichiers de la livraison.
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

const [folder,evidence]=process.argv.slice(2);
assert(folder&&evidence,'Indique la livraison et un dossier de preuves distinct.');
// Chrome is launched headlessly and each file gets an isolated offline context.
const input=resolve(folder),out=resolve(evidence);
assert.notEqual(out.toLowerCase(),input.toLowerCase());
const studio=join(input,'Pocket-Studio.html'),lou=join(input,'Pour-Lou.html');
assert(existsSync(studio)&&existsSync(lou),'Pocket-Studio.html et Pour-Lou.html sont requis.');
assert(!existsSync(out)||!readdirSync(out).length,'Choisis un dossier de preuves vide.');
mkdirSync(out,{recursive:true});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const report={sha:{studio:sha(readFileSync(studio)),lou:sha(readFileSync(lou))},tests:{}};
const save=()=>writeFileSync(join(out,'result.json'),JSON.stringify(report,null,2));
const url=file=>pathToFileURL(file).href;
const numbers=[1280,390],languages=['fr','en'];
const fields=['giftTo','giftMessage','giftFrom'];
const markers=['Lucioleau','Vallonnet','Milleflots','marque-carte-test'];
const privateText=text=>markers.some(marker=>text.includes(marker));
const example={to:'Éléonore Lucioleau',from:'Maëlle Vallonnet',
 message:'À toi la piste de Milleflots !  \nGarde le cap jusqu’au phare, même dans les virages.'};
const payload='À Milleflots, garde ceci en texte : </script> <em id="marque-carte-test">été & lumière</em>.';
const compact=text=>text.trim().replace(/\s+/gu,' ');
const browser=await chromium.launch({channel:'chrome',headless:true,
 args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});

async function check(id,width,lang,run){
 const t=report.tests[id]={width,lang,events:[],screens:[],errors:[]};
 const mobile=width===390;
 const context=await browser.newContext({offline:true,serviceWorkers:'block',acceptDownloads:true,
  viewport:{width,height:mobile?844:900},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,
  locale:lang==='fr'?'fr-FR':'en-US'});
 const page=await context.newPage();page.setDefaultTimeout(16000);
 const el=id=>page.locator('#'+id);
 const tap=id=>mobile?el(id).tap():el(id).click();
 const shot=async label=>{
  const file=id+'-'+label+'.png';
  await page.screenshot({path:join(out,file)});t.screens.push(file);
 };
 // Les traces ne recopient ni le contenu des fichiers ni des chemins personnels.
 page.on('pageerror',err=>t.errors.push('page:'+err.name));
 page.on('console',e=>{if(e.type()==='error')t.errors.push('console:error')});
 page.on('request',req=>{if(/^https?:/.test(req.url()))t.errors.push('requête réseau')});
 page.on('dialog',async d=>{t.errors.push('dialogue inattendu');await d.dismiss()});
 const event=name=>{t.events.push(name)};
 const storage=async()=>{
  const clean=await page.evaluate(keys=>[localStorage,sessionStorage].every(s=>{
   for(let i=0;i<s.length;i++){
    const key=s.key(i),value=s.getItem(key);
    if(keys.some(k=>key.includes(k)||value.includes(k)))return false;
   }
   return true;
  }),markers);
  assert(clean,'Donnée cadeau trouvée dans le stockage du navigateur');
 };
 try{
  await run({page,el,tap,shot,event,storage,t});
  assert.equal(t.errors.length,0,'Erreur console, page ou réseau');
  t.ok=true;
 }catch(err){
  t.ok=false;
  t.failure=err.name==='AssertionError'&&err.generatedMessage
   ?'Assertion non satisfaite':String(err.message).split('\n')[0].replace(/(?:file:\/\/\/|[a-z]:[\\/]).*/i,'[fichier]');
  try{await shot('erreur')}catch{}
 }finally{
  await context.close();save();
  console.log(id,t.ok?'PASS':'FAIL',t.events.at(-1)||'ouverture',t.failure||'');
 }
}

async function editor(width,lang){
 const id='atelier-'+lang+'-'+width;
 const card=lang==='fr'&&width===390?{to:example.to,message:'',from:''}:
  {...example,message:lang==='en'&&width===1280?payload:example.message};
 await check(id,width,lang,async({page,el,tap,shot,event,storage,t})=>{
  const clean=async()=>{
   await el('giftDialog').waitFor({state:'hidden'});
   await page.waitForFunction(ids=>ids.every(id=>document.getElementById(id).value===''),fields);
   assert.equal(await el('giftCount').textContent(),'0 / 180','Compteur non réinitialisé');
   assert.equal(await el('giftError').textContent(),'','Erreur conservée après fermeture');
   await storage();
  };
  const open=async()=>{
   await tap('gift');await page.locator('#giftDialog[open] #giftForm').waitFor();
   assert.equal(await el('giftError').textContent(),'','Erreur dès l’ouverture');
   assert.equal(await el('giftCount').textContent(),'0 / 180','Compteur initial invalide');
   assert(await el('giftDialog').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Débordement de la fenêtre');
  };
  const fill=async v=>{
   for(const [i,s] of [v.to,v.message,v.from].entries())await el(fields[i]).fill(s);
   assert.equal(await el('giftCount').textContent(),v.message.length+' / 180','Compteur incohérent');
   await storage();
  };
  const download=async button=>{
   const [file]=await Promise.all([page.waitForEvent('download'),tap(button)]);
   assert(!privateText(file.suggestedFilename()),'Dédicace révélée dans le nom du fichier');
   assert.equal(await file.failure(),null,'Téléchargement interrompu');
   return file;
  };
  event('ouverture de la course');
  await page.goto(url(studio)+'#race',{waitUntil:'domcontentloaded'});
  const preview=page.frameLocator('#preview');
  await preview.locator('#go:enabled').waitFor();
  await el('language').selectOption(lang);
  assert.equal(await page.locator('html').getAttribute('lang'),lang,'Langue incorrecte');
  assert.match(await el('gift').innerText(),lang==='fr'?/offrir/i:/gift/i,'Bouton non traduit');
  assert(await el('circuit').isVisible(),'L’éditeur n’a pas ouvert la course');
  const key=await preview.locator('#project').getAttribute('data-key');
  assert(key,'Clé de partie absente');
  event('contraintes et refus du destinataire vide');
  await open();
  assert.match(await el('giftClose').innerText(),lang==='fr'?/annuler/i:/cancel/i,'Fermeture non traduite');
  assert.match(await el('giftDownload').innerText(),lang==='fr'?/télécharger/i:/download/i,'Export non traduit');
  assert.equal(await el('giftDownload').getAttribute('type'),'submit','Le formulaire ne soumet pas');
  for(const [i,name] of fields.entries()){
   const values=await el(name).evaluate(e=>[e.maxLength,e.required,e.form?.id]);
   assert.deepEqual(values,[[32,180,32][i],i===0,'giftForm'],'Contraintes incorrectes sur '+name);
  }
  assert(await el('giftTo').evaluate(e=>e.validity.valueMissing),'Destinataire vide accepté');
  await el('giftTo').fill('   ');await tap('giftDownload');
  assert(await el('giftTo').evaluate(e=>!e.validity.valid),'Espaces seuls acceptés');
  assert(await el('giftDialog').isVisible(),'Fermeture malgré un destinataire invalide');
  event('annulation par bouton');
  await fill({...example,message:'Milleflots'.padEnd(180,'é')});
  await el('giftReveal').selectOption('first_goal');
  await tap('giftClose');await clean();
  assert.equal(await el('giftReveal').inputValue(),'start');
  event('annulation par Échap');
  await open();await fill(example);await page.keyboard.press('Escape');await clean();
  event('export de la dédicace');
  await open();await fill(card);
  assert(await el('giftForm').evaluate(f=>f.checkValidity()),'Carte valide refusée');
  await shot('formulaire');
  const gift=await download('giftDownload');await clean();
  const offered=join(out,id+'-cadeau.html');
  await gift.saveAs(offered);t.shaGift=sha(readFileSync(offered));
  event('contrôle de l’export ordinaire et de la sauvegarde');
  for(const button of ['download','recipe']){
   const file=await download(button),data=readFileSync(await file.path(),'utf8');
   assert(!privateText(data),'Données cadeau dans '+button);
   if(button==='recipe')assert.equal(JSON.parse(data).missions[0].id,'race','Recette incorrecte');
   else{
    assert(data.includes('data-key="'+key+'"'),'Clé modifiée dans l’export normal');
    assert(!/<article\b[^>]*\bid=["']present["']/i.test(data),'Dédicace dans l’export normal');
    t.shaNormal=sha(data);
   }
  }
  await tap('save');
  await page.locator('#note:not(.error)').waitFor();
  await storage();
  assert(!privateText(await el('preview').getAttribute('srcdoc')),'Dédicace dans l’aperçu ordinaire');
  event('lecture du HTML offert');
  await openCard({page,el,tap,shot,storage,lang,card,offered});
  assert.equal(await el('project').getAttribute('data-key'),key,'La dédicace modifie la sauvegarde');
  event('jeu d’origine conservé');
 });
}

async function openCard({page,el,tap,shot,storage,lang,card,offered}){
 await page.goto(url(offered),{waitUntil:'domcontentloaded'});
 await page.locator('article#present').waitFor();
 assert.equal(await el('present').getAttribute('lang'),lang,'Langue de la carte');
 assert.equal(await page.locator('html').getAttribute('lang'),'fr','Langue du jeu');
 for(const [field,value] of [['presentTo',card.to],['presentMessage',card.message],['presentFrom',card.from]]){
  if(value===undefined)continue;
  const node=el(field);
  if(!value){assert(!await node.isVisible()||!(await node.textContent()).trim(),'Champ vide non omis');continue}
  assert(await node.isVisible(),'Champ masqué '+field);
  assert.equal(compact(await node.textContent()),compact(value),'Texte altéré dans '+field);
 }
 assert.equal(await page.locator('#marque-carte-test').count(),0,'Le message est interprété comme du HTML');
 for(const button of ['presentPlay','presentPrint']){
  assert(await el(button).isVisible()&&await el(button).isEnabled(),'Commande indisponible '+button);
 }
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Carte trop large');
 await storage();await shot('carte');
 await tap('presentPlay');await el('present').waitFor({state:'hidden'});
 await page.locator('#cover #go:enabled').waitFor();
 assert(!await el('talk').isVisible()&&!await el('hud').isVisible(),'Démarrage sans passer par la couverture');
 await shot('couverture');await storage();
}

try{
 for(const [width,lang] of [[390,'fr'],[1280,'en']]){
  await check('surprise-'+lang,width,lang,async({page,el,tap,shot,event,storage})=>{
   event('préparation de la surprise');
   await page.goto(url(studio)+'?lang='+lang+'#bloom');
   await page.frameLocator('#preview').locator('#go:enabled').waitFor();
   await el('seed').fill('2');
   await tap('gift');
   assert(await el('giftTiming').isHidden());
   await el('giftTo').fill(example.to);
   await el('giftMessage').fill(payload);
   assert.equal(await el('giftReveal').inputValue(),'start');
   await el('giftReveal').selectOption('first_goal');
   assert.equal(await el('giftReveal').locator('option:checked').innerText(),lang==='fr'?'Après la première étape':'After the first milestone');
   await shot('choix');
   const [gift]=await Promise.all([page.waitForEvent('download'),tap('giftDownload')]);
   await storage();
   const offered=join(out,'surprise-'+lang+'.html');
   await gift.saveAs(offered);await page.goto(url(offered));
   event('lecture anticipée et impression');
   assert(await el('presentTo').isVisible()&&await el('presentMessage').isHidden());
   await page.emulateMedia({media:'print'});
   assert(await el('presentMessage').isVisible()&&await el('presentRead').isHidden());
   await page.emulateMedia({media:'screen'});
   await shot('carte');
   await el('presentRead').focus();await page.keyboard.press('Enter');
   assert(await el('presentMessage').isVisible());
   assert.equal(await el('presentMessage').innerText(),payload);
   assert.equal(await el('marque-carte-test').count(),0);
   await page.reload();
   await tap('presentPlay');await el('go').waitFor();await tap('go');
   await el('hud').waitFor();
   await page.keyboard.press('p');await el('modal').waitFor();
   assert(await el('presentRead').isVisible()&&await el('presentMessage').isHidden());
   if(lang==='en'){
    await tap('presentRead');assert.equal(await el('presentMessage').innerText(),payload);
   }
   await tap('again');await el('hud').waitFor();
   await storage();
   if(lang==='en')return;
   event('première étape jouée au clavier');
   let leaves=2;
   for(const direction of ['Right','Right','Right','Right','Up','Left','Left','Left','Left','Up','Right','Right','Right']){
    assert(await el('presentToast').isHidden());
    await page.keyboard.press('Arrow'+direction);
    await page.waitForFunction(n=>parseInt(document.querySelector('#stat').textContent)===n,++leaves);
    await page.waitForTimeout(730);
   }
   await el('presentToast').waitFor();
   assert.equal(await el('presentToast').innerText(),payload);
   assert(await el('presentToast').locator('span').evaluate(s=>s.clientHeight<=2*parseFloat(getComputedStyle(s).lineHeight)+1));
   await shot('etape');
   await page.keyboard.press('p');await el('modal').waitFor();
   assert.equal(await el('presentMessage').innerText(),payload);
   await shot('pause');
   await storage();
   await tap('again');await el('hud').waitFor();
   await el('presentToast').waitFor({state:'detached'});
   await page.waitForTimeout(300);
   assert.equal(await el('presentToast').count(),0);
   event('reprise sans seconde annonce');
   // Let pagehide checkpoint the running game before installing a completed save.
   await page.reload();await el('presentPlay').waitFor();
   const saved=await page.evaluate(()=>{
    const key='pocket.u1.'+document.getElementById('project').dataset.key;
    const value=JSON.stringify({index:0,levels:{0:{won:true,last:{fin:'main'}}}});
    localStorage.setItem(key,value);
    return {key,value};
   });
   await page.reload();
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),saved.key),saved.value);
   await tap('presentPlay');await el('go').waitFor();
   assert.match(await el('go').innerText(),/Revoir la fin/);
   await tap('go');await el('modal').waitFor();
   assert(await el('presentMessage').isVisible());
   assert.equal(await el('presentMessage').innerText(),payload);
   await storage();event('dédicace disponible dans une fin déjà gagnée');
  });
 }
 for(const width of numbers)for(const lang of languages)await editor(width,lang);
 await check('pour-lou',1280,'fr',async({page,el,tap,shot,event,storage,t})=>{
  event('carte de Lou');
  await openCard({page,el,tap,shot,storage,lang:'fr',card:{to:'Lou'},offered:lou});
  event('démarrage par le clavier');
  const frames=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  await frames();await page.keyboard.press('a');await el('talk').waitFor();
  await frames();await page.keyboard.press('a');await el('talk').waitFor({state:'hidden'});
  await el('kartStart').waitFor();await shot('feux');
  const radar=()=>el('kartMap').locator('circle').last().evaluate(dot=>[Number(dot.getAttribute('cx')),Number(dot.getAttribute('cy'))]);
  const origin=await radar();
  event('accélération après les feux');
  await page.keyboard.down('a');
  try{
   await page.locator('html[data-kart-input]').waitFor({state:'attached'});
   await page.waitForFunction(()=>Number(document.getElementById('stat').textContent.match(/(\d+) km\/h/)?.[1])>=55);
   await page.locator('#kartUse[data-item="boost"]').waitFor();
   const end=await radar();
   assert(Math.hypot(end[0]-origin[0],end[1]-origin[1])>1,'La position du pilote ne change pas');
   t.speed=await el('stat').innerText();await shot('course');
  }finally{await page.keyboard.up('a')}
  await page.keyboard.press('p');await el('modal').waitFor();
  assert.equal((await el('result').innerText()).trim(),'En pause','La course ne se met pas en pause');
  await storage();event('première caisse et pause');
 });
}finally{await browser.close();save()}
if(!Object.values(report.tests).every(t=>t.ok))process.exitCode=1;
