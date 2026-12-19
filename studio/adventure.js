import {fold} from './language.js'
import {readIdea} from './story.js'
import {stream} from './seed.js'

// A route grammar describes the opening interaction, the later power,
// and a weighted bag of obstacles. Explicit templates keep their own rules.
export const courses={
 push:['ice','gwgh!gpc',7],
 slide:['ice','gGwf!gGh',10],
 climb:['magnet','pgpwhGfg',8],
 escape:['gravity','wgh!fgGc',11],
 deliver:['magnet','gwhGpfhc',9],
 leap:['gravity','pgGfgphG',8],
 collect:['magnet','wfgGp!gc',7],
 mend:['beat','hcgpf!gw',9],
 rhythm:['beat','!gh!wfGp',10],
 defend:['saber','wcgc!fwh',10]
}
export function family(idea){
 const words=fold(idea),{story,predicate}=readIdea(idea)
 const action=fold(predicate||'')
 if(/^(pousse|roule|deplace)$/.test(action))return 'push'
 if(/^(grimpe|escalade)$/.test(action))return 'climb'
 if(/^(fuis|evite|esquive)$/.test(action))return 'escape'
 if(/^(range|trie|recupere|ramasse)$/.test(action))return 'collect'
 if(story.effect==='send')return 'deliver'
 if(/^(saute|bondis)$/.test(action)||/\b(sautant|jumping|bondissant)\b/.test(words))return 'leap'
 if(/^(glisse|patine)$/.test(action)||/\b(glissant|sliding|skating)\b/.test(words))return 'slide'
 if(story.effect==='pulse'||/\b(jazz|rythme|music|musique|beat)\b/.test(words))return 'rhythm'
 if(story.effect==='mend')return 'mend'
 if(story.effect==='break')return 'defend'
 return 'collect'
}
export function adapt(base,idea,seed){
 const challenge=family(idea),[power,bag,count]=courses[challenge]
 const next=stream(seed,'adventure')
 const worlds=base.worlds.map((w,index)=>{
   const length=count+next(3)
   let track='',heights='',height=0
   for(let i=0;i<length;i++){
     track+=i===0&&!index?'w':bag[next(bag.length)]
     height=challenge==='climb'?Math.min(3,i%4===0?Math.max(0,height-1):height+1):
       Math.max(0,Math.min(3,height+next(3)-1))
     heights+=height
   }
   return {...w,track,heights}
 })
 const words=fold(idea)
 const kind=/\b(arc|bow|archer)\b/.test(words)?'bow':/\b(epee|lame|blade|sword|sabre)\b/.test(words)?'blade':
   /\b(orb|orbe)\b/.test(words)?'orb':({defend:'blade',mend:'orb',escape:'bow'})[challenge]
 return {...base,worlds,challenge,power,...(kind?{weapon:{kind}}:{})}
}
