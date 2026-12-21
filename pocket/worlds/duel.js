// Duel à information ouverte. Le rival annonce sa décision avant le joueur.
// Le même calcul sert à la prévision et à la résolution de chaque commande.
// L'hôte garde le sac, les relations et le récit. Seul l'état retourné est mutable.
const moves = {
  storm: {title:'Rafale', force:6},
  guard: {title:'Rempart', force:2},
  trick: {title:'Feinte', force:3},
  rest:  {title:'Repos', force:0}
}
const limit = (x, max) => Number.isInteger(x) ? Math.min(max, Math.max(x, 0)) : 0
const MAX_ENERGY = 3

// Une mesure de six tours contient toujours une ouverture et chaque type de menace.
// Le style du rival pèse sur trois tours. Éviter les séries de trois coups identiques.
function announce(d,c){
  if(!d.pattern.length){
    const style=c.saga.rival.style
    d.pattern=['storm','guard','trick','rest',style,style]
  }
  d.seed=(Math.imul(d.seed,1664525)+1013904223)>>>0
  let i=Math.floor((d.seed/4294967296)*d.pattern.length)
  if(d.streak>=2&&d.pattern[i]===d.previousMove){
    const different=d.pattern.findIndex(x=>x!==d.previousMove)
    if(different!==-1)i=different
  }
  d.move=d.pattern.splice(i,1)[0]
  d.streak=d.move===d.previousMove?d.streak+1:1
  const next=moves[d.move]
  d.intent=next.title
  d.incoming=next.force===0?0:next.force+c.difficulty
  const tip={
    storm:'Garde pour préparer une riposte.',
    guard:d.energy===MAX_ENERGY?'Percée pour briser le rempart.':'Garde pour charger ta percée.',
    trick:'Frappe pour interrompre la feinte.',
    rest:d.energy===MAX_ENERGY?'La voie est libre pour une percée.':'Profite de cette pause pour agir.'
  }[d.move]
  d.hint=d.incoming?d.incoming+' dégâts. '+tip:tip
}

export function begin(c,trust=[],bag={}){
  const maxHp=21-2*c.difficulty, maxFoe=16+4*c.difficulty
  const bonds=[limit(trust[0],3),limit(trust[1],3)]
  const d={
    hp:maxHp,maxHp,foe:maxFoe,maxFoe,energy:1,riposte:0,
    stock:limit(bag.tonic,3),charm:limit(bag.charm,1),blade:limit(bag.blade,1),
    trust:bonds,allies:[0,1].filter(i=>bonds[i]>0),
    seed:(Math.imul(c.seed,2654435761)>>>0),pattern:[],streak:0,
    round:1,outcome:'fight',intent:'',move:'',incoming:0,hint:'',
    last:'',previousMove:'',dealt:0,taken:0,healed:0,helper:-1,
    log:bag.blade===1?c.hero+' équipe '+c.saga.items.blade+' (+1 dégât).':c.saga.rival.name+' te défie.'
  }
  announce(d,c)
  return d
}

const commands=[
  ['strike','Frappe'],['guard','Garde'],['power','Percée'],
  ['tonic','Remède'],['assist','Soutien'],['peace','Trêve']
]
function blocked(d,id,c){
  if(d.outcome!=='fight')return 'Le duel est terminé.'
  if(id==='power'&&d.energy!==MAX_ENERGY)return 'Il faut 3 points d’élan. La garde en donne 2.'
  if(id==='tonic'){
    if(!d.stock)return 'Il te manque '+c.saga.items.tonic+'.'
    if(d.hp===d.maxHp)return 'Tu as déjà tous tes PV.'
  }
  if(id==='assist'&&!d.allies.length){
    return d.trust.some(Boolean)?'Tes alliés ont déjà agi.':'Gagne la confiance d’un allié.'
  }
  if(id==='assist'&&d.allies[0]===1&&d.hp===d.maxHp&&d.energy===MAX_ENERGY&&!d.incoming){
    return 'Garde cette aide pour le prochain assaut.'
  }
  if(id==='peace'){
    if(!d.trust.every(Boolean))return 'Gagne la confiance des deux alliés.'
    if(!d.charm)return 'Il te manque '+c.saga.items.charm+'.'
    if(d.round<3)return 'Tiens deux tours avant de proposer la trêve.'
  }
  return ''
}

// Les effets de l'action se résolvent avant la réponse du rival. Une attaque
// décisive, une parade réussie ou une trêve annule les dégâts correspondants.
function forecast(d,id,c){
  const attack=d.blade+d.riposte
  let damage=0,shield=0,heal=0,gain=0,helper=-1,detail=''
  if(id==='strike'){
    damage=d.move==='guard'?0:3+attack+(d.move==='rest'?2:0)
    if(d.move==='trick')shield=d.incoming
    gain=1
    detail=!damage?'Rempart fermé. ':shield?'Feinte coupée. ':''
  }else if(id==='guard'){
    shield=d.move==='trick'?0:d.move==='guard'?d.incoming-1:d.incoming
    gain=2
    detail=d.move==='storm'?'Riposte prête. ':d.move==='trick'?'Garde percée. ':''
  }else if(id==='power'){
    gain=-MAX_ENERGY
    damage=8+attack
    if(d.move==='guard'){
      damage+=2;shield=d.incoming;detail='Rempart brisé. '
    }
  }else if(id==='tonic'){
    heal=8
    detail=c.saga.items.tonic+' · '
  }else if(id==='assist'){
    helper=d.allies[0]
    const bond=d.trust[helper]
    shield=d.incoming
    if(helper===0)damage=4+bond
    else{heal=2+bond;gain=1}
    detail=c.saga.friends[helper].name+' · '
  }else if(id==='peace'){
    shield=d.incoming
    detail='Offre '+c.saga.items.charm+' pour faire la paix.'
  }
  const dealt=Math.min(damage,d.foe),healed=Math.min(heal,d.maxHp-d.hp)
  const taken=dealt===d.foe?0:Math.min(d.hp+healed,d.incoming-shield)
  const energy=limit(d.energy+gain,MAX_ENERGY)
  const riposte=id==='guard'&&d.move==='storm'?2:
    (id==='strike'||id==='power')&&dealt?0:d.riposte
  const result=[]
  if(dealt)result.push(dealt+' dégâts')
  if(healed)result.push('+'+healed+' PV')
  if(taken)result.push('−'+taken+' PV')
  if(energy>d.energy)result.push('+'+(energy-d.energy)+' élan')
  if(id==='assist'&&helper===1&&d.incoming)result.push('coup paré')
  if(!result.length&&id!=='peace')result.push('aucune perte')
  const text=id==='peace'?detail:detail+result.join(', ')+'.'
  return {dealt,taken,healed,energy,riposte,helper,text}
}

export function actions(d,c){
  return commands.map(([id,label])=>{
    const reason=blocked(d,id,c)
    return {id,label,hint:reason||forecast(d,id,c).text,enabled:!reason}
  })
}

export function turn(d,id,c){
  if(!commands.some(([key])=>key===id)||blocked(d,id,c))return false
  const action=forecast(d,id,c)
  d.last=id;d.previousMove=d.move;d.helper=action.helper
  d.dealt=action.dealt;d.taken=action.taken;d.healed=action.healed
  d.energy=action.energy;d.riposte=action.riposte
  d.hp+=d.healed-d.taken;d.foe-=d.dealt
  if(id==='tonic')d.stock--
  if(id==='assist')d.allies.shift()
  if(id==='peace')d.charm--
  d.log=action.text;d.round++
  if(id==='peace')d.outcome='peace'
  else if(!d.foe)d.outcome='won'
  else if(!d.hp)d.outcome='lost'
  if(d.outcome==='fight')announce(d,c)
  else{
    d.move='';d.intent='';d.incoming=0;d.hint=''
    if(d.outcome==='peace')d.log=c.saga.rival.name+' accepte la trêve.'
  }
  return true
}

// Le pilote ne lit que l'intention annoncée et les effets accessibles au joueur.
// Exclu du navigateur par l'import sélectif du lecteur.
export function choose(d,c,peace=false){
  if(d.outcome!=='fight')return ''
  const can=id=>!blocked(d,id,c)
  if(peace&&can('peace'))return 'peace'
  for(const id of ['strike','power']){
    if(can(id)&&forecast(d,id,c).dealt===d.foe)return id
  }
  if(d.move==='storm')return 'guard'
  if(d.move==='trick')return 'strike'
  if(can('power'))return 'power'
  if(d.move==='guard')return can('assist')?'assist':'guard'
  if(d.hp<=d.maxHp-8&&can('tonic'))return 'tonic'
  return 'strike'
}
