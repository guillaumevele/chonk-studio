import assert from 'node:assert/strict';
for(const id of process.argv.slice(2)){
 const m=await import('./worlds/'+id+'.js');
 let count=0,t=0,bad=0;
 for(const seed of [m.template.seed,1,113,307,5557,2147483647])for(let difficulty=1;difficulty<=3;difficulty++)for(const alternate of [false,true])for(const lag of [0,1]){
  const c={id,...m.template,seed,difficulty,trait:['agile','steady','swift'][difficulty-1]};
  const s=m.create(c);
  let f=0;
  for(;f<10800&&s.status==='playing';f++){
    const u=lag&&(f+22)%113<4?{}:m.solve(s,c,alternate);
    m.step(s,{x:u.x||0,y:u.y||0,a:!!u.a,b:!!u.b},c);
  }
  count++;t+=f;
  if(s.status!=='won'||s.stage!==3||s.fin!==(alternate?'alt':'main')){
   if(bad++<3)console.log(id,'échec',seed,difficulty,alternate,lag,s.stage,s.mode,s.fin,f,m.hud(s,c));
  }
 }
 console.log(id,count,'testés',bad,'échecs',Math.round(t/(count*60)),'s du pilote en moyenne');
 if(bad)process.exitCode=1;
}
