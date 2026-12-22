import {z} from 'zod';
import {isDeepStrictEqual} from 'node:util';
import {mkdirSync,mkdtempSync,renameSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {atlas,ids,crossing,outfits,compile,canonical,schema,switches} from '../worlds/catalog.js';
import {adventures} from '../worlds/catalog.js';
import {brief,compose,remix} from '../worlds/compose.js';
import {quick,adventure,amend} from '../worlds/author.js';
import {tales} from '../worlds/tales.js';
import {expand,extendOptions} from '../worlds/expand.js';
import {pipeline,options} from '../worlds/pipeline.js';
import {playtest} from '../worlds/prove.js';
import {render,saveKey} from '../worlds/render.js';
import {refineArcade,refineWorld} from './refinement.js';

export function registerWorlds(server,root){
  const cache=new Map();
  const art=z.literal('print').optional().describe('Édition Estampe du monde 3D. Ne change ni les commandes ni les sauvegardes. Omettre pour le rendu standard.');
  const draft=z.string().uuid().describe('Identifiant du projet en mémoire. Après redémarrage, utiliser world_create avec le JSON sauvegardé.');
  const get=id=>{
    if(!cache.has(id))throw Error('Brouillon expiré. Renvoyer le projet à world_create.');
    return cache.get(id);
  };
  const save=(project,preserveIdentity=false)=>{
    project=canonical(preserveIdentity?project:{...project,projectId:project.projectId||randomUUID()});
    const config=compile(project),id=randomUUID();
    if(cache.size>=64)cache.delete(cache.keys().next().value);
    cache.set(id,{project,config});
    return {draft:id,project,missions:config.games,next:'world_playtest'};
  };
  function add(name,description,params,fn){
    server.tool(name,description,params,async args=>{
      try{return {content:[{type:'text',text:JSON.stringify(await fn(args))}]};}
      catch(e){return {isError:true,content:[{type:'text',text:JSON.stringify({error:e.message.slice(0,1200)})}]};}
    });
  }
  const arcade=z.object({
    game:z.enum(['fox','bank','claw','ray','midnight','trio']).default('midnight'),
    lang:z.enum(['fr','en']).default('fr'),
    level:z.number().int().min(1).max(3).default(1),
    seed:z.number().int().min(1).max(2147483647).default(37),
    cushion:z.literal('gold').optional().describe('Bande d’or après la première couronne, pour bank ou midnight.'),
    recipient:z.string().trim().min(1).max(16).regex(/^\p{L}[\p{L}\p{M}’' -]*$/u).optional().describe('Prénom sur la carte de fin de midnight, visible dans le fichier partagé.')
  }).strict();
  // Pass the object itself. Converting to a raw shape would silently strip unknown fields.
  server.registerTool('arcade_create',{
    description:'Créer et tester une cartouche de score hors ligne. midnight réunit le renard, le billard et la pince. Choisir fox, bank, claw ou ray pour un jeu seul, trio pour la sélection avec Nacre. Ajouter cushion="gold" au billard ou à midnight. Pour offrir midnight, recipient personnalise la carte postale finale. Renvoyer les champs de recipe, sans enveloppe, pour exporter une variante indépendante. Écrit le HTML, le projet et les mesures sous CHONK_OUTPUT.',
    inputSchema:arcade
  },async recipe=>{
    try{return {content:[{type:'text',text:JSON.stringify(await exportArcade(recipe))}]}}
    catch(e){return {isError:true,content:[{type:'text',text:e.message}]}}
  });
  async function exportArcade(recipe){
    if(recipe.cushion&&recipe.game!=='bank'&&recipe.game!=='midnight')
      throw Error('cushion requires bank or midnight.');
    if(recipe.recipient&&recipe.game!=='midnight')
      throw Error('recipient requires midnight.');
    const {testArcade,renderArcade}=await import('../arcade/export.js');
    const report=testArcade(recipe);
    if(report?.passed!==true)throw Error('Échec des contrôles arcade. Aucune cartouche créée.');
    const html=await renderArcade(recipe);
    const dir=join(root,'arcade-'+randomUUID());
    mkdirSync(root,{recursive:true});
    const tmp=mkdtempSync(join(root,'.writing-'));
    function output(name,data){
      writeFileSync(join(tmp,name),data,{flag:'wx'});
      return join(dir,name);
    }
    try{
      const receipt={
        page:output('jeu.html',html),
        project:output('projet.json',JSON.stringify(recipe,null,2)),
        proof:output('rapport.json',JSON.stringify(report,null,2)),
        report,recipe
      };
      renameSync(tmp,dir);
      return receipt;
    }catch(error){throw Error('Écriture incomplète dans '+tmp+' ('+error.code+')')}
  }
  add('world_catalog','Règles, héros, parcours de départ et jeux de score avec arcade_create.',{},async()=>({
    atlas,outfits,switches,
    editions:{tool:'world_optimize',guide:'Envoyer le projet JSON dans source ou son draft. edition refresh conserve les règles. edition remix fournit aussi une variante testée et un bilan par mission. Pour comparer, utiliser world_preview avec scene action sur chaque draft.',example:{edition:'remix',source:{mode:'studio',games:['watch','race']}}},
    arcade:{tool:'arcade_create',example:arcade.parse({}),gift:arcade.parse({cushion:'gold',recipient:'Lou'}),games:{fox:'Le facteur de minuit',bank:'Dernière bande',claw:'Sous la patte',ray:'Nacre',midnight:'Renard, billard et pince',trio:'Nacre, billard et pince'},
      guide:'Pour une partie courte, envoie directement les champs game, lang, level (1 à 3) et seed (1 à 2147483647). Avec midnight, gagne la carte du chat en terminant le défi du jour. Ajoute recipient pour la dédicace, cushion="gold" pour la bande d’or. Pour modifier la cartouche, réutilise projet.json dans arcade_create. Ce mode est indépendant des campagnes world_create.'},
    studio:{adventures,examples:[
      {project:{mode:'studio'},playNow:true},
      {project:{mode:'studio',adventure:'reef'},playNow:true},
      {project:{mode:'studio',games:[{id:'swim',rules:{rescue:'expedition',current:2}}]},playNow:true},
      {project:{mode:'studio',lang:'en',games:[{id:'watch',rules:{horde:2,arsenal:'ladder',station:'hall'}},'pulse','soar']},playNow:true},
      {project:{mode:'studio',games:[1,2,3].map(circuit=>({id:'race',seed:247,rules:{circuit,turbo:2}}))}},
      {project:{mode:'studio',games:['village','swim','pulse','brawl','race'],format:'campaign',difficulty:2,seed:403}},
      {project:{mode:'studio',games:['soar','bloom',{id:'forge',rules:{style:'guard',armor:2}}],seed:873}},
      {project:{mode:'studio',format:'branches',games:['bloom','forge','soar'],difficulty:2}}
    ],guide:[
     'Avec adventure reef, le récif mène au large ou au bassin des lys. Deux chemins se rejoignent au village et au concert des cloches. Les missions exportées sont modifiables.',
     'Sans games ni adventure, le courrier de Noé ouvre le jardin ou la fonderie selon ton pilotage. Avec games, compose 1 à 24 jeux indépendants ou une campagne.',
     'format branches lie les fins main et alt du premier chapitre aux deuxième et troisième chapitres. Les deux chemins convergent au quatrième s’il existe.',
     'Défis sur la couverture permet de choisir un pseudo et la difficulté (1 Détente, 2 Normal, 3 Expert). Classement local par jeu et niveau, sur ce navigateur. Les pseudos restent hors de l’export.',
     'Langue du jeu : project.lang = en ou fr. Pour créer dans les deux langues, garder le même projectId, fournir les récits personnalisés traduits dans chaque projet et changer lang. gift.lang règle la carte indépendamment.',
     'swim, rules.rescue="expedition" pour amarrer ou couper le filet, appeler la mère, répondre au petit et les guider. Le choix du filet modifie la passe. Les sorties haute et basse peuvent mener à deux suites via routes.when main et alt. Omettre rescue pour la plongée classique.',
     'watch, survie en vue subjective. Gauche et droite font pivoter, haut et bas déplacent. A tire, B recharge et libère une onde si prête. Rejoindre la balise dorée. rules.horde de 1 à 3. rules.arsenal choisit classic (carabine), ladder (rotation à chaque élimination), rapid, scatter ou precision. rules.station choisit platform ou hall (quai et billetterie). rules.survival=true active le défi Une seule vie avec tout armement.',
     'soar, hydravion. Vent de 1 à 3. Avant chaque arche, L, le bouton Looping ou la gâchette haute droite déclenche une boucle musicale facultative (+300 points). À gauche amerrir au port avec B, à droite larguer sur le bac avec A.',
     'bloom, puzzle de chemins. Taille garden de 1 à 3. A pour la luciole et B pour défaire. Seul ou à deux au dernier bassin.',
     'race, kart ou coupé. rules.circuit choisit la Corniche des agrumes (1), le Col des sapins (2) ou la Baie des néons (3). rules.snow peut valoir tracks uniquement sur le circuit 2. rules.turbo règle la durée du turbo de 1 à 3. A accélère, B freine, A + B en virage dérape. A + haut ou E utilise un objet. Bas ou R pour regarder derrière.',
     'forge, arène. Résistance armor de 1 à 3. style choice, pulse, guard ou dodge. Avec dodge, sors du cercle avant l’impact pour exposer le verrou. A frappe, B pare. Briser ou apaiser le gardien.',
     'Texte libre avec {hero} et {companion}. Personnalise les deux fins avec ending, alternate et finaleTitles. Préserve les gestes du moteur.',
     'Pour une variation, world_revise avec number et remix, par exemple {seed:89,color:"#e0583f"}. Pour obtenir des fichiers séparés, world_export avec split:true.'
    ]},
    crossing:{...crossing,example:{project:{projectId:'bac-rouge',name:'Le gant rouge',mode:'campaign',missions:[{id:'crossing',rules:{signal:'BAAB'}}]},playNow:true},
      guide:['Déplacement horizontal, A saute, B accroche un anneau. Deux issues selon le secours au baleineau.',
        'Les touches A et B répondent au chant. La graine change les hauteurs et le chant par défaut. La difficulté règle la tolérance rythmique et la tension du câble.',
        'Personnaliser avec mission dans world_revise. ending décrit la fin sans secours au baleineau.']},
    rpg:{example:{project:{mode:'rpg',biome:'grove'},playNow:true},biomes:Object.keys(tales),
      duelStyles:['3d','pixel'],templates:tales, edit:{first:{name:'Lina'},rival:{style:'trick'}},
      guide:["Pour jouer en 3D et combattre en pixel art, mettre duelStyle à pixel dans le récit ou dans edit. L’export des sprites requiert Chrome ou Chromium local.",
        'Définir un contexte et deux issues. Chaque ami a une réponse help et une réponse solo, avec label et reply.',
        'Les soins servent au combat ou à regagner la confiance. Le charme et deux soutiens permettent une trêve à partir du troisième tour.',
        'Personnaliser avec {hero}, {first}, {second}, {rival}, {blade}, {charm}, {tonic}. Une partie utilise toujours des règles locales.',
        'Plusieurs mondes : insérer {id:"rpg",episode:{biome:"summit"}} dans missions. Restaurer un projet depuis le JSON.']},
    expansion:{tool:'world_expand',example:{before:[1,3]},variants:['courier','memory','relay','duet'],
      guide:'Après world_create, fournir draft et les numéros à enrichir. pages accepte dialogues, objet, souvenir, biome et deux fins par escale. Le projet source est préservé. Utiliser world_optimize sur le nouveau draft.'},
    production:{example:{passes:3,batch:4},continueWith:'Relancer le même outil avec job uniquement.',
      recovery:'Les lots v3 sont recalculés dans reprise-v4 sans modifier les anciens rapports. Si la recette, le moteur ou une preuve a changé, vérifier original.json puis démarrer un nouveau lot avec world_create et le brouillon obtenu.',
      guide:'world_produce sans brouillon lance La ville qui oubliait la mer. Avec draft, vérifie ton propre projet. world_optimize teste des variantes de parcours. Travaux locaux, aucun fournisseur de modèle.'},
    library:{projectId:'pocket-univers',name:'Pocket Univers',mode:'library',missions:ids.map(id=>({id}))},
    design:['Relier la fin à la prochaine action. Garder les objectifs compatibles avec chaque moteur.','Préférer un héros commun en campagne. Décrire le rôle de son compagnon dans le récit.','La graine pilote le parcours. La couleur et les textes seuls ne changent pas la mécanique.','Chaque route offre un trait pour la mission suivante. Choisir deux destinations différentes, numérotées depuis 1.','Un moteur peut revenir avec une autre graine. Les trois tenues suivent les silhouettes prédéfinies.'],
    traits:{agile:'portée ou souplesse',steady:'tolérance ou protection',swift:'vitesse ou rattrapage'},
    next:'world_create'
  }));
  const publish=z.boolean().optional().describe('Écrire immédiatement les deux HTML locaux et le projet après contrôle. Aucune mise en ligne.');
  async function prepare(project,playNow){
    const created=save(project);
    if(!playNow)return created;
    const output=await exportWorld({draft:created.draft,console:true});
    return {...created,output,next:'world_preview'};
  }
  add('world_create','Jeux au choix avec games (watch FPS zombies, pulse, village, swim, brawl, race, escale, soar, bloom, forge, crossing). Langue du jeu via project.lang (en ou fr). Pour la campagne du récif, project={mode:"studio",adventure:"reef"}. Créer une aventure à embranchements avec project={mode:"studio"} ou une collection avec {mode:"studio",games:["forge","bloom","soar"]}. playNow=true ajoute les fichiers. RPG via {mode:"rpg",biome:"harbor"}.',{
    project:z.union([quick,schema,brief]),playNow:publish
  },({project,playNow})=>prepare(project.mode==='studio'?compose(project):project,playNow));
  add('world_expand','Créer une nouvelle campagne en ajoutant des escales jouables et des souvenirs aux missions du draft. Sans draft, composer le roman en 24 chapitres. Les numéros de route sont remappés.',{
    draft:draft.optional(),...extendOptions,playNow:publish
  },({draft,playNow,...opts})=>prepare(expand(draft?get(draft).project:null,opts),playNow));
  add('world_revise','Personnaliser un jeu avec remix (seed, rules, textes), modifier un RPG avec edit, ou remplacer une mission complète avec mission. L’ancienne version est préservée.',{
    clearRules:z.array(z.enum([...new Set(Object.values(switches).flat())])).min(1).optional().describe('Retirer les règles explicites indiquées de la mission. Utiliser seul, sans edit, mission ni remix.'),
    draft,number:z.number().int().min(1).max(24).optional(),mission:schema.shape.missions.element.optional(),edit:adventure.optional(),remix:remix.optional(),playNow:publish
  },({draft,number=1,mission,edit,remix:patch,clearRules,playNow})=>{
    if([edit,mission,patch,clearRules].filter(Boolean).length!==1||(edit||patch)&&!Object.keys(edit||patch).length)throw Error('Utiliser une seule opération parmi edit, remix, mission et clearRules.');
    const {project:p,config}=get(draft);
    function revised(next){
      if((edit||patch)&&isDeepStrictEqual(compile(next),config))throw Error('Aucun changement effectif du récit.');
      return prepare(next,playNow);
    }
    if(p.mode==='rpg'){
      if(number!==1||!edit)throw Error('Utiliser edit pour ce récit.');
      return revised(quick.parse(amend(p,edit)));
    }
    const before=p.missions[number-1];if(!before)throw Error('Mission absente');
    if(edit&&before.id!=='rpg')throw Error('Le champ edit est réservé aux RPG.');
    if((patch||clearRules)&&before.id==='rpg')throw Error('Utiliser edit pour ce récit.');
    if(clearRules){
      const next={...before,rules:{...before.rules}};
      for(const key of clearRules){
        if(!Object.hasOwn(next.rules,key))throw Error('Règle absente ou répétée : '+key);
        delete next.rules[key];
      }
      if(!Object.keys(next.rules).length)delete next.rules;
      return revised({...p,missions:p.missions.map((m,i)=>i===number-1?next:m)});
    }
    const next=patch?{...before,...patch,...(patch.rules?{rules:{...before.rules,...patch.rules}}:{})}:edit?{...before,episode:amend(before.episode||{},edit)}:mission;
    if(patch?.rules?.circuit&&patch.rules.circuit!==2&&patch.rules.snow===undefined)delete next.rules.snow;
    return revised({...p,missions:p.missions.map((m,i)=>i===number-1?next:m)});
  });
  add('world_practice','Course uniquement. Créer une cartouche hors classement au début du tour 2 ou 3 à partir des commandes du pilote. Le projet reste intact.',{
    draft,number:z.number().int().min(1).max(24).default(1),stage:z.union([z.literal(2),z.literal(3)]),vehicle:z.enum(['kart','coupe']).default('kart'),art
  },async({draft,...options})=>{
    const {practice}=await import('../worlds/practice.js');
    return practice(root,get(draft).config,options);
  });
  add('world_playtest','Vérifier au pas de 1/60 les commandes, les trois étapes et la reprise de chaque mission pour chaque trait accessible. Avec challenge=true, chercher aussi les victoires par répétition.',{
    draft,challenge:z.boolean().optional().describe('Comparer le pilote à huit commandes aveugles par trait, jusqu’à 180 secondes simulées chacune. Diagnostic facultatif sans effet sur l’export.')
  },async({draft,challenge})=>playtest(get(draft).config,{challenge}));
  const jobs=new Set();
  for(const optimize of [false,true]){
    const name=optimize?'world_optimize':'world_produce';
    const description=optimize?'Reprendre un projet Pocket ou Arcade avec edition et source (ou draft). Sans edition, tester la robustesse par lots avec draft. Original intact.':'Vérifier et exporter une campagne de 1 à 24 chapitres par lots reprenables. Sans draft, produit le récit de douze chapitres intégré.';
    const edition=optimize?{art,
      edition:z.enum(['refresh','remix']).optional().describe('refresh réédite sans changer les règles. remix ajoute une variante séparée si les contrôles passent. Sans edition, recherche historique par lots.'),
      source:z.record(z.string(),z.unknown()).optional().describe('Contenu de projet.json Pocket ou Arcade. Avec edition, fournir source ou draft. Aucun HTML.'),
      selection:z.array(z.number().int().min(1).max(24)).min(1).max(24).optional().describe('Numéros des missions à retravailler en remix. Par défaut toutes.')
    }:{};
    add(name,description,{draft:draft.optional(),...edition,prepareOnly:z.boolean().optional().describe('Écrire le projet et obtenir job avant tout calcul.'),...options},async({draft,...args})=>{
      if(args.edition||args.source||args.selection||args.art){
        const {edition,source,selection}=args;
        if(!edition||!!draft===!!source||args.job||args.batch||args.passes||args.prepareOnly!=null)
          throw Error('Indiquer edition et soit draft, soit source, sans paramètres de lot.');
        if(selection&&(edition!=='remix'||source?.game))throw Error('selection est réservée au remix de missions Pocket.');
        if(args.art&&source?.game)throw Error('Estampe est réservée aux mondes 3D.');
        if(source&&Object.hasOwn(source,'game'))return refineArcade(arcade.parse(source),edition,exportArcade);
        const project=draft?get(draft).project:source.mode==='studio'?compose(source):canonical(source);
        return refineWorld(project,edition,selection,async p=>{
          const {draft}=save(p,true);
          const {report,page,project,proof}=await exportWorld({draft,art:args.art},true);
          return {draft,art:args.art,key:saveKey(compile(p)),report,page,project,proof};
        });
      }
      if(args.job&&(draft||args.passes||args.batch||args.prepareOnly))throw Error('Reprise avec job uniquement.');
      if(optimize&&!args.job&&!draft)throw Error('Brouillon requis.');
      const lock=args.job||randomUUID();
      if(jobs.has(lock))throw Error('Lot en cours.');
      jobs.add(lock);
      try{
        const result=await pipeline(root,draft?get(draft).project:null,{...args,job:lock,optimize,resume:!!args.job});
        if(!result.done)return {...result,next:name};
        const {project,...receipt}=result;
        const made=save(project);
        const output=await exportWorld({draft:made.draft,console:true});
        const {report,...paths}=output;
        return {...receipt,draft:made.draft,output:paths,runs:report.runs.length};
      }catch(e){throw Error('Lot '+lock+' · '+e.message)}finally{jobs.delete(lock)}
    });
  }
  let busy=false;
  server.tool('world_preview','Voir la couverture, les gestes, la parade ou un moment jouable de la mission dans Chrome ou Chromium local. Aucun téléchargement.',{
    draft,art,number:z.number().int().min(1).max(24),scene:z.enum(['walk','action','talk','bag','bench','duel','gestures','parry','sprites','spells']).optional().describe('action montre trois moments d’une partie pilotée. Autres scènes après la couverture. bench nécessite workbench:true. gestures montre les quatre poses du héros d’un récit. parry retourne le PNG transparent et les repères JSON de la parade. spells fournit les calques transparents des six gestes en PNG avec leur chronologie JSON. sprites fournit le héros du récit en PNG et JSON, avec quatre directions et six pas.'),stage:z.number().int().min(0).max(2).optional().describe('Uniquement pour sprites. Tenue du héros, de 0 à 2. Par défaut 0.'),trait:z.enum(['agile','steady','swift']).optional()
  },async({draft,number,trait,scene,stage,art})=>{
    if(busy)return {isError:true,content:[{type:'text',text:'Un aperçu est déjà en cours.'}]};
    busy=true;
    try{
      const {inspectWorld}=await import('../worlds/preview.js');
      return await inspectWorld(get(draft).config,number-1,trait,scene,stage,art);
    }catch(e){return {isError:true,content:[{type:'text',text:e.message.slice(0,400)}]};}
    finally{busy=false}
  });
  // JSON Schema counts code points. HTML maxlength and the card use UTF-16 code units.
  const giftText=max=>z.string().max(max)
    .refine(text=>text.length<=max,'Maximum de '+max+' unités UTF-16.')
    .regex(/^[^\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]*$/u,'Caractère de contrôle ou de direction interdit.')
    .trim();
  const gift=z.object({
    to:giftText(32).min(1),from:giftText(32).optional(),message:giftText(180).optional(),
    reveal:z.enum(['start','first_goal']).optional().describe('Afficher le message dès la carte (start, défaut) ou à la première étape réussie (first_goal). Lecture anticipée possible.'),
    lang:z.enum(['fr','en']).optional().describe('Langue de la dédicace, français par défaut.')
  }).strict();
  add('world_export','Vérifier et exporter le jeu autonome, la recette modifiable et les mesures. console:true ajoute Pocket Stick, split:true ajoute les cartouches indépendantes. gift ajoute un cadeau.html autonome. Seul ce fichier contient la dédicace.',{
    draft,art,duel:z.boolean().optional().describe('Ajouter un contre-la-montre local à deux sur un clavier. Une course seule en library.'),console:z.boolean().optional(),split:z.boolean().optional(),gift:gift.optional()
  },exportWorld);
  async function exportWorld(args,challenge=false){
    const {project,config}=get(args.draft),report=await playtest(config,{challenge});
    if(!report.passed)throw Error('Réviser le parcours avant export. '+JSON.stringify(report.runs.filter(r=>!r.won||!r.restored)));
    if(args.duel&&(config.mode!=='library'||config.games.length!==1||config.games[0].id!=='race'))
      throw Error('Le duel demande une seule course en mode library.');
    const html=await render(config,{art:args.art});
    const shell=args.console?(await import('../console/shell.js')).shell(html):null;
    const dir=join(root,'pocket-'+randomUUID());
    const files=new Map();
    const output=(name,data)=>{files.set(name,data);return join(dir,name)};
    const cartridges=[];
    if(args.split)for(const [i,c] of config.games.entries()){
      // Detach the chapter. Re-prove its native trait, which can differ from a campaign gift.
      const one=project.mode==='rpg'?project:canonical({...project,prior:undefined,name:c.title,mode:'library',
        projectId:'solo-'+createHash('sha256').update(JSON.stringify([project.projectId,i,c.id])).digest('hex').slice(0,32),missions:[{...project.missions[i],routes:undefined,carry:undefined}]});
      const solo=compile(one),proof=await playtest(solo);
      if(!proof.passed)throw Error('Échec en jeu indépendant '+(i+1));
      const data=await render(solo,{art:args.art}),prefix=(i+1)+'-'+c.id;
      cartridges.push({title:c.title,id:c.id,page:output(prefix+'.html',data),
        project:output(prefix+'.json',JSON.stringify(one,null,2)),proof:output(prefix+'-rapport.json',JSON.stringify(proof,null,2)),
        console:args.console?output(prefix+'-stick.html',(await import('../console/shell.js')).shell(data)):undefined});
    }
    const receipt={cartridges:args.split?cartridges:undefined,page:output('jeu.html',html),project:output('projet.json',JSON.stringify(project,null,2)),proof:output('rapport.json',JSON.stringify(report,null,2)),console:shell?output('console.html',shell):undefined,report};
    if(args.art)receipt.art=args.art;
    if(args.duel)receipt.duel=output('duel.html',(await import('../console/duel.js')).duel(html));
    if(args.gift){
      const {wrapGift}=await import('../worlds/present.js');
      const {id:kind,color}=config.games[0];
      receipt.gift=output('cadeau.html',wrapGift(html,{lang:'fr',...args.gift},{title:config.name,kind,color}));
    }
    mkdirSync(root,{recursive:true});
    const tmp=mkdtempSync(join(root,'.writing-'));
    try{
      for(const [name,data] of files)writeFileSync(join(tmp,name),data,{flag:'wx'});
      renameSync(tmp,dir);
    }catch(error){throw Error('Écriture incomplète dans '+tmp+' ('+error.code+')')}
    return receipt;
  }
}
