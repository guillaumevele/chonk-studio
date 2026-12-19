import {livingWorld} from './landscape.js'
import {readIdea} from './story.js'
import {identify} from './identity.js'
import {ramps,seedOf,stream,compose} from './seed.js'

// Original pixel silhouettes. A plan carries its actual drawings so an agent
// can redraw a single sign without a plug-in or a library on the player's PC.
const signs={
 'Feu de brume':'.....22...../....2332..../...022220.../...033330.../...032230.../..00000000../....0330..../....0110..../...022220.../...033110.../..03311110../..00000000..',
 'Voilier':'......0...../.....20...../....3201..../...332011.../..33220121../.3332201221./......0...../022222222220/.0113333110./..00000000..',
 'Cloche de quai':'.....22...../....2002..../....0220..../...032210.../..03222110../..03222110../..03222110../.0322222110./000000000000/.....33.....',
 'Phare des marées':'.....33...../....0330..../...022220.../..00000000../...033330.../...021120.../....0110..../....0220..../...011110.../...022220.../...013110.../..00000000..',
 'Nacre':'............../..00..00..00../.032002300230./.032232232230./.012212212210./..0122112210../...01122110.../....012210..../.....0000.....',
 'Corail':'..23.....23./..21..3..21./..21..2..21./..122.2.221./....11211.../.23..121..3./.122.121.22./...1121111../.....121..../....11211...',
 'Enclume':'...333333333/222222222222/.1112222211./..00122100../.....120..../.....120..../....11210.../...1122210../..00000000..',
 'Four à braises':'..0110..0120/..0220..0120/..0110..0110/.02222222220/011111111110/012000000210/010..33..010/010.2323.010/010223322010/000000000000',
 'Pic de basalte':'.......3..../......232.../..3...212.../.232..212.3./.212..212.22/.212.1212121/.11212121121/.11121121111/001111111100/..00000000..',
 'Serre suspendue':'.....33...../....3113..../...312213.../..31211213../.3112112113./322222222223/01..1..1..10/01.21..12.10/01221.212210/000000000000',
 'Graine ailée':'..33.....33./.3223...3223/.2123...2123/..1123.2111./....12121.../.....12...../....0220..../....0110..../.....00.....',
 'Champignon':'....2222..../..22332222../.2223322332./.2322222332./222223322222/011111111110/...033330.../....1331..../....1331..../...013310...',
 'Observatoire':'....3333..../..33222233../.3221122223./322111122223/000000000000/..12222221../..13013013../..11011011../.0000000000.',
 'Sonde':'.....33...../.....11...../....0220..../333302203333/212101102121/121202201212/....0110..../.....22...../.....33.....',
 'Portail orbital':'...033330.../..03222230../.0320..0230./.021....120./.021....120./.021....120./.021....120./.011....110./00110..01100'
}
const mistRoute=[/\b(brume\w*|brouillard|mist\w*|fog\w*)\b/,'Les feux du port','night','moon','bois,verre,cuivre','renard écharpe','ships,peaks,towers','moon,clouds,aurora','moth,kite,windmill,comet,pulse,jelly',['Feu de brume','Voilier','Cloche de quai']]
const routes=[
 [/\b(mer|ocean|oceanique|phares?|recifs?|corail|coraux|marine?|sous-marin|abyss\w*|tide|sea|lighthouse|reef|reefs|port|harbou?rs?|coral|underwater|whale|baleine)\b/,'Marée de nacre','polar','moon','sel,nacre,verre','oiseau écharpe','ships,crystals,peaks','moon,aurora,clouds','whale,jelly,manta,comet,kite,moth',['Phare des marées','Nacre','Corail']],
 [/forg|lave|volcan|braise|magma|acier|metal|fonderie|fire|lava|ember|steel|smith/,'Forges de braise','ember','sunset','basalte,cuivre,scorie','robot bandeau','peaks,towers,clocks','sun,gears,clouds','volcano,pulse,comet,moth,windmill,kite',['Enclume','Four à braises','Pic de basalte']],
 [/jardin|foret|garden|grove|forest|mousse|botani|plante|serre|fleur|champignon|flower|mushroom|orchard|verger/,'Jardins volants','mint','daybreak','mousse,bois,verre','lapin collier','peaks,crystals,towers','clouds,sun,aurora','moth,windmill,kite,comet,pulse,jelly',['Serre suspendue','Graine ailée','Champignon']],
 [/cosmo|astron|etoile|space|orbit|lune|planet|star|moon|galax|espace/,'Courrier orbital','violet','moon','titane,quartz,chrome','chat couronne','towers,clocks,crystals','planets,moon,gears','comet,pulse,moth,kite,windmill,manta',['Observatoire','Sonde','Portail orbital']]
]
export function propose(idea,count,chosen){
  const words=idea.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()
  const seed=chosen??seedOf(words),next=stream(seed,'motif')
  const concept=readIdea(idea)
  const {place,story,actor,figure,biome,weather}=concept
  const route=routes.find(([re])=>re.test(words.replace(/clair de lune|sous la lune|moonlight/g,'')))
  const match=(!route||route===routes[0])&&mistRoute[0].test(words)?mistRoute:route
  const setting=biome?null:place?.[7]??(match===mistRoute?'mist':match===routes[0]&&/\b(recifs?|reefs?|coral|corail|coraux|underwater|sous-marin)\b/.test(words)?'reef':null)
  const [, ,baseSky,baseLight,matter,hero,near,far,motion,names]=match||
    [null,null,'dawn','daybreak',concept.setting,story.subject,'city,towers,peaks','clouds,sun,aurora','pulse,moth,kite,windmill,comet,volcano',[]]
  const sky=setting==='mist'?'night':place?.[3]||baseSky
  const light=['ocean','night','space','city'].includes(biome)||setting==='reef'?'moon':place?(sky==='ember'?'sunset':/nuit|lune|night|moon|brume/.test(words)?'moon':'daybreak'):baseLight
  const first=setting==='mist'?'moth':place?.[6]
  const surprises=[...new Set([first,...motion.split(',')].filter(Boolean))].slice(0,count)
  const title=concept.title
  const custom=!!place||!match
  const subject=actor||(concept.verb||!match?story.subject:hero)
  const source=livingWorld({name:'',sky,near:''},surprises[0],seed).palette
  const atmosphere={
    ocean:'11587b 7ac7d3 073752 081a39 225581 438eaa 153661 28708f 081b36 294276 0a1028 274174 ee796e 47dfce ffcc77 f0ffff',
    desert:'59adbf ffe4ad c28565 392849 f2b564 ffda87 b15c3e ed9653 25484a d37b38 20192f 347364 ff6652 68d5ac ffce62 fff8d8'
  }[biome]
  const palette=ramps(atmosphere?atmosphere.split(' ').map(c=>'#'+c):source,seed)
  const rules={mirror:!!next(2),glint:2+next(5),phase:next(4)}
  const task=concept.object&&concept.object.length<=20?concept.object[0].toUpperCase()+concept.object.slice(1):'Passage'
  if(!concept.verb)story.action=['Suis les repères','Follow the markers']
  const review=[...(!match&&!place?['setting']:[]),...(concept.unknownHero?['hero']:[]),
    ...(concept.needsReview?['mission']:[]),...(concept.unknownProp?['prop']:[])]
  const drawings=custom?[
    [concept.setting,concept.landmark],
    [task===concept.setting?'Passage':task,story.prop.join()===concept.landmark.join()?concept.seal:story.prop],
    [title===concept.setting||title===story.action[0]?'Emblème':title,concept.seal]
  ]:names.map(name=>[name,signs[name].split('/')])
  const motifs=drawings.map(([name,grid],i)=>{
    if(i===2&&grid.join()===drawings[1][1].join())grid=grid.map(r=>r.split('').map(c=>c==='3'?'2':c==='2'?'3':c).join(''))
    if(i&&drawings.slice(0,i).some(([other])=>other===name))name=name.slice(0,18)+' '+(i+1)
    return {name,pixels:grid.map((row,y)=>{
      const line=rules.mirror?[...row].reverse():[...row]
      return line.map((v,x)=>v==='2'&&(x+2*y+rules.phase)%rules.glint===0?'3':v).join('')
    })}
  })
  const close=near.split(','),distance=far.split(',')
  if(place){close[0]=place[4];distance[0]=place[5]}
  if(biome){
    // Use different depth pairs even when the source track came from another family.
    const options=['peaks','city','towers','crystals','clocks']
    const depths=[...new Set(close.concat(options))]
    close.splice(0,3,...depths.slice(0,3))
    if(distance[0]===distance[1]&&distance[1]===distance[2])distance[2]='aurora'
  }
  return {tint:words.split(/\b(qui|dans|sur|sous|avec|with|in|on)\b/)[0],review,needsReview:!!review.length,biome,weather,match:match||place?'keywords':'fallback',setting,seed,actor,hero:subject,near:close,far:distance,
    story:concept.verb||place||!match||figure&&actor?story:undefined,figure:actor||concept.verb||!match?figure:null,
    direction:{seed,rules,theme:title,sky,light,materials:matter.split(','),palette,motifs,surprises}}
}
function storyEnd(story,lang){
  return {
    send:['Livraison réussie','Delivery complete'],lift:['Passage ouvert','Path cleared'],
    pulse:['Accord parfait','Perfect timing'],break:['Voie dégagée','All clear'],
    mend:['Réparation terminée','Repairs complete'],light:['Chemin éclairé','Path lit']
  }[story.effect][lang]
}
export function direct(base,plan,identity={}){
  const {direction,seed,hero,near,far}=plan
  const {theme,sky,palette:p,motifs}=direction
  const description=identity.description||hero
  const input=identify({...base,title:theme},{autoName:true,seed,...identity,description})
  if(plan.review.length)input.storyReview=plan.review
  if(!plan.story&&base.challenge)input.story={subject:hero,action:['Suis les repères','Follow the markers'],effect:'light',prop:motifs[1].pixels}
  if(plan.story){
    input.story=plan.story
    input.ending=[storyEnd(plan.story,0),storyEnd(plan.story,1)]
    if(plan.figure&&(plan.actor||!identity.description))input.hero=plan.figure
  }
  const colors=[...p]
  if(/bleu|blue|rose|pink|vert|green|menthe|orange|roux|violet|purple|rouge|red\b|jaune|yellow|dor[eé]|blanc|white/i.test(identity.description||''))
    [10,11,13,15].forEach((slot,i)=>{colors[slot]=input.inks[i]})
  else if(plan.figure&&/abeille|luciole/.test(plan.story?.subject))colors[13]='#ffd04b'
  if(/\b(rouge|red)\b/i.test(theme+' '+(plan.tint||'')))colors[13]='#f04b38'
  input.direction={...direction,palette:colors}
  input.inks=[colors[10],colors[11],colors[13],colors[15]]
  if(input.weapon)input.weapon={...input.weapon,color:p[14]}
  input.skin={...input.skin,shell:'noire',paint:p[10],finish:direction.light==='daybreak'?'matte':'gloss'}
  const stops={
    kitchen:['Le garde-manger','Le fourneau','Le grand service'],library:['Le rayon interdit','Les manuscrits','La réserve'],
    museum:['Les bustes','La rotonde','Le trésor'],workshop:['Les rouages','Le balancier','Le carillon'],
    metro:['Les portillons','Le tunnel','Terminus'],club:['Les coulisses','Les cuivres','Le rappel'],
    hall:['Le palier','Les combles','Le belvédère'],garden:['Les semis','La haie','La récolte'],
    desert:['Le puits','Les falaises','L’oasis'],space:['La ceinture','La station','L’éclipse'],
    snow:['Le col','La corniche','Le sommet'],city:['Les quais','La passerelle','La citadelle'],
    forest:['La clairière','Les racines','La canopée'],volcano:['La coulée','Les scories','Le cratère'],
    ocean:['Les coraux','La faille','Le grand bleu']
  }[plan.biome]||['La traverse','Le passage','Le dernier seuil']
  const names=[motifs[0].name,...stops,'Les hauteurs','Le refuge']
  input.worlds=base.worlds.map(({landmark,motion,motif,...w},i)=>({
    ...w,...(plan.biome?{biome:plan.biome,water:false}:{}),...(plan.weather?{weather:plan.weather}:{}),...(i===0&&plan.setting?{motif:plan.setting}:{}),name:names[i],sky,near:near[i%3],far:far[(i+Math.floor(i/3))%3],seed:(seed+i)>>>0
  }))
  return compose(input,seed)
}
