import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {readFileSync as read} from 'node:fs'
import {html} from '../studio/export.js'
import {design,prepare} from '../studio/design.js'

test('Portrait | default offline screen and non-overlapping touch controls at 320 and 390',async()=>{
  const base=design.parse(JSON.parse(read(new URL('../examples/pulse.json',import.meta.url))))
  const {game}=prepare({...base,skin:{...base.skin,form:'large'}})
  const browser=await chromium.launch({channel:'chrome'})
  try{
    for(const width of [390,320]){
      const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,locale:'fr-FR'})
      await page.route('http://game.local/',r=>r.fulfill({contentType:'text/html',body:html(game)}))
      await page.goto('http://game.local/')
      await page.waitForFunction(()=>window.consoleGame)
      const metrics=await page.evaluate(()=>{
        const rect=el=>el.getBoundingClientRect().toJSON()
        return {view:consoleGame.etat().vue,screen:rect(document.querySelector('.machine canvas')),
          controls:[...document.querySelectorAll('.machine [data-k],#strike,nav button')].filter(e=>!e.hidden).map(rect),
          width:document.documentElement.scrollWidth,help:document.querySelector('#help').textContent}
      })
      console.log(width,metrics.view,metrics.screen.width,metrics.controls.map(b=>[b.width,b.height]))
      assert.equal(metrics.view,'plat')
      assert.equal(metrics.width,width)
      assert.match(metrics.help,/Flèches/)
      assert(metrics.screen.width>=(width===390?300:288))
      assert(metrics.controls.length>=9)
      for(const [i,b] of metrics.controls.entries()){
        assert(b.width>=44&&b.height>=44&&b.left>=0&&b.right<=width&&b.bottom<=844)
        for(const a of metrics.controls.slice(0,i))
          assert(a.bottom<=b.top||a.top>=b.bottom||a.right<=b.left||a.left>=b.right)
      }
      await page.locator('[data-k=start]').tap()
      await page.waitForFunction(()=>consoleGame.etat().jeu.mode==='play')
      await page.close()
    }
  }finally{await browser.close()}
})
