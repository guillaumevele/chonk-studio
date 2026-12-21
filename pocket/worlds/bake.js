// Only requested pixel episodes need a browser, at export time, never on a server.
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {join,basename} from 'node:path';
import {variants} from './prove.js';
import {cast} from './cast.js';

export async function duelPlugin(config,dir){
  const list=new Map();
  for(const [i,c] of config.games.entries()){
    if(c.saga?.duelStyle!=='pixel')continue;
    const medals=config.mode==='campaign'&&i>0?variants(config,i):[null];
    for(const medal of medals)for(const part of cast(c,medal))list.set(JSON.stringify(part),part);
  }
  const opts={headless:true,chromiumSandbox:process.platform==='darwin',
    args:['--mute-audio','--disable-accelerated-2d-canvas','--use-angle=swiftshader','--enable-unsafe-swiftshader']};
  const bundle=await build({entryPoints:[join(dir,'sprites.js')],platform:'browser',format:'iife',globalName:'Frames',bundle:true,write:false,minify:true});
  const browser=await chromium.launch({...opts,channel:'chrome'}).catch(()=>chromium.launch(opts))
    .catch(()=>{throw Error('Export pixel indisponible. Installer Chrome ou Chromium localement, ou choisir duelStyle "3d".')});
  try{
    const page=await browser.newPage({serviceWorkers:'block'});
    await page.context().setOffline(true);
    await page.addScriptTag({content:bundle.outputFiles[0].text});
    const rows=await page.evaluate(parts=>Frames.battleSheets(parts),[...list.values()]);
    const sheets=Object.fromEntries([...list.keys()].map((key,i)=>[key,rows[i]]));
    // Keep art out of the editable episode, proof, and save identity. In a mixed
    // anthology the pixel compositor delegates unchanged episodes to the 3D arena.
    return {define:{POCKET_CAST:JSON.stringify(sheets)},plugins:[{
      name:'battle-stage',setup(builder){
        builder.onResolve({filter:/^\.\/arena\.js$/},args=>
          basename(args.importer)==='scene-rpg.js'?{path:join(dir,'duel-pixels.js')}:undefined);
      }
    }]};
  }finally{await browser.close()}
}
