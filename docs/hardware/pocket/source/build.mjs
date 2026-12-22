import {createRequire} from 'node:module'
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const here=fileURLToPath(new URL('.',import.meta.url))
const at=name=>resolve(here,name)
const dir=existsSync(at('hardware/face.stl'))?at('hardware'):at('..')
// From the extracted kit, run npm ci in pocket, then
// node hardware/pocket/source/build.mjs from the kit root.
const deps=resolve(dir,'../../pocket/node_modules')
const local=createRequire(existsSync(deps)?resolve(deps,'..','package.json'):import.meta.url)
const {build}=local('esbuild')
const text=f=>read(f,'utf8')
const stls=Object.fromEntries(['face','chassis','cross','button','pixel','grille','stand'].map(n=>[n,read(resolve(dir,n+'.stl'),'base64')]))
const font=read(local.resolve('@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2'),'base64')
const s=await build({entryPoints:[at('model.mjs')],nodePaths:[deps],platform:'browser',format:'iife',target:'es2020',bundle:true,minify:true,write:false,legalComments:'inline',define:{STLS:JSON.stringify(stls),SCREEN:JSON.stringify('data:image/webp;base64,'+read(at('screen.webp'),'base64'))}})
const license=text(resolve(local.resolve('@fontsource-variable/dm-sans/package.json'),'../LICENSE'))+'\n'+text(resolve(local.resolve('three'),'../../LICENSE'))
write(resolve(dir,'assembly.html'),text(at('panel.html')).replace('FONT14',()=>font).replace('MAIN14',()=>'/*'+license+'*/\n'+s.outputFiles[0].text.replaceAll('</script','<\\/script')))
