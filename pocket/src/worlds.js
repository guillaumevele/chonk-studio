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
import {staging} from '../worlds/stage-check.js';
import {render,saveKey} from '../worlds/render.js';
import {refineArcade,refineWorld} from './refinement.js';

// Three project shapes share one field: report the errors of the one that was meant.
const explain=({path,message,errors})=>{
  if(!errors?.length)return (path.length?path.join('.')+': ':'')+message;
  const branch=errors.reduce((a,b)=>(b[0]?.path.length||0)>(a[0]?.path.length||0)?b:a);
  return branch.slice(0,3).map(issue=>explain({...issue,path:[...path,...issue.path]})).join(' · ');
};
const world=z.union([quick,schema,brief],{error:({input,errors})=>{
  const issues=errors?.[{rpg:0,studio:2}[input?.mode]??1];
  return issues?.length?issues.slice(0,3).map(explain).join(' · '):undefined;
}});

export function registerWorlds(server,root){
  const cache=new Map();
  const art=z.literal('print').optional().describe('Print edition of the 3D world, drawn like a Japanese woodblock print. Controls and saves stay the same. Omit for the standard look.');
  const draft=z.string().uuid().describe('Id of the project held in memory. After a server restart, call world_create with the saved JSON.');
  const get=id=>{
    if(!cache.has(id))throw Error('Draft expired. Send the project to world_create again.');
    return cache.get(id);
  };
  const save=(project,preserveIdentity=false)=>{
    project=canonical(preserveIdentity?project:{...project,projectId:project.projectId||randomUUID()});
    const config=compile(project),id=randomUUID();
    if(cache.size>=64)cache.delete(cache.keys().next().value);
    cache.set(id,{project,config});
    return {draft:id,project,missions:config.games,next:'world_playtest'};
  };
  // No tool deletes or overwrites a file, and none reaches the network.
  const reads={readOnlyHint:true,openWorldHint:false};
  const writes={readOnlyHint:false,destructiveHint:false,idempotentHint:false,openWorldHint:false};
  function add(name,description,params,annotations,fn){
    server.tool(name,description,params,annotations,async args=>{
      try{return {content:[{type:'text',text:JSON.stringify(await fn(args))}]};}
      catch(e){return {isError:true,content:[{type:'text',text:JSON.stringify({error:e.message.slice(0,1200)})}]};}
    });
  }
  const arcade=z.object({
    game:z.enum(['fox','bank','claw','ray','midnight','trio']).default('midnight'),
    lang:z.enum(['fr','en']).default('fr'),
    level:z.number().int().min(1).max(3).default(1),
    seed:z.number().int().min(1).max(2147483647).default(37),
    cushion:z.literal('gold').optional().describe('Gold cushion after the first crown, for bank or midnight.'),
    recipient:z.string().trim().min(1).max(16).regex(/^\p{L}[\p{L}\p{M}’' -]*$/u).optional().describe('First name on the closing postcard of midnight. Anyone who opens the shared file can read it.')
  }).strict();
  // Pass the object itself. Converting to a raw shape would silently strip unknown fields.
  server.registerTool('arcade_create',{
    description:'Create and test an offline score game. midnight combines Midnight Mail (the fox), Last Cushion (billiards) and Dream Claw. Choose fox, bank, claw or ray for a single game, or trio for the selection with Nacre. Add cushion="gold" to bank or midnight. To give midnight as a present, recipient puts a first name on the closing postcard. Set lang to en or fr. To export another independent version, send the fields of the returned recipe again, without a wrapper. Writes the HTML, the project and the test report under CHONK_OUTPUT.',
    inputSchema:arcade,
    annotations:writes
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
    if(report?.passed!==true)throw Error('Arcade checks failed. No game was written.');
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
    }catch(error){throw Error('Incomplete write in '+tmp+' ('+error.code+')')}
  }
  add('world_catalog','Start here. Lists the rules, heroes, tracks, starting projects and score games you can build with, and a guide for each option.',{},reads,async()=>({
    atlas,outfits,switches,
    editions:{tool:'world_optimize',guide:'Send the project JSON in source, or its draft. edition refresh keeps the rules. edition remix also returns a tested variant and a report for each mission. To compare them, call world_preview with scene action on each draft.',example:{edition:'remix',source:{mode:'studio',games:['watch','race']}}},
    arcade:{tool:'arcade_create',example:arcade.parse({}),gift:arcade.parse({cushion:'gold',recipient:'Lou'}),games:{fox:'Midnight Mail',bank:'Last Cushion',claw:'Dream Claw',ray:'Nacre',midnight:'Midnight Mail, Last Cushion and Dream Claw',trio:'Nacre, Last Cushion and Dream Claw'},
      guide:'For a short game, send the fields game, lang (en or fr), level (1 to 3) and seed (1 to 2147483647) directly. In midnight, finishing the daily challenge wins the cat postcard. Add recipient for the dedication and cushion="gold" for the gold cushion. To change a game later, send projet.json to arcade_create again. This mode is separate from the world_create campaigns.'},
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
     'With adventure reef, the reef leads out to sea or to the lily ponds. The two paths meet again at the village and the bell concert. Exported missions stay editable.',
     'Without games or adventure, Noé’s letter opens the garden or the foundry depending on how you drive. With games, build 1 to 24 separate games or a campaign.',
     'format branches links the main and alt endings of the first chapter to the second and third chapters. Both paths meet again in the fourth, if there is one.',
     'Challenges, on the cover, lets the player pick a nickname and a difficulty (1 Relaxed, 2 Normal, 3 Expert). Scores are ranked per game and level, in this browser only. Nicknames are never exported.',
     'Game language: project.lang = en or fr, French by default. Set it to match the person who will play. For both languages, keep the same projectId, write the custom stories in each language and change lang. The gift card follows the project language unless gift.lang says otherwise.',
     'swim: rules.rescue="expedition" to moor or cut the net, call the mother, answer the calf and guide them both. The choice made at the net changes the passage. The upper and lower exits can lead to two different sequels through routes.when main and alt. Omit rescue for the classic dive.',
     'watch: first-person survival. Left and right turn, up and down move. A fires, B reloads and releases a shockwave when one is ready. Reach the golden beacon. rules.horde from 1 to 3. rules.arsenal is classic (rifle), ladder (a new weapon after each kill), rapid, scatter or precision. rules.station is platform or hall (platform and ticket hall). rules.survival=true turns on the single-life challenge with any weapon.',
     'soar: seaplane. Wind from 1 to 3. Before each arch, L, the Loop button or the upper right trigger starts an optional musical loop (+300 points). On the left, land in the harbour with B. On the right, drop the parcel on the ferry with A.',
     'bloom: path puzzle. garden sets the size from 1 to 3. A for the firefly, B to undo. The last pond can be played alone or by two.',
     'race: kart or coupe. rules.circuit is Tangerine Coast (1), Pine Pass (2) or Neon Bay (3). rules.snow can be tracks on circuit 2 only. rules.pit can be crew: before the lights, the player pumps a tyre, tightens a wheel and wipes the visor. A rushed job costs time later and never ends the race. rules.turbo sets how long the turbo lasts, from 1 to 3. A accelerates, B brakes, A + B in a bend drifts. A + up or E uses an item. Down or R looks behind.',
     'forge: arena. armor sets the resistance from 1 to 3. style is choice, pulse, guard or dodge. With dodge, leave the circle before the impact to expose the lock. A strikes, B parries. Break the guardian or calm it.',
     'Free text accepts {hero} and {companion}. Personalise both endings with ending, alternate and finaleTitles. Keep the actions the engine supports.',
     'For a variation, call world_revise with number and remix, for example {seed:89,color:"#e0583f"}. For separate files, call world_export with split:true.'
    ]},
    crossing:{...crossing,example:{project:{projectId:'red-ferry',name:'The Red Glove',lang:'en',mode:'campaign',missions:[{id:'crossing',rules:{signal:'BAAB'}}]},playNow:true},
      guide:['Side-scrolling. A jumps, B hooks a ring. Two endings, depending on whether the whale calf is rescued.',
        'The A and B buttons answer the song. The seed changes the heights and the default song. The difficulty sets the rhythm tolerance and the cable tension.',
        'Personalise with mission in world_revise. ending describes the ending where the calf is not rescued.']},
    rpg:{example:{project:{mode:'rpg',biome:'grove'},playNow:true},biomes:Object.keys(tales),
      duelStyles:['3d','pixel'],templates:tales, edit:{first:{name:'Lina'},rival:{style:'trick'}},
      guide:["To explore in 3D and fight in pixel art, set duelStyle to pixel in the story or in edit. Exporting sprites requires a local Chrome or Chromium.",
        'Set a context and two endings. Each friend has a help answer and a solo answer, with label and reply.',
        'Tonics heal in combat or win back trust. The charm and two allies allow a truce from the third turn.',
        'Personalise with {hero}, {first}, {second}, {rival}, {blade}, {charm}, {tonic}. The game always runs on local rules.',
        'Several worlds: insert {id:"rpg",episode:{biome:"summit"}} into missions. Restore a project from its JSON.']},
    expansion:{tool:'world_expand',example:{before:[1,3]},variants:['courier','memory','relay','duet'],
      guide:'After world_create, send the draft and the mission numbers to expand. pages accepts dialogue, an item, a keepsake, a biome and two endings per stopover. The source project is kept. Run world_optimize on the new draft.'},
    production:{example:{passes:3,batch:4},continueWith:'Call the same tool again with job only.',
      recovery:'v3 batches are computed again in reprise-v4 and the old reports are left as they were. If the recipe, the engine or a proof has changed, check original.json, then send it to world_create and start a new batch from that draft.',
      guide:'world_produce without a draft builds the bundled French story La ville qui oubliait la mer. With a draft it checks your own project. world_optimize tests course variants. Everything runs locally, with no model provider.'},
    library:{projectId:'pocket-univers',name:'Pocket Studio',mode:'library',missions:ids.map(id=>({id}))},
    design:['Link each ending to the next action. Keep goals each engine can deliver.','Prefer one hero throughout a campaign. Say what the companion does in the story.','The seed drives the course. Colour and text alone do not change how it plays.','Each route gives a trait for the next mission. Choose two different destinations, numbered from 1.','An engine can come back with another seed. The three outfits follow the preset silhouettes.'],
    traits:{agile:'reach or handling',steady:'tolerance or protection',swift:'speed or catching up'},
    next:'world_create'
  }));
  const publish=z.boolean().optional().describe('Check the game, then write the two local HTML files and the project right away. Nothing is put online.');
  async function prepare(project,playNow){
    const created=save(project);
    if(!playNow)return created;
    const output=await exportWorld({draft:created.draft,console:true});
    return {...created,output,next:'world_preview'};
  }
  add('world_create','Create a game or a campaign. Set project.lang to en or fr (French by default). Pick games with games (watch is a zombie FPS, then pulse, village, swim, brawl, race, escale, soar, bloom, forge, crossing). A branching adventure: project={mode:"studio",lang:"en"}. The reef campaign: {mode:"studio",lang:"en",adventure:"reef"}. A collection: {mode:"studio",lang:"en",games:["forge","bloom","soar"]}. An RPG: {mode:"rpg",biome:"harbor"}. A saved projet.json can be sent as project. playNow=true also writes the files.',{
    project:world,playNow:publish
  },writes,({project,playNow})=>prepare(project.mode==='studio'?compose(project):project,playNow));
  add('world_expand','Create a new campaign by adding playable stopovers and keepsakes to the missions of a draft. Without a draft, build the bundled 24-chapter French story. Route numbers are remapped. The source draft is kept.',{
    draft:draft.optional(),...extendOptions,playNow:publish
  },writes,({draft,playNow,...opts})=>prepare(expand(draft?get(draft).project:null,opts),playNow));
  add('world_revise','Change one mission: remix for seed, rules or text, edit for an RPG, mission to replace it whole. Returns a new draft. The previous version is kept.',{
    clearRules:z.array(z.enum([...new Set(Object.values(switches).flat())])).min(1).optional().describe('Remove these explicit rules from the mission. Use alone, without edit, mission or remix.'),
    draft,number:z.number().int().min(1).max(24).optional(),mission:schema.shape.missions.element.optional(),edit:adventure.optional(),remix:remix.optional(),playNow:publish
  },writes,({draft,number=1,mission,edit,remix:patch,clearRules,playNow})=>{
    if([edit,mission,patch,clearRules].filter(Boolean).length!==1||(edit||patch)&&!Object.keys(edit||patch).length)throw Error('Use exactly one of edit, remix, mission or clearRules.');
    const {project:p,config}=get(draft);
    function revised(next){
      if((edit||patch)&&isDeepStrictEqual(compile(next),config))throw Error('This revision changes nothing in the game.');
      return prepare(next,playNow);
    }
    if(p.mode==='rpg'){
      if(number!==1||!edit)throw Error('Use edit for this story.');
      return revised(quick.parse(amend(p,edit)));
    }
    const before=p.missions[number-1];if(!before)throw Error('No mission with this number.');
    if(edit&&before.id!=='rpg')throw Error('edit is only for RPG missions.');
    if((patch||clearRules)&&before.id==='rpg')throw Error('Use edit for this story.');
    if(clearRules){
      const next={...before,rules:{...before.rules}};
      for(const key of clearRules){
        if(!Object.hasOwn(next.rules,key))throw Error('Rule missing or listed twice: '+key);
        delete next.rules[key];
      }
      if(!Object.keys(next.rules).length)delete next.rules;
      return revised({...p,missions:p.missions.map((m,i)=>i===number-1?next:m)});
    }
    const next=patch?{...before,...patch,...(patch.rules?{rules:{...before.rules,...patch.rules}}:{})}:edit?{...before,episode:amend(before.episode||{},edit)}:mission;
    if(patch?.rules?.circuit&&patch.rules.circuit!==2&&patch.rules.snow===undefined)delete next.rules.snow;
    return revised({...p,missions:p.missions.map((m,i)=>i===number-1?next:m)});
  });
  add('world_practice','Races only. Write a practice game that starts at lap 2 or 3, from the pilot’s own inputs. Its times are not ranked. The project is unchanged.',{
    draft,number:z.number().int().min(1).max(24).default(1),stage:z.union([z.literal(2),z.literal(3)]),vehicle:z.enum(['kart','coupe']).default('kart'),art
  },writes,async({draft,...options})=>{
    const {practice}=await import('../worlds/practice.js');
    return practice(root,get(draft).config,options);
  });
  add('world_playtest','Play every mission automatically at 1/60 s steps and check the inputs, the three stages and save and resume, for each trait the player can reach. challenge=true also looks for wins by button mashing. Writes nothing.',{
    draft,challenge:z.boolean().optional().describe('Compare the pilot with eight blind input patterns per trait, up to 180 simulated seconds each. Optional diagnosis, no effect on the export.')
  },reads,async({draft,challenge})=>playtest(get(draft).config,{challenge}));
  const jobs=new Set();
  for(const optimize of [false,true]){
    const name=optimize?'world_optimize':'world_produce';
    const description=optimize?'Rework a Pocket or arcade project with edition and source (or draft). Without edition, test course variants in batches from a draft. The original is kept.':'Check and export a campaign of 1 to 24 chapters in batches that can be resumed. Without a draft, builds the bundled twelve-chapter French story.';
    const edition=optimize?{art,
      edition:z.enum(['refresh','remix']).optional().describe('refresh publishes the game again with the same rules. remix adds a separate variant if the checks pass. Omit edition for the batch search.'),
      source:z.record(z.string(),z.unknown()).optional().describe('Content of a Pocket or arcade projet.json. With edition, send source or draft. Never HTML.'),
      selection:z.array(z.number().int().min(1).max(24)).min(1).max(24).optional().describe('Numbers of the missions to remix. All by default.')
    }:{};
    add(name,description,{draft:draft.optional(),...edition,prepareOnly:z.boolean().optional().describe('Write the project and return job before any computation.'),...options},writes,async({draft,...args})=>{
      if(args.edition||args.source||args.selection||args.art){
        const {edition,source,selection}=args;
        if(!edition||!!draft===!!source||args.job||args.batch||args.passes||args.prepareOnly!=null)
          throw Error('Send edition with either draft or source, and no batch parameters.');
        if(selection&&(edition!=='remix'||source?.game))throw Error('selection is only for remixing Pocket missions.');
        if(args.art&&source?.game)throw Error('The print edition is only for 3D worlds.');
        if(source&&Object.hasOwn(source,'game'))return refineArcade(arcade.parse(source),edition,exportArcade);
        const project=draft?get(draft).project:source.mode==='studio'?compose(source):canonical(source);
        return refineWorld(project,edition,selection,async p=>{
          const {draft}=save(p,true);
          const {report,page,project,proof}=await exportWorld({draft,art:args.art},true);
          return {draft,art:args.art,key:saveKey(compile(p)),report,page,project,proof};
        });
      }
      if(args.job&&(draft||args.passes||args.batch||args.prepareOnly))throw Error('To resume, send job only.');
      if(optimize&&!args.job&&!draft)throw Error('A draft is required.');
      const lock=args.job||randomUUID();
      if(jobs.has(lock))throw Error('This batch is already running.');
      jobs.add(lock);
      try{
        const result=await pipeline(root,draft?get(draft).project:null,{...args,job:lock,optimize,resume:!!args.job});
        if(!result.done)return {...result,next:name};
        const {project,...receipt}=result;
        const made=save(project);
        const output=await exportWorld({draft:made.draft,console:true});
        const {report,...paths}=output;
        return {...receipt,draft:made.draft,output:paths,runs:report.runs.length};
      }catch(e){throw Error('Batch '+lock+' · '+e.message)}finally{jobs.delete(lock)}
    });
  }
  let busy=false;
  server.tool('world_preview','See the cover, the hero poses, the parry or a playable moment of a mission, rendered in a local Chrome or Chromium. Returns images, writes and downloads nothing.',{
    draft,art,number:z.number().int().min(1).max(24),scene:z.enum(['walk','action','talk','bag','bench','duel','gestures','parry','sprites','spells']).optional().describe('action shows three moments of a piloted run. The other scenes come after the cover. bench needs workbench:true. gestures shows the four poses of an RPG hero. parry returns the transparent PNG and the JSON markers of the parry. spells returns the transparent layers of the six gestures as PNG with their JSON timeline. sprites returns the RPG hero as PNG and JSON, in four directions and six steps.'),stage:z.number().int().min(0).max(2).optional().describe('For sprites only. Hero outfit, from 0 to 2. 0 by default.'),trait:z.enum(['agile','steady','swift']).optional()
  },reads,async({draft,number,trait,scene,stage,art})=>{
    if(busy)return {isError:true,content:[{type:'text',text:'A preview is already running.'}]};
    busy=true;
    try{
      const {inspectWorld}=await import('../worlds/preview.js');
      return await inspectWorld(get(draft).config,number-1,trait,scene,stage,art);
    }catch(e){return {isError:true,content:[{type:'text',text:e.message.slice(0,400)}]};}
    finally{busy=false}
  });
  // JSON Schema counts code points. HTML maxlength and the card use UTF-16 code units.
  const giftText=max=>z.string().max(max)
    .refine(text=>text.length<=max,'At most '+max+' UTF-16 units.')
    .regex(/^[^\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]*$/u,'Control and text-direction characters are not allowed.')
    .trim();
  const gift=z.object({
    to:giftText(32).min(1),from:giftText(32).optional(),message:giftText(180).optional(),
    reveal:z.enum(['start','first_goal']).optional().describe('Show the message on the card (start, default) or after the first stage is cleared (first_goal). The message can still be read earlier in the file.'),
    lang:z.enum(['fr','en']).optional().describe('Language of the gift card. Follows the project language by default.')
  }).strict();
  add('world_export','Check the game, play it through, look under every character and prop of the side-on worlds for anything left hanging in mid-air, then write the standalone game (jeu.html), the editable project (projet.json) and the test report (rapport.json). console:true adds the Pocket Stick version, split:true adds one file per game. gift adds a standalone cadeau.html, the only file that contains the dedication.',{
    draft,art,duel:z.boolean().optional().describe('Add a local time trial for two players on one keyboard. Needs a single race in library mode.'),console:z.boolean().optional(),split:z.boolean().optional(),gift:gift.optional()
  },writes,exportWorld);
  async function exportWorld(args,challenge=false){
    const {project,config}=get(args.draft),report=await playtest(config,{challenge});
    if(!report.passed)throw Error('Revise the course before exporting. '+JSON.stringify(report.runs.filter(r=>!r.won||!r.restored)));
    report.staging=await staging(config);
    const adrift=report.staging.filter(r=>r.checked&&!r.passed);
    if(adrift.length)throw Error('Something hangs in mid-air. Change the seed, or report this scene. '+JSON.stringify(adrift));
    if(args.duel&&(config.mode!=='library'||config.games.length!==1||config.games[0].id!=='race'))
      throw Error('The duel needs a single race in library mode.');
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
      if(!proof.passed)throw Error('Failed as a standalone game: '+(i+1));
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
      receipt.gift=output('cadeau.html',wrapGift(html,{lang:config.lang||'fr',...args.gift},{title:config.name,kind,color}));
    }
    mkdirSync(root,{recursive:true});
    const tmp=mkdtempSync(join(root,'.writing-'));
    try{
      for(const [name,data] of files)writeFileSync(join(tmp,name),data,{flag:'wx'});
      renameSync(tmp,dir);
    }catch(error){throw Error('Incomplete write in '+tmp+' ('+error.code+')')}
    return receipt;
  }
}
