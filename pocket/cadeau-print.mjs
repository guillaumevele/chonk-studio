// node cadeau-print.mjs <jeu.html> <dossier neuf>
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {wrapGift} from './worlds/present.js';
const source=readFileSync(process.argv[2],'utf8'),out=resolve(process.argv[3]);
mkdirSync(out);
const race={title:'La coupe des balises',kind:'race',color:'#e54224'};
const to='Lou',message='Je te laisse le kart. Si tu gagnes la coupe, on échange les clés et je tente ma chance avec le coupé.';
const examples=[
 ['lou',{to,message},race],
 ['mini',{to:'Maé',lang:'en'},{title:'Les marées',kind:'swim',color:'#df6430'}],
 ['dense',{to:'W'.repeat(32),from:'W'.repeat(32),message:'W'.repeat(180),lang:'en'},{title:'W'.repeat(32),kind:'village'}],
 ['special',{to:'Aïcha & Joel',from:'<br> & ℒ',message:'Un premier vol, une seconde chance. </script><script>window.injected=true</script>'},{title:'Les ailes du port',kind:'soar'}],
 ['texte',{to:'Nina-Lou',from:'Le garage des îles',message:'À toi les clés de la ville. Gagne une course dans la baie, remonte le col puis ouvre le dernier coffre près de la corniche.'},race],
];
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report=[];
try{
 for(const [id,gift,game] of examples){
  const html=wrapGift(source,gift,game);
  const target=join(out,id+'.html');
  writeFileSync(target,html,{flag:'wx'});
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('network')});
  await page.addInitScript(()=>{window.kartContexts=0;const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...args){window.kartContexts++;return get.apply(this,args)};window.print=()=>window.printed=true});
  await page.goto(pathToFileURL(target).href);
  await page.evaluate(()=>document.fonts.ready);
  const card=page.locator('#present');
  const metrics=()=>card.evaluate(c=>{
   const rect=e=>e.getBoundingClientRect();
   const paper=c.querySelector('.post-paper'),copy=c.querySelector('.post-copy');
   return {overX:c.scrollWidth-c.clientWidth,overCopy:copy.scrollWidth-copy.clientWidth,overY:Math.round(rect(copy).bottom-rect(paper).bottom),overBody:paper.scrollHeight-paper.clientHeight,
   overTitle:copy.querySelector('h1').scrollWidth-copy.querySelector('h1').clientWidth,prestart:window.kartContexts,injected:!!window.injected}
  });
  const result={id,screen:[]};report.push(result);
  for(const [width,height] of [[1280,800],[390,844],[320,568],[844,390]]){
   await page.setViewportSize({width,height});
   await card.evaluate(c=>c.scrollTop=0);
   const item={width,...await metrics()};result.screen.push(item);
   if(width!==320||id==='dense')await page.screenshot({path:join(out,id+'-'+width+'.png')});
  }
  await page.locator('#presentPrint').click();
  assert(await page.evaluate(()=>!!window.printed));
  await page.setViewportSize({width:559,height:397});
  await page.emulateMedia({media:'print'});
  result.print=await metrics();
  const pdf=await page.pdf({preferCSSPageSize:true,printBackground:true,path:join(out,id+'.pdf')});
  result.pages=(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;
  await page.screenshot({path:join(out,id+'-print.png')});
  assert.deepEqual(errors,[]);
  console.log(id,JSON.stringify(result.print),result.pages,'page(s)');
  await page.close();
 }
}finally{await browser.close();writeFileSync(join(out,'print.json'),JSON.stringify(report,null,2))}
for(const row of report){
 assert.equal(row.pages,1);
 for(const box of [...row.screen,row.print]){
  assert(!box.prestart&&!box.injected&&box.overX<=1&&box.overCopy<=1&&box.overTitle<=1&&box.overY<=1&&box.overBody<=1,JSON.stringify([row.id,box]));
 }
}
