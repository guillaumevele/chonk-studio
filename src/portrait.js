// Named designs fit the Studio cartridge grid. No asset lookup or mutable RNG.
function hash(text){
  let h=2166136261
  for(const c of text.trim().normalize('NFC').toLowerCase())h=Math.imul(h^c.codePointAt(0),16777619)
  h=Math.imul(h^(h>>>16),0x7feb352d)
  h=Math.imul(h^(h>>>15),0x846ca68b)
  return (h^(h>>>16))>>>0
}
const species=[
  ['lapin',/lapin|bunny|rabbit/],['ours',/ours|bear/],['renard',/renard|fox/],
  ['chat',/chat|felin|matou|chonk|\bcat\b|kitten/],['robot',/robot|allie|assistant|antenne/],
  ['monstre',/monstre|monster|corne|ennemi|boss|dents/],['oiseau',/oiseau|bird|poussin|chouette/]
]
const outfits=[
  ['aucun',/sans accessoire|no accessory/],['couronne',/couronne|crown/],
  ['écharpe',/echarpe|scarf/],['collier',/collier|necklace|collar/],
  ['nœud',/noeud|nœud|bow tie/],['bandeau',/bandeau|headband/]
]
const swatches=[
  [/bleu|blue/,['#141c42','#3159bc','#6ec8ff','#fff8dc']],
  [/rose|pink/,['#301734','#c44279','#ff98b7','#fff2d6']],
  [/vert|green|menthe/,['#102b30','#07877c','#75ecc1','#fff9d6']],
  [/orange|roux/,['#32192b','#df4a22','#ffaa37','#fff0c1']],
  [/violet|purple/,['#221535','#7950c6','#cba2ff','#fff9d9']],
  [/rouge|red\b/,['#2d1024','#ca2036','#ff7360','#fff2c9']],
  [/jaune|yellow|dore/,['#30202d','#c66320','#ffce46','#fffce5']],
  [/blanc|white/,['#182331','#7385a1','#d8e6fa','#fffef8']]
]
export function portrait(name,description=''){
  const d=description.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  const seed=hash(name),pick=(list,shift)=>list[(seed>>>shift)%list.length]
  const [type]=species.find(([,re])=>re.test(d))||pick(species,0)
  const [accessoire]=outfits.find(([,re])=>re.test(d))||pick(outfits.slice(1),5)
  const [,palette]=swatches.find(([re])=>re.test(d))||pick(swatches,9)
  const g=Array.from({length:16},()=>Array(18).fill('.'))
  function stamp(x,y,...rows){
    rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(v!=='.'&&g[y+j]&&x+i>=0&&x+i<18)g[y+j][x+i]=v}))
  }
  const mirror=(x,y,...rows)=>{
    stamp(x,y,...rows)
    stamp(18-x-rows[0].length,y,...rows.map(r=>[...r].reverse().join('')))
  }
  const big=/gros|massif|chonk|enorme|big/.test(d)
  const small=/petit|chaton|minuscule|tiny/.test(d)
  const wide=big?7:small?5:5+((seed>>>12)%2)
  const box=type==='robot'
  const ears=!/sans oreilles|no ears/.test(d)
  if(ears){
    if(type==='lapin')mirror(4,0,'.00.','0220','0230','0230','0230','0120','0000')
    if(type==='ours')mirror(2,2,'.000.','02220','02120','02120','.000.')
    if(type==='chat'||type==='renard')mirror(type==='chat'?3:2,1,'0....','00...','020..','0210.','02110','01110')
    if(type==='monstre')mirror(3,1,'..0.','.03.','0320','0210','0110')
    if(type==='oiseau')stamp(7,1,'..00.','.0200','02220','.0110')
    if(box)stamp(7,0,'.00.','0330','.00.','.00.','.00.')
  }
  if(!/sans queue|no tail/.test(d)&&/chat|renard/.test(type))stamp(0,8,'00...','030..','0320.','0220.','.0210','..000')
  for(let y=4;y<=13;y++){
    const r=wide-(box?(y===4||y===13?1:0):[2,1,0,0,0,0,0,1,1,2][y-4])
    const shade=y===4||y===13?'0':y>=11?'1':'2'
    stamp(9-r,y,'0'+shade.repeat(2*r-2)+'0')
  }
  if(/aile|volant|wing/.test(d))mirror(0,7,'00..','030.','0330','0230','.020','..00')
  mirror(5,13,'0110','0120','0000')
  if(box)stamp(5,6,'00000000','03300330','02200220','00000000')
  else {
    const gap=Math.min(wide-3,1+((seed>>>16)&1))
    if(type==='renard'||type==='ours')mirror(5,8,'33..','3333','.333')
    if(type==='oiseau')mirror(5,6,'333.','3333','333.')
    mirror(8-gap,7,'0','0')
    stamp(8,9,...(type==='oiseau'?['11','10']:type==='monstre'?['00','33']:['00','33']))
    if(seed&0x20000)mirror(9-wide+1,9,'1')
  }
  // The forelock, paws and cheek markings vary independently of the species.
  if(seed&0x100000)mirror(6,14,'3')
  if(seed&0x200000)mirror(7,6,'1')
  if(seed&0x400000)mirror(6,10,'1')
  if(seed&0x800000)stamp(8,6,'3')
  if(seed&0x1000000)mirror(7,12,'2')
  stamp(7,11,'3333','3333','0330')
  if(seed&0x40000)stamp(8,5,'11')
  if(seed&0x80000)stamp(6,5,'1')
  if(accessoire==='couronne')stamp(5,0,'0..00..0','30.33.03','23322332','12233221','00000000')
  if(accessoire==='écharpe')stamp(3,11,'.0000000000.','011133311110','03220000000.','0210........','000.........')
  if(accessoire==='collier')stamp(5,11,'00000000','..0330..','...00...')
  if(accessoire==='nœud')stamp(5,11,'00....00','03100130','01133110','00....00')
  if(accessoire==='bandeau')stamp(2,5,'..1111331111..','110000000000..','01............')
  const pixels=g.map(row=>row.join(''))
  return {nom:name,type,accessoire,pixels,palette:[...palette],largeur:18,hauteur:16,description}
}
