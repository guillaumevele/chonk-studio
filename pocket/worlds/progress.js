// Store commands instead of trusting arbitrary serialized scene or class instances.
// Resuming reconstructs the exact state from the versioned project and a bounded input log.
export function progress(book,key,notify,storage){
  const valid=n=>n===1||n===2||n===3;
  const loopBit=161604;
  function read(k){return (storage??globalThis.localStorage).getItem(k)}
  function write(k,v){(storage??globalThis.localStorage).setItem(k,v)}
  // La dernière victoire appartient au chapitre, même pendant une nouvelle tentative.
  function result(i,entry,state){
    const finished=state?.status==='won';
    const won=finished||entry.won===true;
    const {fin,trust}=(finished?state:entry.last)??{};
    if(book.games[i].stop){
      const keepsake=entry.keepsake===true||state?.keepsake===true;
      const paths=['main','alt'].filter(p=>(Array.isArray(entry.paths)&&entry.paths.includes(p))||(won&&p===fin));
      return {won,keepsake,paths,...(won&&paths.includes(fin)?{last:{fin}}:{})};
    }
    if(won&&book.games[i].alternate&&(fin==='main'||fin==='alt'))return {won,last:{fin}};
    if(won&&book.games[i].id==='crossing'&&(fin==='song'||fin==='winch'))
      return {won,last:{fin}};
    if(won&&book.games[i].id==='rpg'&&(fin==='peace'||fin==='won')&&
      Array.isArray(trust)&&trust.length===2&&trust.every(n=>Number.isInteger(n)&&n>=0&&n<=3))
      return {won,last:{fin,trust:[...trust]}};
    return {won};
  }
  let data={index:0,levels:{}};
  const k='pocket.u1.'+key;
  // Old race keys predate both physics changes. The newer pulse-only keys
  // still contain valid race replays. Prefer the most recent source.
  function migrations(b){
    return [
      ...(b.villageUpgradeKey?[{key:b.villageUpgradeKey,village:true}]:[]),
      ...(b.upgradeKey?[{key:b.upgradeKey,resetStops:true,village:true}]:[]),
      ...(b.pulseUpgradeKeys||[]).map(e=>({...e,pulse:true,village:true})),
      ...(b.raceUpgradeKeys||[]).map(e=>({...e,pulse:true,race:true,village:true}))
    ];
  }
  function incompatible(g,m){
    return m&&((g.stop&&m.resetStops)||(g.id==='race'&&m.race)||(g.id==='pulse'&&m.pulse)||(g.id==='village'&&m.village));
  }
  function clearRuns(entry){
    let changed=false;
    for(const run of [entry,...Object.values(entry?.saved||{})]){
      if(run?.history?.length){run.history=[];changed=true}
    }
    return changed;
  }
  try{
    let source=read(k);
    // Reset only the input logs whose physics changed, including the inactive
    // route. Copy victories and all unrelated state to the new key exactly once.
    for(const migration of migrations(book)){
      if(source)break;
      const upgrade=read('pocket.u1.'+migration.key);
      if(!upgrade||upgrade.length>=2300000)continue;
      const older=JSON.parse(upgrade);
      if(Number.isInteger(older?.index)&&book.games[older.index]&&older.levels&&typeof older.levels==='object'&&!Array.isArray(older.levels)){
        let changed=false;
        for(const [i,g] of book.games.entries())if(incompatible(g,migration)){
          if(clearRuns(older.levels[i]))changed=true;
          for(const k of Object.keys(older.alternates||{}))if(k.startsWith(i+'-')){
            if(older.alternates[k]?.length)changed=true;
            delete older.alternates[k];
          }
        }
        data=older;save();source=JSON.stringify(data);
        if(changed)notify(migration.resetStops&&!migration.pulse?'Les maisons sont ouvertes. Escale en cours relancée, carnet et victoires conservés.':'Nouvelles règles. Essais concernés relancés, victoires conservées.');
      }
    }
    const lineage=book.prior;
    let older=!source&&lineage&&read('pocket.u1.'+lineage.key),migration;
    if(!source&&!older&&lineage){
      for(const entry of migrations(lineage)){
        older=read('pocket.u1.'+entry.key);
        if(older){migration=entry;break}
      }
    }
    if(older&&older.length<2300000){
      // A direct upgrade from VIII can also insert stops. Remap chapters once,
      // but never play obsolete inputs under the new physics.
      const old=JSON.parse(older),slots=lineage.slots.map(slot=>
        incompatible(book.games[slot.at],migration)?{...slot,compatible:false}:slot);
      if(Number.isInteger(old.index)&&slots[old.index]&&old.levels&&typeof old.levels==='object'){
        const levels={},admissions={},alternates={};let restarted=false;
        for(const [id,history] of Object.entries(old.alternates||{})){
          if(!/^\d{1,2}-\d{1,2}(-[123])?$/.test(id)||!Array.isArray(history))continue;
          const [i,via,difficulty]=id.split('-').map(Number);
          if(via<i&&slots[i]?.compatible)alternates[slots[i].at+'-'+slots[via].at+(difficulty?'-'+difficulty:'')]=history;
        }
        for(const [j,{at,id,compatible}] of slots.entries()){
          if(book.games[at]?.id!==id)continue;
          // Before track selection, every race was the coast. A revised course
          // keeps the unlocked chapter but must earn a new podium of its own.
          const newTrack=id==='race'&&(slots[j].circuit??1)!==(book.games[at].rules?.circuit??1);
          const entry=old.levels[j]||{};
          const e=newTrack?{from:entry.from,via:entry.via}:entry;
          const from=Number.isInteger(e.from)&&e.from>=0&&e.from<j?slots[e.from].at:undefined;
          const gate=at>0&&book.games[at-1].carry&&!slots.some(t=>t.at===at-1)?at-1:at;
          const free=j===0||lineage.mode==='library'||old.admissions?.[j]===true;
          if(!free&&!(levels[from]&&unlocked(levels[from],from,gate)))continue;
          if(gate!==at){
            levels[gate]={from};
            if(free)admissions[gate]=true;
          }
          if(gate!==at||free)admissions[at]=true;
          if(!compatible&&e.history?.length)restarted=true;
          const via=Number.isInteger(e.via)&&e.via>=0&&e.via<j?slots[e.via].at:from;
          levels[at]={...result(at,e),via,from:gate===at?from:gate,history:compatible&&Array.isArray(e.history)?e.history:[]};
          // A physics update invalidates inputs, not victories earned at
          // other difficulties. These may be the only way into a later chapter.
          if(!compatible&&incompatible(book.games[at],migration)&&clearRuns(e))restarted=true;
          if(compatible||incompatible(book.games[at],migration))Object.assign(levels[at],challenges(e));
        }
        // A new game starts on the first new stop. An active game resumes its previous episode.
        const dest=slots[old.index].at;
        data={index:levels[dest]&&(old.index||levels[dest].history.length||levels[dest].won)?dest:0,levels,admissions,alternates};
        save();source=JSON.stringify(data);
        notify(restarted?'Progression reprise. Essai modifié à recommencer.':'Progression reprise. Les nouvelles escales sont disponibles.');
      }
    }
    const previous=!source&&book.legacyKey?read('pocket.u1.'+book.legacyKey):null;
    if(previous)source=previous;
    if(!source&&book.projectId&&read('pocket.last.'+book.projectId)&&read('pocket.last.'+book.projectId)!==key)
      notify('Parcours modifié. L’ancienne progression reste dans sa version.');
    if(source&&source.length<2300000){
      const parsed=JSON.parse(source);
      if(Number.isInteger(parsed.index)&&book.games[parsed.index]&&parsed.levels&&typeof parsed.levels==='object'&&!Array.isArray(parsed.levels)){
        if(previous){
          const levels={};let changed=false;
          for(const [index,c] of book.games.entries()){
            const entry=parsed.levels[index];if(!entry||typeof entry!=='object')continue;
            const from=entry.from;
            if(from!==undefined&&(!Number.isInteger(from)||from>=index||!book.games[from]?.routes.some(r=>r.to===index+1)))continue;
            let history=entry.history||[],total=0;
            if(!Array.isArray(history)||history.some(v=>!Array.isArray(v)||v.length!==2||
              !Number.isInteger(v[0])||v[0]<0||v[0]>=161604||!Number.isInteger(v[1])||
              v[1]<1||(total+=v[1])>108000))history=[];
            if(history.length&&['fold','beat','race','pulse'].includes(c.id)){history=[];changed=true}
            levels[index]={...result(index,entry),from,history};
          }
          data={index:parsed.index,levels};save();
          if(changed)notify('Règles mises à jour. Essai en cours relancé, victoires conservées.');
        }else{
          data=parsed;
          for(const i of book.games.keys()){
            const entry=data.levels[i];
            if(entry&&Object.hasOwn(entry,'difficulty')&&!valid(entry.difficulty)){
              delete entry.difficulty;delete entry.saved;entry.history=[];
              notify('Difficulté illisible. Mission relancée au niveau initial.');
            }
            if(entry&&Object.hasOwn(entry,'last')){
              const clean=result(i,entry);
              if(clean.last)entry.last=clean.last;
              else delete entry.last;
            }
          }
        }
      }
    }
  }catch{notify('Sauvegarde locale indisponible')}
  const get=i=>data.levels[i]||{};
  function challenges(entry){
    if(!valid(entry.difficulty))return {};
    const saved={};
    for(const n of [1,2,3]){
      const run=entry.saved?.[n];
      if(n!==entry.difficulty&&run&&typeof run==='object'&&!Array.isArray(run))saved[n]=run;
    }
    return {difficulty:entry.difficulty,saved};
  }
  // A chapter stays reachable while its parent is being replayed at a different
  // level. Only the active level may offer a new route via open().
  function unlocked(entry,from,i){
    return [entry,...Object.values(challenges(entry).saved||{})].some(e=>e?.won===true&&
      book.games[from].routes.some(r=>r.to===i+1&&(!r.when||r.when===e.last?.fin)));
  }
  if(!data.alternates||typeof data.alternates!=='object'||Array.isArray(data.alternates))data.alternates={};
  function canEnter(i,from){
    return Number.isInteger(from)&&from>=0&&from<i&&get(from).won===true&&
      !!book.games[from]?.routes.some(r=>r.to===i+1&&(!r.when||r.when===get(from).last?.fin))&&accessible(from);
  }
  function accessible(i){
    if(i===0||book.mode==='library'||data.admissions?.[i]===true)return true;
    const from=get(i).from;
    return Number.isInteger(from)&&from>=0&&from<i&&unlocked(get(from),from,i)&&accessible(from);
  }
  function save(){
    try{
      const payload=JSON.stringify(data);
      if(payload.length>=2300000)throw Error();
      write(k,payload);
      if(book.projectId)write('pocket.last.'+book.projectId,key);
    }catch{notify('Sauvegarde indisponible. Partie en mémoire uniquement.')}
  }
  function origin(from){
    while(book.games[from]?.carry){
      const parent=get(from).from;
      if(!Number.isInteger(parent)||parent<0||parent>=from)break;
      from=parent;
    }
    return from;
  }
  function traitFor(i){
    const from=get(i).from;
    if(!Number.isInteger(from)||from<0||from>=i)return book.games[i].trait;
    const route=book.games[from].routes.find(r=>r.to===i+1);
    if(!route)return book.games[i].trait;
    return book.games[from].carry?traitFor(from):route.gift;
  }
  function chooseDifficulty(i,difficulty){
    if(!Number.isInteger(i)||!book.games[i]||!accessible(i)||!valid(difficulty))throw Error('Niveau indisponible');
    const current=get(i),prior=valid(current.difficulty)?current.difficulty:book.games[i].difficulty;
    if(prior===difficulty)return;
    const saved=challenges(current).saved||{};
    saved[prior]={...result(i,current),trait:current.trait,history:current.history||[]};
    const next=saved[difficulty]||{};
    delete saved[difficulty];
    data.levels[i]={...result(i,next),from:current.from,via:current.via,trait:next.trait,
      difficulty,saved,history:next.history||[]};
    if(book.games[i].stop)Object.assign(data.levels[i],{keepsake:current.keepsake,paths:current.paths||[]});
    save();
  }
  function setup(i,module){
    const base=book.games[i],level=get(i),from=level.from;
    const c={...base,trait:traitFor(i),difficulty:valid(level.difficulty)?level.difficulty:base.difficulty};
    let history=[],state=module.create(c),count=0;
    const decode=code=>({x:(code%201-100)/100,y:(Math.floor(code/201)%201-100)/100,a:!!(Math.floor(code/40401)&1),b:!!(Math.floor(code/40401)&2)});
    try{
      if(level.history?.length){
        if(level.trait&&level.trait!==c.trait)throw Error();
        if(!Array.isArray(level.history))throw Error();
        for(const pair of level.history){
          if(!Array.isArray(pair)||pair.length!==2)throw Error();
          const [code,n]=pair;
          if(!Number.isInteger(code)||code<0||code>=(c.id==='soar'?2:1)*loopBit||!Number.isInteger(n)||n<1||(count+=n)>108000)throw Error();
          const u=decode(code);
          if(code>=loopBit)u.loop=true;
          for(let f=0;f<n;f++)module.step(state,u,c);
          history.push([code,n]);
        }
        if(state.status!=='playing')throw Error();
      }
    }catch{
      state=module.create(c);history=[];count=0;notify('Reprise illisible. Mission relancée au départ.');
    }
    function append(u){
      count++;
      if(count>108000){if(count===108001)notify('Limite de reprise atteinte à 30 min. La partie continue.');return}
      const code=100+Math.round(u.x*100)+201*(100+Math.round(u.y*100))+40401*(+u.a+2*u.b)
        +(c.id==='soar'&&u.loop===true?loopBit:0);
      const last=history.at(-1);
      if(last&&last[0]===code)last[1]++;else history.push([code,1]);
    }
    function checkpoint(){
      data.index=i;
      data.levels[i]={from,via:level.via??origin(from),trait:c.trait,...challenges(level),...result(i,level,state),history:state.status==='playing'?history:[]};
      save();
    }
    return {state,c,append,checkpoint,resumed:count>0};
  }
  return {get,setup,accessible,chooseDifficulty,
    initial:accessible(data.index)?data.index:0,
    select(i){data.index=i;save()},
    restart(i){data.levels[i]={...result(i,get(i)),...challenges(get(i)),from:get(i).from,via:get(i).via};save()},
    open(i,from){
      const current=get(i);
      if(!canEnter(i,from))throw Error('Route verrouillée');
      const via=origin(from),prior=current.via??current.from;
      if(current.from!==from||prior!==via){
        const base=book.games[i].difficulty;
        function swap(entry,difficulty=base){
          const suffix=difficulty===base?'':'-'+difficulty;
          if(Number.isInteger(prior))data.alternates[i+'-'+prior+suffix]=entry.history||[];
          const id=i+'-'+via+suffix;
          const history=data.alternates[id]||[];
          delete data.alternates[id];
          return {...result(i,entry),history};
        }
        const extra=challenges(current);
        for(const level of [1,2,3])if(extra.saved?.[level])extra.saved[level]=swap(extra.saved[level],level);
        data.levels[i]={...swap(current,extra.difficulty),...extra,from,via};
      }
      data.index=i;save()
    }
  };
}
