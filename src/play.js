import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const assets = new Map([
  ['/index.html','text/html'],['/console.js','text/javascript'],['/jeu.js','text/javascript'],
  ['/niveaux.json','application/json'],['/reglages.json','application/json'],['/character.png','image/png'],
]);

export async function play(dir,course) {
  const log = [], errors = [];
  const server = createServer((req,res)=>{
    const path = req.url.split('?')[0];
    if (!assets.has(path)) return res.writeHead(404).end();
    try {
      const file = readFileSync(join(dir,path));
      res.writeHead(200,{'Content-Type':assets.get(path)}).end(file);
    } catch { res.writeHead(500).end(); }
  });
  let browser;
  const journal = join(dir,'play.json');
  try {
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    const url = 'http://127.0.0.1:'+server.address().port+'/index.html';
    browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : {channel:'chrome'});
    const page = await browser.newPage({viewport:{width:840,height:960}});
    await page.route('**/*',route=>route.request().url().startsWith(new URL(url).origin+'/') ? route.continue() : route.abort());
    page.on('pageerror',err=>errors.push(err.message));
    page.setDefaultTimeout(12000);
    await page.goto(url);
    const screen = name=>page.waitForSelector('canvas[data-dessin="'+name+'1"]');
    const record = async (step,capture=false)=>{
      const state=await page.evaluate(()=>window.__chonkJeu.etat());
      const file=capture ? step+'.png' : undefined;
      log.push({step,file,state});
      if (file) await page.screenshot({path:join(dir,file)});
      return state;
    };
    await screen('titre');
    await record('title');
    await page.keyboard.press('Enter');
    await screen('carte');
    await record('map',true);
    await page.keyboard.press('Enter');
    await screen('jeu');
    const start=await record('start',true);
    if (start.id!==course.id || start.x!==26) throw Error('Wrong start level or position.');
    // Keep input decisions in the same frame as the observed position. An IPC round
    // trip can outlast an entire jump on a busy machine. Never write game state.
    const jumps = [...course.vides.map(([x])=>x-26),...course.pieges.map(x=>x-36)].sort((a,b)=>a-b);
    const drive = async (target, plan) => {
      const events = await page.evaluate(({target,plan})=>new Promise(resolve=>{
        const events=[];
        const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,cancelable:true}));
        const step=()=>{
          const state=window.__chonkJeu.etat();
          if (state.ecran!=='jeu' || state.x>=target || state.vies<3 || ++frames>1200) {
            key('ArrowRight',false);
            events.push({step:state.ecran==='evolution'?'evolution':'stop',state,
              image:document.querySelector('.machine canvas').toDataURL('image/png')});
            resolve(events);
            return;
          }
          if (state.x>=plan[0]) {
            plan.shift();
            key('Space',true);
            key('Space',false);
            events.push({step:'jump',state:window.__chonkJeu.etat()});
          }
          requestAnimationFrame(step);
        };
        let frames=0;
        key('ArrowRight',true);
        step();
      }),{target,plan});
      const last=events.at(-1);
      const {image,...entry}=last;
      log.push(...events.slice(0,-1),entry);
      if (last.state.ecran==='evolution') {
        entry.file='evolution.png';
        writeFileSync(join(dir,entry.file),Buffer.from(image.split(',')[1],'base64'));
      }
      return last.state;
    };
    const near=await drive(course.fin-42,jumps);
    if (near.ecran!=='jeu' || near.vies!==3 || near.x<course.fin-42) throw Error('Course interrupted. Inspect '+journal);
    await record('radio',true);
    const end=await drive(course.fin+1,[]);
    if (end.ecran!=='evolution' || end.x<course.fin-9 || end.id!==course.id || end.vies!==3 || errors.length)
      throw Error('Clean first radio not confirmed. Inspect '+journal);
    return {radio:true,x:end.x,points:end.points,lives:end.vies,journal};
  } catch (error) {
    errors.push(error.message);
    throw error;
  } finally {
    writeFileSync(journal,JSON.stringify({course,log,errors},null,2));
    await browser?.close();
    server.close();
  }
}
