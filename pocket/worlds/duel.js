// Duel à information ouverte. Le rival annonce sa décision avant le joueur.
// Le même calcul sert à la prévision et à la résolution de chaque commande.
// L'hôte garde le sac, les relations et le récit. Seul l'état retourné est mutable.
const moves = {
  storm: {title:'Rafale', en:'Flurry', force:6},
  guard: {title:'Rempart', en:'Rampart', force:2},
  trick: {title:'Feinte', en:'Feint', force:3},
  rest:  {title:'Repos', en:'Rest', force:0}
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
  const next=moves[d.move],en=c.lang==='en'
  d.intent=en?next.en:next.title
  d.incoming=next.force===0?0:next.force+c.difficulty
  const tip=(en?{
    storm:'Guard to set up a counter.',
    guard:d.energy===MAX_ENERGY?'Pierce to break the rampart.':'Guard to charge your pierce.',
    trick:'Strike to interrupt the feint.',
    rest:d.energy===MAX_ENERGY?'The way is clear for a pierce.':'Use this pause to act.'
  }:{
    storm:'Garde pour préparer une riposte.',
    guard:d.energy===MAX_ENERGY?'Percée pour briser le rempart.':'Garde pour charger ta percée.',
    trick:'Frappe pour interrompre la feinte.',
    rest:d.energy===MAX_ENERGY?'La voie est libre pour une percée.':'Profite de cette pause pour agir.'
  })[d.move]
  d.hint=d.incoming?d.incoming+(en?' damage. ':' dégâts. ')+tip:tip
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
    log:c.lang==='en'?(bag.blade===1?c.hero+' equips '+c.saga.items.blade+' (+1 damage).':c.saga.rival.name+' challenges you.'):
      bag.blade===1?c.hero+' équipe '+c.saga.items.blade+' (+1 dégât).':c.saga.rival.name+' te défie.'
  }
  announce(d,c)
  return d
}

const commands=[
  ['strike','Frappe','Strike'],['guard','Garde','Guard'],['power','Percée','Pierce'],
  ['tonic','Remède','Remedy'],['assist','Soutien','Support'],['peace','Trêve','Truce']
]
function blocked(d,id,c){
  const en=c.lang==='en'
  if(d.outcome!=='fight')return en?'The duel is over.':'Le duel est terminé.'
  if(id==='power'&&d.energy!==MAX_ENERGY)return en?'You need 3 focus. Guard gives 2.':'Il faut 3 points d’élan. La garde en donne 2.'
  if(id==='tonic'){
    if(!d.stock)return (en?'You are missing ':'Il te manque ')+c.saga.items.tonic+'.'
    if(d.hp===d.maxHp)return en?'You already have full HP.':'Tu as déjà tous tes PV.'
  }
  if(id==='assist'&&!d.allies.length){
    return d.trust.some(Boolean)?(en?'Your allies have already acted.':'Tes alliés ont déjà agi.'):(en?'Earn an ally’s trust.':'Gagne la confiance d’un allié.')
  }
  if(id==='assist'&&d.allies[0]===1&&d.hp===d.maxHp&&d.energy===MAX_ENERGY&&!d.incoming){
    return en?'Save this help for the next attack.':'Garde cette aide pour le prochain assaut.'
  }
  if(id==='peace'){
    if(!d.trust.every(Boolean))return en?'Earn both allies’ trust.':'Gagne la confiance des deux alliés.'
    if(!d.charm)return (en?'You are missing ':'Il te manque ')+c.saga.items.charm+'.'
    if(d.round<3)return en?'Hold two rounds before offering a truce.':'Tiens deux tours avant de proposer la trêve.'
  }
  return ''
}

// Les effets de l'action se résolvent avant la réponse du rival. Une attaque
// décisive, une parade réussie ou une trêve annule les dégâts correspondants.
function forecast(d,id,c){
  const en=c.lang==='en'
  const attack=d.blade+d.riposte
  let damage=0,shield=0,heal=0,gain=0,helper=-1,detail=''
  if(id==='strike'){
    damage=d.move==='guard'?0:3+attack+(d.move==='rest'?2:0)
    if(d.move==='trick')shield=d.incoming
    gain=1
    detail=!damage?(en?'Rampart closed. ':'Rempart fermé. '):shield?(en?'Feint stopped. ':'Feinte coupée. '):''
  }else if(id==='guard'){
    shield=d.move==='trick'?0:d.move==='guard'?d.incoming-1:d.incoming
    gain=2
    detail=d.move==='storm'?(en?'Counter ready. ':'Riposte prête. '):d.move==='trick'?(en?'Guard broken. ':'Garde percée. '):''
  }else if(id==='power'){
    gain=-MAX_ENERGY
    damage=8+attack
    if(d.move==='guard'){
      damage+=2;shield=d.incoming;detail=en?'Rampart broken. ':'Rempart brisé. '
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
    detail=en?'Offer '+c.saga.items.charm+' to make peace.':'Offre '+c.saga.items.charm+' pour faire la paix.'
  }
  const dealt=Math.min(damage,d.foe),healed=Math.min(heal,d.maxHp-d.hp)
  const taken=dealt===d.foe?0:Math.min(d.hp+healed,d.incoming-shield)
  const energy=limit(d.energy+gain,MAX_ENERGY)
  const riposte=id==='guard'&&d.move==='storm'?2:
    (id==='strike'||id==='power')&&dealt?0:d.riposte
  const result=[]
  if(dealt)result.push(dealt+(en?' damage':' dégâts'))
  if(healed)result.push('+'+healed+(en?' HP':' PV'))
  if(taken)result.push('−'+taken+(en?' HP':' PV'))
  if(energy>d.energy)result.push('+'+(energy-d.energy)+(en?' focus':' élan'))
  if(id==='assist'&&helper===1&&d.incoming)result.push(en?'blow parried':'coup paré')
  if(!result.length&&id!=='peace')result.push(en?'no loss':'aucune perte')
  const text=id==='peace'?detail:detail+result.join(', ')+'.'
  return {dealt,taken,healed,energy,riposte,helper,text}
}

export function actions(d,c){
  return commands.map(([id,fr,en])=>{
    const reason=blocked(d,id,c)
    return {id,label:c.lang==='en'?en:fr,hint:reason||forecast(d,id,c).text,enabled:!reason}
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
    if(d.outcome==='peace')d.log=c.saga.rival.name+(c.lang==='en'?' accepts the truce.':' accepte la trêve.')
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
