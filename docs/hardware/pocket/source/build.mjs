import {createRequire} from 'node:module'
import {readdirSync,readFileSync as read,writeFileSync as write,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const here=fileURLToPath(new URL('.',import.meta.url))
const at=name=>resolve(here,name)
const dir=existsSync(at('hardware/face.stl'))?at('hardware'):at('..')
// From the extracted kit, run npm ci in pocket, then
// node hardware/pocket/source/build.mjs from the kit root.
// In the repository, docs/hardware/pocket sits one level deeper.
const deps=[resolve(dir,'../../pocket/node_modules'),resolve(dir,'../../../pocket/node_modules')].find(existsSync)??resolve(dir,'../../pocket/node_modules')
const local=createRequire(existsSync(deps)?resolve(deps,'..','package.json'):import.meta.url)
const {build}=local('esbuild')
const text=f=>read(f,'utf8')
const stls=Object.fromEntries(['face','chassis','cross','button','pixel','grille','stand'].map(n=>[n,read(resolve(dir,n+'.stl'),'base64')]))
const screens=Object.fromEntries(readdirSync(at('screens')).filter(f=>f.endsWith('.webp')).map(f=>[f.slice(0,-5),read(at('screens/'+f),'base64')]))
const font=read(local.resolve('@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2'),'base64')
const s=await build({entryPoints:[at('model.mjs')],nodePaths:[deps],platform:'browser',format:'iife',target:'es2020',bundle:true,minify:true,write:false,legalComments:'inline',define:{STLS:JSON.stringify(stls),SCREENS:JSON.stringify(screens)}})
const license=text(resolve(local.resolve('@fontsource-variable/dm-sans/package.json'),'../LICENSE'))+'\n'+text(resolve(local.resolve('three'),'../../LICENSE'))
write(resolve(dir,'assembly.html'),text(at('panel.html')).replace('FONT14',()=>font).replace('MAIN14',()=>'/*'+license+'*/\n'+s.outputFiles[0].text.replaceAll('</script','<\\/script')))

// The shell designer carries the same artwork and the same game pictures.
const page=resolve(dir,'index.html'),artwork=text(at('shells.mjs')).replace(/^export /gm,'')
const fill=(html,name,body)=>{const a=`/*${name}*/`,b=`/*end ${name}*/`,i=html.indexOf(a),j=html.indexOf(b);if(i<0||j<i)throw Error('index.html: '+name);return html.slice(0,i+a.length)+'\n'+body+'\n'+html.slice(j)}
write(page,fill(fill(text(page),'shells',artwork),'screens','const pictures='+JSON.stringify(screens)))
