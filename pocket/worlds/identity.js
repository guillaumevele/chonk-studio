export function identityOf(config,engine=1,stopEdition=2,raceEdition=2,pulseEdition=2,villageEdition=2){
  // The garden moved off the main road: older inputs walk on another map.
  const hamlet=stopEdition===1?1:villageEdition;
  const courses=config.games.map(({id,seed,difficulty,trait,rules,routes,saga,stop,carry})=>({
    episode:saga?[saga.biome,saga.workbench,saga.rival.style,...saga.friends.map(f=>[f.gift,f.helpButton||'A',f.affinity])]:undefined,
    carry,stop:stop?[stop.variant||'courier',stop.biome,stopEdition,...(stopEdition===1?[]:[stop.weather||'showers'])]:undefined,
    pulse:id==='pulse'&&pulseEdition>1?pulseEdition:undefined,
    race:id==='race'&&raceEdition>1?raceEdition:undefined,village:id==='village'&&hamlet>1?hamlet:undefined,id,seed,difficulty,trait,
    rules:id==='race'&&raceEdition>1&&!Array.isArray(rules)?{turbo:rules?.turbo??2,circuit:rules?.circuit??1,...(rules?.snow?{snow:rules.snow}:{}),...(rules?.pit?{pit:rules.pit}:{}),...(rules?.secret?{secret:rules.secret}:{})}:rules||{},
    routes:routes.map(({to,gift,when})=>when?[to,gift,when]:[to,gift])
  }));
  const identity=JSON.stringify({project:config.projectId||config.name,mode:config.mode,engine,codec:1,courses});
  return identity;
}

// Keep the editor and MCP on the same save namespace. Only the coast existed
// in the previous edition. Never copy a podium to a newly selected track.
export async function replayKeys(config,digest){
  const keys={key:await digest(identityOf(config))};
  if(config.games.some(g=>g.stop))keys.upgradeKey=await digest(identityOf(config,1,1));
  if(config.games.some(g=>g.id==='village'))keys.villageUpgradeKey=await digest(previousVillage(config));
  const shooters=previousPulse(config);
  if(shooters.length)keys.pulseUpgradeKeys=await Promise.all(shooters.map(async ([id,resetStops])=>({
    key:await digest(id),resetStops
  })));
  const previous=previousRaces(config);
  if(previous.length)keys.raceUpgradeKeys=await Promise.all(previous.map(async ([id,resetStops])=>({
    key:await digest(id),resetStops
  })));
  return keys;
}
export const previousVillage=config=>identityOf(config,1,2,2,2,1);
export function previousPulse(config){
  if(!config.games.some(g=>g.id==='pulse'))return [];
  return (config.games.some(g=>g.stop)?[2,1]:[2]).map(edition=>[identityOf(config,1,edition,2,1,1),edition===1]);
}
export function previousRaces(config){
  const stops=config.games.some(g=>g.stop),races=config.games.filter(g=>g.id==='race');
  if(!races.length||races.some(g=>(g.rules?.circuit??1)!==1))return [];
  // The old editor wrote turbo:2, while a brief could leave that default out.
  const previous=new Map();
  for(const edition of stops?[2,1]:[2]){
    for(const defaults of ['original','explicit','implicit']){
      const games=config.games.map(g=>{
        if(g.id!=='race')return g;
        let turbo=g.rules?.turbo;
        if((turbo??2)===2&&defaults!=='original')turbo=defaults==='explicit'?2:undefined;
        return {...g,rules:turbo?{turbo}:{}};
      });
      previous.set(identityOf({...config,games},1,edition,1,1,1),edition===1);
    }
  }
  return [...previous];
}
