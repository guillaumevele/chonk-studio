// The subject, setting and action are independent. Changing a verb should
// change the interaction without turning the hero into another animal.
import {parseAction,fold as clean} from './language.js'
import {seedOf} from './seed.js'
const rows=s=>{
  const a=s.split('/'),width=Math.max(8,...a.map(r=>r.length))
  return a.map(r=>r.padEnd(width,'.'))
}
const actors={
 hérisson:'.....2..2/...2.22.22.2/..2222222222/.122122122222/.2222222223332/22122122330332/122222233303332/2212212233333330/.2222222223322/..1111111111/...22....22',
 bouilloire:'.....111111/....13....11/...13......11/....2222222/....3333333...22/.112222222221.32/121332222222223/12133202202322/1213320220232/.112322222221/...122222221/...111111111/....11...11',
 parapluie:'.......1/.......2/....2222222/..22333222222/.2233322221122/222332222211122/221112211122112/2...2..3..2...2/.......3/.......3/.......3/....2..3/....2222/.....22',
 cactus:'.....2222/....233222/....232222/22..230202..22/23..232222..32/23..232222..32/22222222222222/.111232222111/....232222/....232222/....222222/....111111/....22..22',
 champignon:'.....22222/...223322222/..22333222332/.2223322223322/222222332222222/233222332222332/222222222222222/.1113333333111/....3303303/....3303303/....3333333/....22...22',
 apicultrice:'.....33333/...333333333/.3333333333333/..11111111111/..12333333321/..12303330321/..12303330321/..12233333221/..11111111111/...333222333/..33222222233/..11333333311/....3333333/....11...11',

 escargot:'..........2..2/..........0..0/...11111..2002/..1223221.2222/.12311121.20320/.1212212102222/.121321212222/.122111222222/..1111122222/.23333333333/2222222222222',
 abeille:'..33..33...0..0/.3233323...0.0/.322323..22222/..3323222222222/.02002002223020/002002002220020/.0200200222222/..20020022200/...0000000/...0.0..0',
 astronaute:'....333333/...32222223/..3300000023/..3023332003/..3033200003/..3000000003/.1123333332/.1132222023/.1133300333/..033333330/..332...233/..000...000',
 pingouin:'....2222/...222222/..22233222/..11111111/.2222222222/..113330133/..1133301222/.111333332/.1313333331/111333333311/..13333331/..222..222',
 sorcière:'......11/.....1211/....122.11/...12221/...23332/111111111111/..1322321/..1320301/..1133311/..122221/...1221/..111111/...00.00',
 grenouille:'..222....222/.23332..23332/.230322223032/.233322223332/..2222222222/..2000000002/...33333333/..222332222/.22123332122/2222233322222/11..22222..11/222.......222',
 taupe:'....11111/...1211121/..111111111/..1130313031/.11130313031/.111132222222/.11113322333/33111133311133/32311111111323/33311111111333/...22....22',
 méduse:'....33333/...3222223/..323322223/.32322222223/.32222222223/3220222220223/3220222220223/2222222222222/.11333133311/..2..3.3..2/.2..3...3..2/.2...3.3...2/..2..3.3..2',
 dragon:'......3...3/..1...23.32/.121..22222/12221222022222/12111222022322/1.21122222222/...2222333/2..12223332/22.12223332/.222222331/...222222/...11..11',
 luciole:'........0..0/..33....0.0/.3233..22222/..32230220320/...3300220320/..1100022222/.233211111/2333320.0/2333320.0/.2332/..22',
 train:'..00...333333/.2222..200002/..11...203302/..11...203302/.322222222222/.222222222222/..11111111111/.333333333333/..010..010.01/..111..111.11',
 tatou:'.....11111/....1333321/...132212221/..13221221221/.1322122122121/.12212212212233/..11111111130333/..221..221..33322/...00...00',
}
const hats={
 boulanger:'..333.333/...33333333/..333333333/...3333333',
 pompière:'....22222/...2223322/..222233222/.11111111111',
 horloger:'...111111/...122221/...122331/.1111111111',
 facteur:'....222222/...22333222/...22222222/...111111111',
 bibliothécaire:'....21112/...2111112/..211111112/..111333111',
 veilleur:'.....1111/...12233221/...11122111/..1111111111',
 saxophoniste:'...111111/...122221/...122221/.11111111111',

 gardienne:'...222222/..23333332/...222222/...11111111',
 archiviste:'....11111/...1222211/..112332211/..113333311',
 plongeuse:'.......32/...2222221/..222333221/..221111122',
 marin:'..333333333/...3332333/...3222223/...11111111',
 enfant:'...222222/...2222222/...111111111/..11333331',
 forgeronne:'..22.22222/.2122211121/..112222211/..133333331'
}
for(const [role,hat] of Object.entries(hats))actors[role]=hat+
 (role==='plongeuse'?'/..103303301/..100000001/..112222211':'/..130333031/..130333031/...3333333')+
 '/...122221/..212333121/..312222131/...111111/...11..11/..222..222'
// Silhouettes are picked from the subject alone. An unlisted species can
// share a body plan, but the idea still supplies its name and colour seed.
const bodies=[
 ['lynx fennec tigre panthère lion lionne puma loup wolf tiger', '..2.......2/..22.....22/..212222212/..122222221/..2330230332/..2330230332/..122333221/2..1110011/2..2223222/.211223221/..11222221/...22...22'],
 ['loutre blaireau castor vison belette furet raton otter badger', '...11....11/...22222222/..1223333221/..1230330321/..1233333321/..1123003211/...11133111/....1223321/2...1223321/12221122321/.1111122221/....11...11'],
 ['hibou chouette aigle corbeau poussin owl eagle crow', '.2.........2/.22222222222/..122222221/.13333333331/1330033300331/1330032300331/.13332223331/.21222222212/2213323233122/2212323232122/.21133333112/..111111111/...22...22'],
 ['scarabée fourmi insecte coccinelle papillon beetle ant bug', '..2.....2/...2...2/...22222/..2303032/.212222212/2.1223221.2/.212232212/..1223221/.212232212/2.1111111.2/...2...2/..22...22'],
 ['raie poisson poisson-lanterne requin carpe thon sirène dauphin baleine fish shark ray whale anglerfish','.......222/......2...3/..2..122..33/2.22222222/22.22233332/22222230332/22222230332/22.12233332/2..1112221/.....221/....11'],
 ['crabe homard écrevisse crab lobster','2.2......2.2/222......222/.2..3..3..2/.2..0..0..2/..22222222/.2222332222/.1222222221/2.11111111.2/.2.2....2.2/2.2......2.2'],
 ['golem yéti géant troll yeti giant', '....111111/...12222121/...13333331/..112303021/..111111111/.211223322112/12211222211221/11211221211211/11111222211111/22.11111111.22/11.122..221.11/...111..111/..2222..2222'],
 ['pilote mécanicien mécanicienne skieuse coursier pirate chevalier garde capitaine explorateur voyageuse voleur mécanicienne pilot engineer knight courier', '....22222/...2322222/..232222222/..1111111111/..133033031/..133033031/...1113331/..222222222/.3211131123/.3211121123/...1111111/...22..22/..111..111']
]
const drawings={
 bee:actors.abeille,dragon:actors.dragon,
 hedge:'..222..222/.2332223322/22322322232/23222232222/22232222232/12222222221/11111111111/..11....11',
 rotor:'.....33/....233/....22/33..11..222/22213312333/...1111/....22/...332/...33',
 axe:'...2222/..233323/..2332233/..2222223/....11.33/...21/..21/.21/11',
 pier:'.11.....11/.21.....21/33333333333/11111111111/.21.....21/.21.33..21/3322..33222/..33..22.33',
 lodge:'.....3/....232/...23332/..2222222/.211111112/11323232311/.131111131/.122232221/.131121131/.111121111',
 hospital:'...22222/...22322/.222333222/.222232222/13333333331/13233233231/13333333331/13231113231/13331213331/11111111111',
 helmet:'...22222/..2333222/.233222222/22222222222/11000000011/12133033121/12100000121/12121212121/.111111111',
 pan:'...3..3/..3..3/...3..3/.........33/2222222233/133333331/.1222221/..11111',
 owl:bodies.find(([words])=>words.split(' ').includes('owl'))[1],hedgehog:actors.hérisson,
 blade:'.........33/........323/.......3231/......3231/.....3231/.2..3231/..23231/...211/..212/.21..2/11',
 doorway:'..1111111/.122222221/12333333221/12311111321/12310001321/12310001321/12310031321/12310001321/12310001321/11111111111',
 mountain:'.....3/....333/...33333/..333.333/.232222232/22222222222/12222122221/11111111111',
 island:'......22/....2223222/...22.13.22/.....13/.....13/..3333333/.322222223/11111111111/..22..22..2/22..22..22',
 storm:'...3333/..3222233/.322222223/32222222223/11113311111/...33..2../..33333.2/..2.33/2..33..2/...3',
 factory:'.......111/.......131/.......121/...2..2121/..32.32121/.322322221/1222222221/1233233231/1222222221/1111111111',
 ghost:'...3333/..333333/.33333333/.30333033/.30333033/.33333333/.33222233/3333333333/33.3333.33/3...33...3',
 drum:'...1....1/....1..1/22222222222/33333333333/12111211121/11212121211/11121112111/22222222222/33333333333',
 crate:'11111111111/13333333331/13211111231/13121112131/13112121131/13111211131/13112121131/13121112131/13211111231/13333333331/11111111111',
 snake:'.......2222/......233332/......230302/.......2222/........12/..2222..12/.211112112/12....222/...222111/..21122222',
 ladder:'12......12/1233333312/12......12/12......12/1233333312/12......12/12......12/1233333312/12......12',
 book:'111111111111/122223222221/123323233321/122223222221/123323233321/122223222221/122223222221/111113111111/.3333333333',
 table:'333333333333/222222222222/.1111111111/.22......22/.22......22/.22......22/.22......22/.11......11',
 jar:'..1111111/..3333333/...22222/..3111113/.331121113/.311222113/.312332213/.311222113/.311212113/..3333333',
 cat:'22......22/232....232/2222222222/2233223322/2200220022/2233223322/2222112222/.22333322/...2222',
 medal:'11....11/122..221/.122221/...22/..3333/.322223/32233223/32233223/.322223/..3333',
 croissant:'...222222/...2333322/..32211223/.322....223/322......223/22........22/12........21/.1........1',

 bridge:'..1......1/..1......1/.1211111121/1.1......1.1/222222222222/111333333111/111......111/11........11/11........11',
 star:'.....2/....232/....232/22223332222/.233333332/..2333322/...23232/..222.222/..21...12',
 drop:'....33/...3322/..333222/.33322221/.33222221/.32222211/.22222111/..221111/...1111',
 orb:'...3333/..332222/.33222221/3322222211/3222222211/3222222111/.22222111/..211111/...1111',
 flower:'...333/...323/.3322233/.3223223/.3322233/...323/...313/..2122/..111',
 mushroom:'...2222/..223322/.32233223/2222222222/3333333333/...1331/...1331/..113311',
 hour:'...3333/..31..13/.31.22.13/31..22..13/31..222213/.31....13/..31..13/...3333',
 rock:'...1111/..133332/.13332221/1322222211/1222212211/1222111111/.11111111/..111111',
 rocket:'....33/...3333/..322223/..323323/..323323/..322223/.21222212/2112222112/...1111/...2..2/...3..3',
 lamp:'....11/..122221/.13333331/.13222231/.13222231/.13333331/..122221/...1111/....11',
 egg:'....33/...3332/..332322/..333222/.33222221/.33322221/.32222211/..222211/...1111',
 roof:'.........22/....3....12/...323...12/..32223..12/.3222223222/322222223222/000000000000/.1113311111/.1313311331/.1110011331/.1110011111',
 letter:'000000000000/032222222230/013222222310/011322223110/011132231110/011113311110/011111111110/000000000000',
 hive:'....11/...23332/..2222222/.333333333/.222222222/33333333333/22220002222/33330003333/.222000222/..1111111',
 note:'...2222222/...2333332/...2.....2/...2.....2/...2.....2/.222...222/2322..2322/222...222',
 bread:'..33333333/.3223223223/322232232223/322222222223/.3222222223/.3222222223/.3111111113/.3333333333',
 ice:'.....33/...33233/..3322233/.332222233/33211122333/22211112222/.112221111/..111111',
 fire:'.....2/....22/..2.222/..222222.2/.222332222/.223333222/12233333221/.112333211/..111111',
 slug:'........2..2/........0..0/..222...2222/.23332..20220/232223222222/22222222222/.111111111/33333333333',
 clock:'...22222/..2333332/.233303332/23333033332/23033000302/23333333332/.233333332/..2333332/...22222',
 lily:'....3.3/..2333332/...23332/....222/.....1/222..122222/.332223332/..111111',
 cocoa:'33333333333/32111211112/32131213112/32111211112/32222222222/32111211112/32131213112/32111211112/22222222222',
 tower:'....22/...2332/..222222/..133331/.22222222/...2332/...2232/..233332/..222222/.11111111',
 cloud:'....333/...33333/..3333333/.333333333/333333333333/322222222223/.2222222222/..11111111',
 gear:'....22/.2..22..2/2222222222/.22333322/2223003222/2223003222/.22333322/2222222222/.2..22..2/....22',
 wall:'333333333333/220222220222/110111110111/000000000000/222220222222/111110111111/000000000000/220222220222',
 kite:'....3/...323/..32223/.3222223/322222223/.1112221/..11121/...111/....1/....22/...2',
 crystal:'....33/...3233/..322233/.32222233/3222112233/.22111122/..211112/...2112/....11',
 train:actors.train,
 bell:'....22/...2332/..233222/..232222/..232222/.23222222/3333333333/....22',
 tree:'....33/...3233/..322233/...2222/..322233/.32222233/3222222233/....11/....11',
 boat:'.....3/....23/...223/..2223/.22223/33333333333/.222222222/..1111111'
}
// Compact vocabulary. Each entry describes an object, never a whole prompt.
const places=[
 [/ruche|beehive|\bhive\b/,'Ruche','hive','dawn','towers','sun','moth'],
 [/banquise|glacier|iceberg|ice floe/,'Banquise','ice','polar','peaks','aurora','comet'],
 [/englouti|sunken/,'Cadran noyé','clock','polar','clocks','moon','jelly','reef'],
 [/horloge|clock|usine|factory/,'Horloge','clock','night','clocks','gears','windmill'],
 [/toit|rooftop|\brain\b|pluie/,'Toits','roof','night','city','moon','pulse'],
 [/marais|nenuphar|marsh|lilies/,'Marais','lily','mint','peaks','moon','moth','lilies'],
 [/chocolat|chocolate/,'Chocolat','cocoa','ember','peaks','sun','volcano'],
 [/pain\b|bread/,'Pain','bread','violet','peaks','planets','comet'],
 [/limace|slug/,'Potager','slug','mint','peaks','sun','moth'],
 [/\btrain\b|railway/,'Train','train','night','city','moon','kite'],
 [/nuage|cloud/,'Nuages','cloud','dawn','towers','clouds','comet'],
 [/digue|seawall/,'Digue','wall','dawn','ships','sun','manta'],
 [/cerf-volant|\bkite\b/,'Cerf-volant','kite','mint','peaks','sun','kite'],
 [/cristal|crystal/,'Cristal','tree','night','crystals','moon','moth'],
 [/phares?|lighthouses?/,'Phare','tower','polar','ships','moon','whale'],
 [/bateau|boats?|ship/,'Bateaux','boat','night','ships','moon','manta']
]
// Explicit geography takes priority over an occupation or a collectible.
// Each family also has its own moving layers and floor in livingWorld.
const interiors=[
 ['kitchen',/\b(cuisine|kitchen|boulangerie|bakery|cantine|restaurant|patisserie)\b/,'Cuisine','dawn','table','pulse'],
 ['library',/\b(bibliotheque|bibliothecaire|library|librar(y|ian)|archive[s]?|librairie|bookshop)\b/,'Bibliothèque','violet','book','moth'],
 ['museum',/\b(musee|museum|galerie|gallery|exposition|statues?)\b/,'Musée','polar','jar','pulse'],
 ['workshop',/\b(atelier|workshop|pendule|rouages?|clockwork|gears?|moulin|fabrique)\b/,'Atelier','ember','gear','windmill'],
 ['metro',/\b(metro|subway|underground|gare|station de train|train station|railway station|(?<!space )station(?! spatiale))\b/,'Métro','polar','train','pulse'],
 ['club',/\b(jazz|club|concert|theatre|studio|disco)\b/,'Scène','violet','note','pulse'],
 ['hall',/\b(immeuble|building|grenier|attic|salle|couloir|hall|corridor|palais|interieur|indoors?)\b/,'Galerie','dawn','wall','moth']
]
const habitats=[
 ['garden',/\b(potager|verger|orchard|garden|jardin)\b/,'Verger','mint','flower','moth'],
 ['city',/\b(marche|market|paris|toits?|rooftops?)\b/,'Toits','dawn','roof','pulse'],
 ['snow',/\b(neiges?|enneige\w*|glac(?:e[es]?|ier\w*|ial\w*)|gel[eé]\w*|banquise|givre\w*|hiver|polaire|arctique|icebergs?|blizzards?|snow\w*|ice|icy|frozen|winter|arctic)\b/,'Neige','polar','ice','comet'],
 ['desert',/\b(desert\w*|dunes?|sabl\w*|sahar\w*|oasis|sand\w*|aride)\b/,'Dunes','dawn',null,'kite'],
 ['ocean',/\b(abyss\w*|fond[s]? (?:de (?:la |l.)?|des )?(?:mer\w*|ocean\w*|marin\w*)|profondeurs?|sous[- ]marin\w*|sous l.eau|sous la mer|englouti\w*|underwater|under (?:the )?(?:sea|waves|ocean)|seabed|deep sea|ocean floor)\b/,'Abysses','polar',null,'jelly'],
 ['volcano',/\b(volcan\w*|lave|lava|magma|crater\w*|eruption\w*)\b/,'Volcan','ember','fire','volcano'],
 ['forest',/\b(foret\w*|bois|jungle|sylve|forest\w*|woods?|woodland|bambou\w*|bamboo)\b/,'Forêt','mint','tree','moth'],
 ['city',/\b(villes?|city|cities|urban\w*|urbain\w*|cites?|metropol\w*|gratte-ciel|skyscrapers?|rues?)\b/,'Ville','night','roof','pulse'],
 ['space',/\b(espace|cosmo\w*|spatial\w*|galax\w*|orbit\w*|planet\w*|space|nebuleuse|asteroid\w*)\b/,'Orbite','violet',null,'comet'],
 ['night',/\b(nuit\w*|minuit|nocturn\w*|clair de lune|night\w*|midnight|moonlight)\b/,'Minuit','night',null,'moth'],
 ['space',/\b(astronaut\w*|etoiles?|stars?|cometes?)\b/,'Étoiles','violet',null,'comet']
]
const icons={
 hedge:'haie buisson hedge bush',rotor:'helice rotor propeller',axe:'hache axe',pier:'quai jetee ponton pier dock',
 lodge:'hotel hameau auberge hamlet inn',hospital:'hopital hopitaux hospital',helmet:'ennemi adversaire enemy rival',
 pan:'cuisine poele casserole kitchen pan',
 owl:'hibou hiboux chouette owl',hedgehog:'herisson hedgehog',blade:'epee sword lame blade sabre',
 doorway:'porte entree sortie door entrance exit',mountain:'montagne sommet mountain summit',island:'ile island',
 storm:'orage tempete storm',factory:'usine hangar factory',crate:'caisse boite crate box',snake:'serpent snake',ghost:'fantome ghost monstre monster',drum:'tambour drum',ladder:'echelle ladder',bee:'abeille bee',dragon:'dragon',slug:'limace slug',roof:'toit roof maison house immeuble building marche market',book:'livre book',table:'table',jar:'bocal jar miel honey',cat:'chat chaton cat kitten',medal:'medaille medal',croissant:'croissant',gear:'rouage gear mecanisme machine',bridge:'pont bridge',star:'etoile star etincelle spark',drop:'goutte larme drop',orb:'boule perle bulle bille oeil orb pearl bubble ball',egg:'œuf oeuf egg',mushroom:'champignon mushroom',rock:'rocher pierre stone rock asteroid asteroide',rocket:'fusee rocket vaisseau spacecraft',lamp:'lampe lanterne lumiere lamp',flower:'potager jardin garden fleur flower plante pousse graine plant seed shoot',hour:'aiguille montre',letter:'lettre letter courrier mail',hive:'ruche hive',note:'rythme musique note music beat',bread:'pain bread',ice:'banquise glace neige ice snow',fire:'flamme feu lave volcan fire',clock:'horloge cadran clock',tower:'phare tour lighthouse',cloud:'nuage cloud',kite:'cerf-volant kite',boat:'bateau boat ship',wall:'digue mur wall',bell:'cloche bell',tree:'arbre tree foret forest',crystal:'cristal cristaux crystal'}
const names={hedgehog:'hérisson',kettle:'bouilloire',umbrella:'parapluie',mushroom:'champignon',beekeeper:'apicultrice',apiculteur:'apicultrice',watchmaker:'horloger',horlogère:'horloger',baker:'boulanger',boulangère:'boulanger',librarian:'bibliothécaire',firefighter:'pompière',pompier:'pompière',postman:'facteur',factrice:'facteur',saxophonist:'saxophoniste',snail:'escargot',bee:'abeille',astronaut:'astronaute',penguin:'pingouin',witch:'sorcière',frog:'grenouille',mole:'taupe',jellyfish:'méduse',firefly:'luciole',armadillo:'tatou',diver:'plongeuse',child:'enfant',sailor:'marin'}
const cap=s=>s.slice(0,1).toUpperCase()+s.slice(1)
const fit=s=>s.slice(0,22).replace(/[\ud800-\udbff]$/,'').trim()
const subjects=[...Object.keys(actors),'renard','fox','robot','chat','cat','ours','bear','lapin','rabbit','oiseau','bird','monstre',...Object.keys(names)]
// Unrecognised nouns become a woven crest. Its geometry depends on the noun,
// independently of the seed used to choose the level and the musical score.
function crest(noun){
  const h=seedOf(noun)
  return Array.from({length:10},(_,i)=>{
    const half=Array.from({length:5},(_,j)=>j===4?'3':(h>>((4*i+j)%31))&1?'2':j>1?'1':'.').join('')
    return half+[...half].reverse().join('')
  })
}
export function readIdea(idea){
  const tokens=idea.match(/[\p{L}\p{M}\p{N}-]+/gu)||[]
  const parsed=parseAction(tokens)
  const words=clean(idea)
  const {indices,action,object}=parsed
  const head=indices.filter(i=>i<(parsed.i??tokens.length))
  const noun=tokens[head[0]]||tokens[indices[0]]||tokens[0]||'Signal'
  const actor=subjects.find(n=>clean(n)===clean(noun))
  const subject=actor||fit(noun)
  const locations=words.split(/\b(?:dans|sur|sous|entre|vers|en|au|aux|in|under|inside|across|through) +/).slice(1)
  // An explicit location outranks the occupation and any carried object.
  const room=interiors.find(([,pattern])=>pattern.test(words))
  const explicit=locations.map(part=>[...interiors,...habitats].find(([id,re])=>id!=='night'&&re.test(part))).find(Boolean)
  const destination=action?.[0].startsWith('Traverse ')?habitats.find(([,re])=>re.test(clean(object))):null
  const habitat=destination||((!explicit||explicit[0]==='hall')&&room&&room[0]!=='hall'?room:
    (!explicit||explicit[0]==='hall')&&/\b(astronaut\w*|station spatiale)\b/.test(words)?habitats.find(([id])=>id==='space'):
    explicit||room||habitats.find(([,pattern])=>pattern.test(words)))
  const biome=habitat?.[0]||(/\b(pluie|orage|pluvieux|rainy?|rain|storm)\b/.test(words)?'city':undefined)
  const found=places.find(([pattern])=>pattern.test(words))
  const place=habitat?[habitat[1],habitat[2],habitat[4],habitat[3],biome==='city'?'city':'peaks',
    biome==='space'?'planets':biome==='night'||biome==='city'?'moon':'clouds',habitat[5]]:found
  const last=tokens[indices.at(-1)]||noun
  const setting=place?.[1]||fit(cap(last))
  const lead=cap(actor||fit(noun))
  const tail=tokens[head[1]]
  const role=tail&&head[1]===head[0]+1&&/^(dj|.*(?:eur|ier|iere|icienne|euse|iste|ante|ant|ere|er|or))$/.test(clean(tail))
  const title=[role&&lead+' '+tail,clean(lead)!==clean(setting)&&lead+' · '+setting,lead].find(s=>s&&s.length<=22)
  const prop=/\b(bocal|jar)\b/.test(words)?'jar':object&&Object.keys(icons).find(k=>icons[k].split(' ').some(n=>clean(object)===n||clean(object)===n+'s'))
  const story={subject,action:action||['Explore','Explore'],effect:parsed.effect||'light',
    prop:prop?rows(drawings[prop]):crest(object||setting)}
  // A named but unknown subject gets a walker wearing its own woven crest.
  const walker=[...crest(noun).slice(0,4),'1333333331','1300330031','1300330031','1222222221','.11111111.','..22..22..']
  const body=bodies.find(([list])=>list.split(' ').includes(subject.toLowerCase()))
  const shape=names[actor]||subject
  let figure=Object.hasOwn(actors,shape)?rows(actors[shape]):body?rows(body[1]):!actor?walker:null
  // Accessories are anchored to the same silhouette in every generated pose.
  if(figure){
    const tool=({
      bibliothécaire:['111111','132231','132231','133331','111111'],
      horloger:['.222.','23032','23302','23332','.222.'],
      facteur:['111111','132231','123321','122221','111111'],
      saxophoniste:['2....','22...','.2.22','.2.32','.222.'],
      pompière:['..22.','22222','..11.','..11.','..11.']
    })[shape]||(/^(facteur|factrice|postman|courier)$/.test(clean(tail||''))?['111111','132231','123321','122221','111111']:null)
    if(tool){
      const offset=figure[0].length-2
      figure=figure.map((row,i)=>{
        const attachment=tool[i-figure.length+tool.length+1]
        return (attachment?row.slice(0,offset)+attachment:row).padEnd(offset+tool[0].length,'.').slice(0,18)
      })
    }
  }
  const symbol=place?.[2]||({night:'lamp',desert:'drop',ocean:'orb',space:'star'})[biome]
  const landmark=symbol?rows(drawings[symbol]):crest(setting)
  const seal=crest(idea)
  // A one-word request can name both the setting and the whole game.
  // Reserve a different outline for its crest, even after ink glints.
  if(seal.join()===landmark.join())seal[0]='....33....'
  return {unknownProp:!!object&&!prop,unknownHero:!actor&&!body,needsReview:!!parsed.needsReview||!action,title,story,place,setting,actor,figure,landmark,seal,verb:action,predicate:parsed.verb,biome,object,weather:/\b(pluie|orage|flaques?|storm|thunderstorm|pluvieux|rain|rainy)\b/.test(words)?'rain':undefined}
}
