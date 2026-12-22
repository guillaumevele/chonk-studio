import {chromium} from 'playwright';
import {make,run,list} from './arcade/play.js';
import {cleared} from './arcade/daily.js';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

// Generate input durations outside the page, then interact only with its controls.
export async function playRelay(dir,mode='trio',file=mode==='trio'?'arcade':'midnight',options={}){
  const names=list(mode);
  const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--mute-audio']});
  try{
    const browserLog=[];
    for(const lang of ['fr','en']){
      const touch=lang==='fr';
      const context=await b.newContext({offline:true,viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch});
      const p=await context.newPage();
      p.on('pageerror',e=>browserLog.push(String(e)));
      p.on('request',req=>{if(/^https?:/.test(req.url()))browserLog.push(req.url())});
      await p.addInitScript(()=>{
        let q=[],t=100;
        window.requestAnimationFrame=f=>q.push(f);
        window.advance=n=>{
          do{
            const s=Math.min(n,5);n-=s;t+=s*1000/60+.00001;
            for(const f of q.splice(0))f(t)
          }while(n>0)
        };
        const Original=Date;
        window.Date=class extends Original{
          constructor(...args){if(args.length)super(...args);else super(2026,11,window.nextDay?23:22,12)}
        }
      });
      const cd=await p.context().newCDPSession(p);
      const el=id=>p.locator('#'+id),txt=id=>el(id).textContent();
      const state=()=>el('machine').getAttribute('data-state');
      const frames=n=>p.evaluate(n=>window.advance(n),n);
      async function point(type,x,y){
        if(touch)return cd.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'||type==='Cancel'?[]:[{x,y}]});
        if(type!=='End')await p.mouse.move(x,y);
        if(type==='Start')await p.mouse.down();
        if(type==='End')await p.mouse.up()
      }
      async function click(id){
        const r=await el(id).boundingBox();assert(r,id);
        await point('Start',r.x+r.width/2,r.y+r.height/2);
        await point('End');await frames(0)
      }
      await p.goto(pathToFileURL(resolve(dir,file+'-'+lang+'.html')).href);await frames(0);
      if(touch){
        await click('claw');
        const r=await el('pad').boundingBox();
        await point('Start',r.x+35,r.y+11);await frames(0);await frames(31);await point('Cancel');
        assert.equal(await state(),'paused');await click('resume');await frames(150);
        assert.equal(await txt('score'),'0');assert.equal(await state(),'playing');
        await point('Start',r.x+35,r.y+11);await frames(0);await frames(1);await point('End');await frames(4);
        assert.equal(await txt('score'),'10');
      }
      const key=mode==='trio'?'pocket.arcade.relay.2.1':options.cushion==='gold'?'pocket.arcade.midnight.gold.1.1':'pocket.arcade.midnight.1.1';
      // A paused V11 relay is still readable by V11, never spliced into a new run.
      const legacy=options.cushion==='gold'?'pocket.arcade.midnight.1.1':'pocket.arcade.relay.1.1';
      const old=JSON.stringify({day:20261222,level:1,scores:[590,900],best:70000});
      await p.evaluate(([k,v])=>localStorage.setItem(k,v),[legacy,old]);
      const settled=()=>p.waitForFunction(()=>document.querySelector('#machine').dataset.state==='clear'&&!document.querySelector('#resume').disabled,undefined,{polling:10});
      async function win(id,useButton=false){
        const g=make(id,{seed:20261222,level:1,lang,...options});
        assert.equal(await el(id).getAttribute('aria-pressed'),'true');
        assert.equal(await state(),'ready');
        // Exercise the generated cartridge rather than editing game state.
        const r=await el('pad').boundingBox();
        const arena=await el('field').boundingBox();
        let pressed=false,first=true,n=0;
        for(let i=0;i<3200&&!cleared(id,g.read());i++){
          const button=useButton&&id==='bank';
          const a=button?!g.read().frame&&!g.read().onCrown:g.bot(),h=typeof a==='boolean'?a:a.held;
          if(h!==pressed){
            if(n)await frames(n);n=0;
            if(id==='bank'&&!button){
              const pt=a.pointer;
              if(h){
                const x=u=>arena.x+u*arena.width/800,y=v=>arena.y+v*arena.height/600;
                await point('Start',x(pt.startX),y(pt.startY));
                await point('Move',x(pt.x),y(pt.y))
              }else await point('End')
            }else if(touch)await point(h?'Start':'End',r.x+r.width/2,r.y+10);
            else await p.keyboard[h?'down':'up']('Space');
            if(first){await frames(0);first=false}
            pressed=h
          }
          n++;run(g,a)
        }
        await frames(n);
        if(pressed){if(touch)await point('End');else await p.keyboard.up('Space')}
        return g.read().score;
      }
      async function chord(expected){
        await p.evaluate(()=>{
          const buttons=Array.from({length:10},(_,i)=>({pressed:i===0||i===9}));
          Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{connected:true,buttons}]});
          window.advance(2);
          buttons[9].pressed=false;
          window.advance(2);
          buttons[0].pressed=false;
          window.advance(2);
          delete navigator.getGamepads
        });
        assert.equal(await state(),expected,'Menu + Action');
      }
      const sky=()=>el('field').evaluate(canvas=>{
        const r=canvas.width/800;
        const data=canvas.getContext('2d').getImageData(245*r,15*r,250*r,138*r).data;
        return data.reduce((s,n)=>s+n,0)
      });
      await click('daily');let total=0;
      assert.equal(await el(names[0]).getAttribute('aria-pressed'),'true','stale relay resumed');
      const before=await sky();
      for(const id of names){
        const score=await win(id,options.cushion==='gold');
        await settled();
        total+=score;
        const saved=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
        console.log(lang,id,await state(),await txt('score'),await txt('caption'),saved);
        assert.equal(await state(),'clear');
        assert.equal(await txt('score'),String(score));
        assert.equal(await el('overlay').locator('h2').textContent(),total+' pts');
        assert.equal(await el('restart').isDisabled(),true);
        await p.keyboard.press('r');assert.equal(await state(),'clear');
        if(id===names[0]){
          assert.equal(saved.scores.length,1);
          const startingSky=await sky();
          await frames(76);
          if(id==='ray')assert.notEqual(await sky(),startingSky,'the final stars never arrived');
          else assert.equal(await sky(),startingSky,'roof keeps moving after win');
          assert.equal(await txt('score'),String(score),'scored after the win');
          assert.equal(await state(),'clear');
          await chord('ready');
          assert.equal(await el('bank').getAttribute('aria-pressed'),'true');
          await chord('paused');
          await p.reload();await frames(0);await click('daily')
        }else{
          if(id==='claw'){
            assert.equal(saved.best,total);assert.deepEqual(saved.scores,[]);
            assert.equal(await el('download').isVisible(),mode==='midnight');
            if(mode==='midnight'){
              const alt=await el('letter').getAttribute('aria-label');
              assert(alt.includes(total+' pts'));
              if(options.recipient)assert(alt.includes(options.recipient));
              const dl=p.waitForEvent('download',{timeout:5000});
              await click('download');
              const exportFile=await dl;
              assert.equal(exportFile.suggestedFilename(),'Pocket-20261222-1.png');
              assert.equal(await exportFile.failure(),null);
              const png=(await import('node:fs')).readFileSync(await exportFile.path());
              assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');
              assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),720);
              assert.equal(await state(),'clear');
              // Check the exported pixels, including the illustration and the written reply.
              const coverage=await el('letter').evaluate(async(canvas,encoded)=>{
                const img=new Image();img.src='data:image/png;base64,'+encoded;await img.decode();
                const check=document.createElement('canvas');check.width=1200;check.height=720;
                const c=check.getContext('2d');c.drawImage(img,0,0);
                const pix=c.getImageData(0,0,1200,720).data;
                const original=canvas.getContext('2d').getImageData(0,0,1200,720).data;
                let dark=0,light=0,ink=0,paper=0;
                for(let y=48;y<670;y+=3)for(let x=45;x<1150;x+=3){
                  const i=(y*1200+x)*4;
                  if(pix[i+3]!==255||pix[i]!==original[i]||pix[i+1]!==original[i+1]||pix[i+2]!==original[i+2])return null;
                  if(x<580){if(pix[i]<105)dark++;if(pix[i]>226)light++}
                  if(x>645&&y>326&&y<456){if(pix[i]<120)ink++;if(pix[i]>220)paper++}
                }
                return {dark,light,ink,paper}
              },png.toString('base64'));
              assert(coverage&&coverage.dark>1000&&coverage.light>1000&&coverage.ink>70&&coverage.paper>1000,JSON.stringify(coverage));
              console.log(lang,'card pixels verified',coverage);
              if(process.env.POCKET_EVIDENCE){
                await exportFile.saveAs(resolve(process.env.POCKET_EVIDENCE,'card-'+lang+'.png'));
                const initial=p.viewportSize();
                for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1280,720]]){
                  await p.setViewportSize({width,height});
                  await frames(2);
                  const f=await el('letter').boundingBox(),a=await el('actions').boundingBox();
                  assert(f.y+f.height<=a.y+1&&a.y+a.height<=height+1&&a.x+a.width<=width+1);
                  await p.screenshot({path:resolve(process.env.POCKET_EVIDENCE,'complete-'+lang+'-'+width+'.png')})
                }
                await p.setViewportSize(initial)
              }
            }
          }
          await click('resume')
        }
      }
      assert.equal(await el('daily').getAttribute('aria-pressed'),'false');
      assert(!await el('letter').isVisible());
      // A stale tab must never replace a newer completed run on the same origin.
      const other=await p.context().newPage();
      await other.goto(p.url());
      const write=s=>other.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify(s)),[key,s]);
      const first={day:20261222,level:1,scores:[407],best:total};
      await write(first);
      await p.reload();await frames(0);
      await click('daily');assert.equal(await state(),'ready');
      const final={...first,scores:[],best:total+5};
      const locked=await other.evaluate(k=>new Promise(start=>{
        if(!navigator.locks){start(false);return}
        navigator.locks.request(k,()=>new Promise(release=>{window.unlock=release;start(true)}))
      }),key);
      if(!locked)await write(final);
      await p.bringToFront();
      await win('bank');
      assert.equal(await state(),'clear');
      if(locked){
        assert(await el('resume').isDisabled());
        await write(final);
        // Storage reaches other tabs a moment later, sometimes after the lock on a busy machine.
        await p.waitForFunction(([k,v])=>localStorage.getItem(k)===v,[key,JSON.stringify(final)],{polling:10});
        await other.evaluate(()=>window.unlock());
      }
      await settled();
      await other.close();
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),legacy),old);
      console.log(lang,'concurrent save, lock held by competing tab',locked);
      assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),final);
      await click('resume');
      assert.equal(await el(names[0]).getAttribute('aria-pressed'),'true');
      const stars=await p.evaluate(()=>Number(localStorage.getItem('pocket.arcade.day.1.ray.1.20261222.sky')));
      if(mode==='trio'){
        assert(stars>=6);
        assert.notEqual(await sky(),before,'best constellation missing on replay');
      }else assert.equal(stars,0);
      console.log(lang,mode,'other tab best preserved, gamepad chord consumed, prior stars',stars);
      await click('daily');
      await p.evaluate(()=>{window.nextDay=true});
      await click('daily');assert.equal(await el(names[0]).getAttribute('aria-pressed'),'true');
      await click('daily');assert.equal(await txt('dailyCount'),'');
      console.log(lang,'3 legs, stored resume, final score and next day OK');
      await context.close()
    }
    assert.deepEqual(browserLog,[]);
  }finally{await b.close()}
}
