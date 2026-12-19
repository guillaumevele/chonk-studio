import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {design,examples,prepare} from '../studio/design.js'
import {direct,propose} from '../studio/direction.js'
import {html} from '../studio/export.js'

test('Radio | every generated reply is complete and fits at 320 and 390 px in French and English',async()=>{
  const base=direct(examples[0],propose('Un récif à marée basse',examples[0].worlds.length,1445),{name:'Milo'})
  const game=prepare(design.parse({...base,oneButton:true})).game
  const longest='W'.repeat(22)
  const stress=prepare(design.parse({...base,heroName:longest,direction:{...base.direction,theme:longest},
    worlds:base.worlds.map(w=>({...w,name:longest}))})).game
  // Feed every generated line through the exported player's actual Next control.
  // This includes conditional replies without requiring a victory in each scene.
  const lines=[game,stress].flatMap(g=>g.book.flatMap(scene=>scene.nodes.flatMap(n=>n.lines)))
  const first={id:'first',lines}
  const book=[{...game.book[0],nodes:[first]},...game.book.slice(1)]
  const path=join(mkdtempSync(join(tmpdir(),'radio-fit-')),'game.html')
  writeFileSync(path,html({...game,book}))
  const browser=await chromium.launch({channel:'chrome'})
  try{
    for(const [language,locale] of ['fr','en'].entries()){
      const page=await browser.newPage({offline:true,viewport:{width:320,height:844},locale})
      await page.addInitScript(()=>{
        const raf=window.requestAnimationFrame
        window.requestAnimationFrame=fn=>fn.name==='image'?(window.frame=fn,0):raf(fn)
      })
      await page.goto(pathToFileURL(path).href+'#flat')
      await page.waitForFunction(()=>window.consoleGame&&window.frame)
      await page.evaluate(()=>window.frame(100))
      await page.keyboard.press('Space')
      for(const width of [320,390]){
        await page.setViewportSize({width,height:844})
        await page.keyboard.press('t')
        const measured=await page.locator('#radio').evaluate((panel,count)=>{
          const rows=[]
          for(let i=0;i<count;i++){
            const line=panel.querySelector('#line'),bounds=panel.getBoundingClientRect()
            const range=document.createRange()
            range.selectNodeContents(line)
            rows.push({
              text:line.textContent,
              fits:[panel,...panel.querySelectorAll('span,b,small')].every(el=>
                el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight&&
                getComputedStyle(el).textOverflow!=='ellipsis'&&getComputedStyle(el).webkitLineClamp==='none'),
              inside:bounds.left>=0&&bounds.right<=innerWidth&&bounds.top>=0&&bounds.bottom<=innerHeight&&
                [...range.getClientRects()].every(r=>r.left>=bounds.left&&r.right<=bounds.right&&r.top>=bounds.top&&r.bottom<=bounds.bottom)
            })
            panel.click()
          }
          return rows
        },lines.length)
        for(const [i,row] of measured.entries()){
          const label=locale+' '+width+'px '+lines[i][language]
          assert.equal(row.text,lines[i][language],label)
          assert(row.fits&&row.inside,label)
        }
        assert.equal(await page.evaluate(()=>consoleGame.etat().jeu.mode),'play')
      }
      await page.close()
    }
  }finally{await browser.close()}
})
