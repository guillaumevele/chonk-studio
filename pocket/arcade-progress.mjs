import assert from 'node:assert/strict';
import {calendar,tour,cleared} from './arcade/daily.js';
import {make,names,run,midnight} from './arcade/play.js';

function takeCarp(level,early){
  const g=make('claw',{level,seed:37,lang:'fr'});
  let decision=false;
  for(let i=0;i<3600&&!g.read().over;i++){
    const o=g.read();
    if(o.stage===2&&o.cashReady)decision=true;
    if(decision&&(early?o.cashReady:o.carpReady)){
      run(g,false);
      assert.equal(g.read().remaining,o.remaining-1);
      return g.read()
    }
    run(g,o.stage===2&&o.strikes===0?true:g.bot())
  }
  assert.fail('No jade carp choice at level '+level)
}

export function checkArcade(days=12){
  for(const level of [1,2,3]){
    // One release wins the opening. On the next shot the player must aim.
    const options={level,seed:37,lang:'fr'};
    const gold=make('bank',{...options,cushion:'gold'}),classic=make('bank',options);
    const shoot=g=>{for(let k=0;k<91;k++)g.step(false)};
    for(const g of [classic,gold]){g.step(true);shoot(g);assert.equal(g.read().crowns,1)}
    assert(gold.read().gate>=0);
    assert.deepEqual(gold.read().gems,classic.read().gems);
    const start=gold.read().gate;
    let ticks=0;
    while(++ticks<=210){
      gold.step(true);
      assert.equal(gold.read().gate,start);
      if(gold.read().onCrown)break;
    }
    assert(ticks<=210);
    const plan=gold.forecast();
    assert.equal(plan.banks[0].id,start);assert(!plan.dead);
    assert(plan.takes.some(t=>t.crown));
    const prior=gold.read().score;
    for(let i=0;i<[0,16,9,3][level];i++){
      gold.step(true);assert.deepEqual(gold.forecast(),plan)
    }
    shoot(gold);
    assert.equal(gold.read().score,prior+plan.points);
    assert(cleared('bank',gold.read()));
    if(level===1){
      const simple=make('bank',{...options,cushion:'gold'});
      for(let i=0;i<2;i++){simple.step(true);shoot(simple)}
      classic.step(true);shoot(classic);
      assert.equal(simple.read().crowns,1);
      assert.equal(classic.read().crowns,2)
    }
    const sold=takeCarp(level,true),fed=takeCarp(level,false);
    assert.equal(sold.strikes,1);
    assert.equal(fed.strikes,0);
    assert.equal(sold.score-fed.score,50);
  }
  let died=0,projections=0,protectedRuns=0,meal=0,legs=0,repairs=0,rescues=0;
  for(let day=0;day<days;day++)for(const level of [1,2,3]){
    const date=new Date(2026,11,22+day),seed=calendar(date);
    const fresh=tour(seed,level,'{');
    assert.equal(fresh.current(),'ray');
    assert(!fresh.finish('claw',{bonuses:1,stage:2,score:400}));
    let saved,sum=0;
    for(const id of names){
      const record=tour(seed,level,saved);
      assert.equal(record.current(),id);
      assert.equal(record.points(),sum);
      const g=make(id,{seed,level,lang:'fr'});
      for(let ticks=0;ticks<4800;ticks++){
        run(g,g.bot());
        if(cleared(id,g.read())||g.read().over)break;
      }
      const o=g.read();
      assert(record.finish(id,o),JSON.stringify({seed,level,id,o}));
      assert(!record.finish(id,o),'Duplicate points');
      sum+=o.score;
      assert.equal(sum,record.points());
      saved=record.serialize();
      const tomorrow=calendar(new Date(2026,11,23+day));
      assert.equal(tour(tomorrow,level,saved).points(),0);
      assert.equal(tour(seed,level%3+1,saved).points(),0);
      if(id==='ray'){
        assert(o.shield);
        let hit=false;
        for(let i=0;i<800&&!g.read().over;i++){
          g.step(true);
          const x=g.read();
          if(x.saves){
            hit=true;
            assert.equal(x.shield,false);
            assert.equal(x.saves,1);
            assert.equal(x.stars,o.stars);
            assert.equal(x.score,o.score);
            assert.equal(x.passed,o.passed);
          }
        }
        assert(hit&&g.read().over);protectedRuns++;
      }
      if(id==='claw'){
        for(let i=0;i<2600&&!g.read().fed&&!g.read().over;i++)g.step(g.bot());
        if(g.read().fed)meal++;
      }
      legs++;
    }
    const replay=tour(seed,level,saved);
    assert.equal(replay.current(),'ray');
    assert.equal(replay.points(),0);
    assert.equal(replay.best(),sum);
    for(const wrong of [[],[5,5,5],[0],[-1],[0.2],['12']]){
      assert.equal(tour(seed,level,JSON.stringify({day:seed,level,scores:wrong,best:0})).index(),0);
    }
    const post=make('fox',{seed,level,lang:'en'});
    for(let n=0;n<1500&&!cleared('fox',post.read());n++)post.step(post.bot());
    const done=post.read(),order=tour(seed,level,null,midnight);
    assert(order.finish('fox',done),JSON.stringify({seed,level,done}));
    assert.equal(tour(seed,level,order.serialize(),midnight).current(),'bank');
    assert.equal(done.perfect,5);
    assert(done.pass);
    for(let n=0;n<2;n++){
      post.step(true);
      for(let f=0;f<120;f++)post.step(false);
      assert.equal(post.read().score,done.score);
      assert.equal(post.read().passed,5);
      assert.equal(post.read().saves,1);
      assert.equal(post.read().pass,false);
      assert.equal(post.read().over,n===1);
    }
    rescues++;
    const bank=make('bank',{seed,level,lang:'en'});
    for(let i=0;i<16&&!bank.read().over;i++){
      const before=bank.read();
      for(let j=0;j<=((day+7)*(i+3))%210;j++)bank.step(true);
      const p=bank.forecast();
      assert.deepEqual(p,bank.forecast());
      for(let j=0;j<=90;j++)bank.step(false);
      const after=bank.read();
      const rails=before.rails.slice();
      for(const [index,bounce] of p.banks.entries()){
        const {id,wear,repair}=bounce;
        assert.equal(rails[id],wear);
        if(repair){
          assert(index===0&&wear<3);
          assert(p.takes.some(gem=>gem.repair));
          rails[id]=Math.max(0,wear-1);
          repairs++;
        }else rails[id]=Math.min(3,wear+1);
      }
      assert.deepEqual(after.rails,rails);
      assert.equal(after.repairs-before.repairs,p.banks.filter(x=>x.repair).length);
      assert.equal(after.over,p.dead);
      assert.equal(after.score-before.score,p.points);
      assert.equal(after.crowns-before.crowns,p.takes.filter(x=>x.crown).length);
      assert(Math.abs(after.x-p.end.x)<1e-5&&Math.abs(after.y-p.end.y)<1e-5);
      projections++;if(after.over)died++;
    }
  }
  assert(meal>0&&died>0&&repairs>0);
  console.log(rescues,'postal routes with glider then loss,',repairs,'protected rail contacts');
  console.log('Daily',days,'dates x 3 levels,',legs,'legs. Shields',protectedRuns,'carp',meal,'predictions',projections,'including losing shots',died)
}
