import {build} from 'esbuild';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {compile} from './worlds/catalog.js';
import {render} from './worlds/render.js';
const root=dirname(fileURLToPath(import.meta.url));
const directory=resolve(root,process.argv[2]||'.');
const html=await render(compile({mode:'library',name:'Pocket Studio',missions:['soar','bloom','forge','crossing','escale','village','swim','pulse','brawl','race','watch'].map(id=>({id}))}));
const packed=await build({absWorkingDir:root,entryPoints:['worlds/studio.js'],bundle:true,format:'iife',platform:'browser',minify:true,target:'es2022',write:false,legalComments:'inline'});
const js=packed.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const game=JSON.stringify(html).replaceAll('<','\\u003c');
const marker=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const page=read(join(root,'worlds/studio.html'),'utf8')
  .replace('<!--logo-->',()=>read(join(root,'console/p.svg'),'utf8'))
  .replace('/*fonts*/',()=>marker(html,'@font-face','*{box-sizing:'))
  .replace('<!--scripts-->',()=>'<script>const blankGame='+game+';'+js+'</script>');
write(join(directory,'Pocket-Studio.html'),page);
console.log('Atelier autonome',page.length);
