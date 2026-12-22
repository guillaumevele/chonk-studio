import assert from 'node:assert/strict';
import {leaderboard,scoreVol} from './worlds/podium.js';

const data=new Map(),storage=()=>({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)});
const race={id:'race',difficulty:2},flight={id:'soar',difficulty:1},village={id:'village',difficulty:3};
const board=leaderboard('A',storage);
const drive=age=>({status:'won',age,time:age+10});
assert.equal(board.record(race,0,{status:'lost',age:60}),undefined);
assert.deepEqual(board.record(race,0,drive(63.48)),{name:'Invité',value:6348});
board.name('  Léo  \n V ');
board.record(race,0,drive(60));
board.name('LÉO V');
board.record(race,0,drive(61));
assert.deepEqual(board.top(race,0,2),[{name:'Léo V',value:6000},{name:'Invité',value:6348}]);
board.record(race,0,drive(59));
assert.equal(board.top(race,0,2)[0].value,5900);
assert.deepEqual(board.top(race,0,1),[]);
assert.deepEqual(board.top(race,1,2),[]);
assert.deepEqual(leaderboard('B',storage).top(race,0,2),[]);
assert.equal(leaderboard('A',storage).player(),'LÉO V');
assert.equal(board.record(village,1,drive(67)).value,7700);
assert.equal(scoreVol({time:60,misses:1,loops:3}),3100);
assert.equal(scoreVol({time:60,misses:1,loops:8}),3100);
assert.equal(scoreVol({time:500,misses:7}),0);
for(let i=0;i<14;i++){
  board.name('Pilote '+i);
  board.record(flight,0,{status:'won',time:200-i});
}
const pilots=board.top(flight,0,1);
assert.equal(pilots.length,10);
assert.equal(pilots[0].name,'Pilote 13');
assert.equal(pilots.at(-1).name,'Pilote 4');
for(const broken of ['oops','null','{}','[null,{"name":1},{"name":"Joe","value":-1}]']){
  data.set('pocket.scores.v1.A.0.race.2',broken);
  assert.deepEqual(board.top(race,0,2),[]);
}
const blocked=leaderboard('denied',()=>{throw Error('Storage unavailable')});
blocked.name('Une  étoile');
blocked.record(race,0,drive(62.5));
assert.equal(blocked.temporary,true);
assert.deepEqual(blocked.top(race,0,2),[{name:'Une étoile',value:6250}]);
console.log('Podium OK · scores, tris, niveaux, pseudos, cartouches, stockage corrompu et refusé.');

if(process.argv.includes('--browser')){
  const {chromium}=await import('playwright');
  const {readFileSync}=await import('node:fs');
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--mute-audio']});
  try{
    for(const [width,height] of [[320,568],[844,390],[960,600]]){
      const p=await browser.newPage({offline:true,viewport:{width,height}});
      const errors=[];p.on('pageerror',err=>errors.push(err.message));
      const css=readFileSync(new URL('worlds/screen.html',import.meta.url),'utf8').split('<style>')[1].split('</style>')[0];
      await p.setContent('<style>'+css+'</style><button id="records">Défis</button><button id="scores">Classement</button>');
      const code=readFileSync(new URL('worlds/podium.js',import.meta.url),'utf8');
      await p.addScriptTag({type:'module',content:code + '\n'+
        'window.keys=[]; window.game={id:"race",difficulty:2}; window.panel=podium({key:"test",el:id=>document.getElementById(id),reset(){},select(n){game.difficulty=n;panel.cover(game,0)}});panel.cover(game,0);window.addEventListener("keydown",e=>keys.push(e.code));'});
      await p.waitForFunction(()=>window.panel);
      await p.click('#records');
      await p.focus('#nickname');
      await p.keyboard.type('Alex WASD');
      await p.click('#podium [role=group] button:last-child');
      assert.deepEqual(await p.locator('#podium [role=group] button').evaluateAll(nodes=>
        nodes.map(n=>getComputedStyle(n).backgroundColor==='rgb(255, 218, 116)')),[false,false,true],
        'Only the chosen level may be highlighted from the first rendered frame');
      await p.press('#nickname','Enter');
      assert.deepEqual(await p.evaluate(()=>[game.difficulty,panel.active(),keys]),[3,false,[]]);
      await p.evaluate(()=>panel.finish(game,0,{status:'won',age:63.47}));
      await p.click('#scores');
      assert.equal(await p.textContent('#podium li span'),'Alex WASD');
      assert.equal(await p.textContent('#podium li strong'),'1:03,47');
      await p.keyboard.press('Escape');
      assert.equal(await p.evaluate(()=>panel.active()),false);
      await p.click('#records');
      await p.fill('#nickname','<img src=x>');
      await p.press('#nickname','Enter');
      await p.evaluate(()=>panel.finish(game,0,{status:'won',age:66}));
      await p.click('#records');
      assert.equal(await p.locator('#podium img').count(),0);
      assert.equal(await p.locator('#podium li').count(),2);
      assert(await p.locator('#podium').evaluate(d=>d.scrollWidth<=d.clientWidth));
      await p.click('#boardClose');
      assert.deepEqual(errors,[]);
      console.log(width,'OK · clavier, pseudo, classement, changement de niveau, fermeture');
      await p.close();
    }
  }finally{await browser.close()}
}
