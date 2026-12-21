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
import {render} from '../worlds/render.js';

export function registerWorlds(server,root){
  const cache=new Map();
  const draft=z.string().uuid().describe('Identifiant du projet en mémoire. Après redémarrage, utiliser world_create avec le JSON sauvegardé.');
  const get=id=>{
    if(!cache.has(id))throw Error('Brouillon expiré. Renvoyer le projet à world_create.');
    return cache.get(id);
  };
  const save=project=>{
    project=canonical({...project,projectId:project.projectId||randomUUID()});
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
  add('world_catalog','Règles, héros et parcours de départ. Le modèle auteur écrit les missions et les embranchements.',{},async()=>({
    atlas,outfits,switches,
    studio:{adventures,examples:[
      {project:{mode:'studio'},playNow:true},
      {project:{mode:'studio',games:['village','swim','pulse','brawl','race'],format:'campaign',difficulty:2,seed:403}},
      {project:{mode:'studio',games:['soar','bloom',{id:'forge',rules:{style:'guard',armor:2}}],seed:873}},
      {project:{mode:'studio',format:'branches',games:['bloom','forge','soar'],difficulty:2}}
    ],guide:[
     'Sans games, le courrier de Noé ouvre le jardin ou la fonderie selon ton pilotage. Avec games, compose 1 à 24 jeux indépendants ou une campagne.',
     'format branches lie les fins main et alt du premier chapitre aux deuxième et troisième chapitres. Les deux chemins convergent au quatrième s’il existe.',
     'soar, hydravion. Vent de 1 à 3. À gauche amerrir au port avec B, à droite larguer sur le bac avec A.',
     'bloom, puzzle de chemins. Taille garden de 1 à 3. A pour la luciole et B pour défaire. Seul ou à deux au dernier bassin.',
     'forge, arène. Résistance armor de 1 à 3. style choice, pulse ou guard. A frappe, B pare. Briser ou apaiser le gardien.',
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
  add('world_create','Jeux au choix avec games (village, swim, pulse, brawl, race, escale, soar, bloom, forge, crossing). Créer une aventure à embranchements avec project={mode:"studio"} ou une collection avec {mode:"studio",games:["forge","bloom","soar"]}. playNow=true ajoute les fichiers. RPG via {mode:"rpg",biome:"harbor"}.',{
    project:z.union([quick,schema,brief]),playNow:publish
  },({project,playNow})=>prepare(project.mode==='studio'?compose(project):project,playNow));
  add('world_expand','Créer une nouvelle campagne en ajoutant des escales jouables et des souvenirs aux missions du draft. Sans draft, composer le roman en 24 chapitres. Les numéros de route sont remappés.',{
    draft:draft.optional(),...extendOptions,playNow:publish
  },({draft,playNow,...opts})=>prepare(expand(draft?get(draft).project:null,opts),playNow));
  add('world_revise','Personnaliser un jeu avec remix (seed, rules, textes), modifier un RPG avec edit, ou remplacer une mission complète avec mission. L’ancienne version est préservée.',{
    draft,number:z.number().int().min(1).max(24).optional(),mission:schema.shape.missions.element.optional(),edit:adventure.optional(),remix:remix.optional(),playNow:publish
  },({draft,number=1,mission,edit,remix:patch,playNow})=>{
    if([edit,mission,patch].filter(Boolean).length!==1||(edit||patch)&&!Object.keys(edit||patch).length)throw Error('Indiquer un changement edit, remix ou une mission.');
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
    if(patch&&before.id==='rpg')throw Error('Utiliser edit pour ce récit.');
    const next=patch?{...before,...patch,...(patch.rules?{rules:{...before.rules,...patch.rules}}:{})}:edit?{...before,episode:amend(before.episode||{},edit)}:mission;
    return revised({...p,missions:p.missions.map((m,i)=>i===number-1?next:m)});
  });
  add('world_playtest','Vérifier au pas de 1/60 les commandes, les trois étapes et la reprise de chaque mission pour chaque trait accessible.',{draft},async({draft})=>playtest(get(draft).config));
  const jobs=new Set();
  for(const optimize of [false,true]){
    const name=optimize?'world_optimize':'world_produce';
    const description=optimize?'Retravailler un projet existant. Tester des variantes de graine sous entrées perturbées et conserver uniquement un gain mesuré. Original intact.':'Vérifier et exporter une campagne de 1 à 24 chapitres par lots reprenables. Sans draft, produit le récit de douze chapitres intégré.';
    add(name,description,{draft:draft.optional(),prepareOnly:z.boolean().optional().describe('Écrire le projet et obtenir job avant tout calcul.'),...options},async({draft,...args})=>{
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
    draft,number:z.number().int().min(1).max(24),scene:z.enum(['walk','talk','bag','bench','duel','gestures','parry','sprites','spells']).optional().describe('État à montrer après la couverture. bench nécessite workbench:true. gestures montre les quatre poses du héros d’un récit. parry retourne le PNG transparent et les repères JSON de la parade. spells fournit les calques transparents des six gestes en PNG avec leur chronologie JSON. sprites fournit le héros du récit en PNG et JSON, avec quatre directions et six pas.'),stage:z.number().int().min(0).max(2).optional().describe('Uniquement pour sprites. Tenue du héros, de 0 à 2. Par défaut 0.'),trait:z.enum(['agile','steady','swift']).optional()
  },async({draft,number,trait,scene,stage})=>{
    if(busy)return {isError:true,content:[{type:'text',text:'Un aperçu est déjà en cours.'}]};
    busy=true;
    try{
      const {inspectWorld}=await import('../worlds/preview.js');
      return await inspectWorld(get(draft).config,number-1,trait,scene,stage);
    }catch(e){return {isError:true,content:[{type:'text',text:e.message.slice(0,400)}]};}
    finally{busy=false}
  });
  add('world_export','Vérifier et exporter le jeu autonome, la recette modifiable et les mesures. console:true ajoute Pocket Stick, split:true ajoute les cartouches indépendantes.',{draft,console:z.boolean().optional(),split:z.boolean().optional()},exportWorld);
  async function exportWorld(args){
    const {project,config}=get(args.draft),report=await playtest(config);
    if(!report.passed)throw Error('Réviser le parcours avant export. '+JSON.stringify(report.runs.filter(r=>!r.won||!r.restored)));
    const html=await render(config);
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
      const data=await render(solo),prefix=(i+1)+'-'+c.id;
      cartridges.push({title:c.title,id:c.id,page:output(prefix+'.html',data),
        project:output(prefix+'.json',JSON.stringify(one,null,2)),proof:output(prefix+'-rapport.json',JSON.stringify(proof,null,2)),
        console:args.console?output(prefix+'-stick.html',(await import('../console/shell.js')).shell(data)):undefined});
    }
    const receipt={cartridges:args.split?cartridges:undefined,page:output('jeu.html',html),project:output('projet.json',JSON.stringify(project,null,2)),proof:output('rapport.json',JSON.stringify(report,null,2)),console:shell?output('console.html',shell):undefined,report};
    mkdirSync(root,{recursive:true});
    const tmp=mkdtempSync(join(root,'.writing-'));
    try{
      for(const [name,data] of files)writeFileSync(join(tmp,name),data,{flag:'wx'});
      renameSync(tmp,dir);
    }catch(error){throw Error('Écriture incomplète dans '+tmp+' ('+error.code+')')}
    return receipt;
  }
}
