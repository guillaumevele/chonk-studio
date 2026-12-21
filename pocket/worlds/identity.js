export function identityOf(config,engine=1,stopEdition=2){
  const courses=config.games.map(({id,seed,difficulty,trait,rules,routes,saga,stop,carry})=>({
    episode:saga?[saga.biome,saga.workbench,saga.rival.style,...saga.friends.map(f=>[f.gift,f.helpButton||'A',f.affinity])]:undefined,
    carry,stop:stop?[stop.variant||'courier',stop.biome,stopEdition,...(stopEdition===1?[]:[stop.weather||'showers'])]:undefined,id,seed,difficulty,trait,rules:rules||{},routes:routes.map(({to,gift,when})=>when?[to,gift,when]:[to,gift])
  }));
  const identity=JSON.stringify({project:config.projectId||config.name,mode:config.mode,engine,codec:1,courses});
  return identity;
}
