import { z } from 'zod';
import { themeField } from './theme.js';
import { isDeepStrictEqual } from 'node:util';
import { randomUUID } from 'node:crypto';
import { readdirSync,statSync,mkdirSync, mkdtempSync, writeFileSync, readFileSync, copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifierSprite, verifierNiveau } from '../kit/verifier.mjs';
import { construire } from '../kit/simulation.mjs';
import { palettes, rendreSprite, rendreNiveau, encoderPng } from '../kit/rendu.mjs';
import {design,prepare,guide,examples,critique} from '../studio/design.js';
import {run as simulate} from '../studio/robot.js';
import {board,exportStudio} from '../studio/export.js';
import {instructions,editSchema,revise,lesson} from '../studio/director.js';
import {workshop} from '../studio/workshop.js';
import {identify,identitySchema} from '../studio/identity.js';
import {inspectCartridge,nativeSheet} from './critique.js';
import {chooseRoute,seedOf} from '../studio/seed.js';
import {adapt} from '../studio/adventure.js';
import {propose,direct} from '../studio/direction.js';
import {exportLandscape} from './landscape.js';
import {exportBirth} from './birth.js';
import {effectSchema,exportEffect} from './effects.js';
import { play } from './play.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const game = resolve(process.env.CHONK_GAME_DIR || join(root, 'studio/console'));
const themes = palettes();
const example = {
  character: { name: 'pip', theme: 'chonk', pixels: [
    '.1....1.', '.11..11.', '12222221', '12022021',
    '12200221', '.111111.', '.122221.', '.11..11.',
  ] },
  level: { id: 'sunrise', title: 'Sunrise', sky: 'dawn', width: 48, notes: [9, 36], gaps: [19], spikes: [] },
};
const column = z.number().int().min(0).max(119);
const character = z.object({
  name: z.string().regex(/^[a-z0-9_]{1,14}$/).describe('1-14 lowercase letters, digits or underscores.'),
  theme: themeField(['chonk','echo','ember']).optional().describe('Color theme, default chonk.'),
  pixels: z.array(z.string().min(8).max(26)).min(8).max(18).describe('Equal rows. Dot is transparent, 0-3 dark to light.'),
}).strict();
const level = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/).describe('Lowercase slug with digits or hyphens.'),
  title: z.string().trim().min(1).max(14).describe('Short HUD title.'),
  sky: z.enum(['dawn','night','mist','sunset']).describe('Background colors.'),
  width: z.number().int().min(30).max(120).describe('Width in tiles. Spawn 3, radio width minus 3.'),
  notes: z.array(column).length(2).describe('Two collectible columns, left to right.'),
  gaps: z.array(column).max(9).optional().describe('Start columns of three-tile gaps.'),
  spikes: z.array(column).max(9).optional().describe('Spike columns.'),
}).strict();
const result = data => ({content:[{type:'text',text:JSON.stringify(data)}]});
const fail = errors => ({...result({errors, next:'Correct the JSON and call validate_creation again.'}),isError:true});

function validate(input) {
  const c = input.character ?? example.character;
  const l = input.level ?? example.level;
  const palette = c.theme ?? 'chonk';
  const sprite = {
    type:'sprite', nom:c.name, categorie:'personnage', palette, couleurs:themes[palette].couleurs,
    largeur:c.pixels[0].length, hauteur:c.pixels.length, grille:c.pixels,
    transparent:'.', contour:true, ancrage:{x:Math.floor(c.pixels[0].length/2),y:'bas'},
  };
  const errors = verifierSprite(sprite);
  if (c.pixels.join('').replaceAll('.','').length < 2) errors.push('Draw at least two adjacent pixels.');
  const {width, notes, gaps=[], spikes=[]} = l;
  const radio = width - 3;
  const hazards = [...gaps,...spikes].sort((a,b)=>a-b);
  if (notes[0]<6 || notes[1]>radio-3 || notes[1]-notes[0]<3)
    errors.push('Choose two increasing notes between 6 and '+(radio-3)+', at least 3 columns apart.');
  hazards.forEach((x,i)=>{
    if (x<10 || x>radio-9 || x-hazards[i-1]<12)
      errors.push('Hazard '+x+': use columns 10 to '+(radio-9)+', at least 12 apart.');
    if (notes.some(n=>n>=x-3 && n<=x+6))
      errors.push('Hazard '+x+': move notes outside '+(x-3)+' to '+(x+6)+' for the jump.');
  });
  if (errors.length) return {errors};
  const empty = '.'.repeat(width), row = [...empty], floor = Array(width).fill('#');
  row[3]='@'; row[notes[0]]='V'; row[notes[1]]='S'; row[radio]='R';
  for (const x of gaps) floor.fill('.',x,x+3);
  const grid = {
    type:'niveau',format:'chonk-niveau-1',id:l.id,titre:l.title,decor:l.sky==='night'?'soir':'matin',
    replique:'Signal retrouvé',personnage:{nom:c.name,sprite:c.name,accessoire:'medaille',capacite:'bond',palette},
    grille:[...Array(12).fill(empty),row.join(''),floor.join(''),empty],
    ennemis:[],pieges:spikes.map(x=>({x:x*16+8,y:208})),
  };
  const check = verifierNiveau(grid);
  if (check.fautes.length) return {errors:check.fautes};
  return {sprite,grid,info:check.infos[0],input:{character:c,level:l}};
}

function render(dir,{sprite,grid}) {
  const paths = {};
  for (const [name,img] of Object.entries({
    character:rendreSprite(sprite,{echelle:12,fond:null}),
    level:rendreNiveau(grid,{echelle:2,personnage:sprite}),
  })) {
    paths[name]=join(dir,name+'.png');
    writeFileSync(paths[name],encoderPng(img.W,img.H,img.buf));
  }
  return paths;
}

function exportGame(dir,{grid,sprite,input}) {
  const data = JSON.parse(readFileSync(join(game,'niveaux.json'),'utf8'));
  const world = construire(grid);
  const first = data.niveaux[0];
  const colors = data.niveaux[['dawn','night','mist','sunset'].indexOf(input.level.sky)].fond;
  const vides = world.sols.slice(1).map((s,i)=>[world.sols[i].b/2,s.a/2]);
  data.niveaux[0] = {...first,id:grid.id,titre:grid.titre,stade:sprite.nom,fond:colors,
    fin:world.radio.x/2,notes:world.objets.map(o=>o.x/2),vides,
    pieges:grid.pieges.map(t=>t.x/2),betes:[],murs:[]};
  data.p.nom=sprite.nom;
  data.p.palette=sprite.couleurs;
  // The shipped renderer embeds its first pose. Only replace that literal in the private copy.
  const source = readFileSync(join(game,'jeu.js'),'utf8');
  const anchor = /(const chats=\[\s*)\[(?:'[.0-3]+',?)+\]/;
  if (!anchor.test(source)) throw Error('Unsupported jeu.js: first pose not found. Check CHONK_GAME_DIR.');
  writeFileSync(join(dir,'jeu.js'),source.replace(anchor,(_,prefix)=>prefix+JSON.stringify(sprite.grille)));
  copyFileSync(join(game,'console.js'),join(dir,'console.js'));
  const settings = {jeu:'chonk',titre:grid.titre,palette:sprite.couleurs,modele:{vue:'plat'}};
  // Local files cannot fetch ES modules or JSON. Embed the same module and data for double-click use.
  const inline = value => JSON.stringify(value).replaceAll('<','\\u003c');
  const template = readFileSync(join(root,'src/preview.html'),'utf8');
  const html = template
    .replace('/* INLINE_CONSOLE */',()=>readFileSync(join(dir,'console.js'),'utf8'))
    .replace('/* INLINE_SETTINGS */ null',()=>inline(settings))
    .replace('/* INLINE_DATA */ null',()=>inline(data));
  writeFileSync(join(dir,'index.html'),html);
  for (const [name,doc] of Object.entries({niveaux:data,reglages:settings,creation:input,sprite,niveau:grid}))
    writeFileSync(join(dir,name+'.json'),JSON.stringify(doc,null,2)+'\n');
  return data.niveaux[0];
}

export function registerCreation(server, output, studioOnly=false) {
  const references=[...examples,...['fog','pulse','rift','reef'].map(id=>JSON.parse(readFileSync(join(root,'examples',id+'.json'),'utf8')))];
  const templates=references.map(item=>design.parse(item));
  const isExample=input=>templates.some(sample=>isDeepStrictEqual(sample,input));
  const drafts = new Map();
  const reviewNotice=input=>input.storyReview?{status:'REVIEW REQUIRED',fields:input.storyReview,
    guidance:'Fallback used. Inspect the drawing and both mission lines. Edit hero, story or world as needed. A winning replay only confirms playability.'}:undefined;
  function remember(checked){
    if(checked.game)checked.referenceOnly=isExample(checked.input);
    const draft=randomUUID();
    if(drafts.size>=64)drafts.delete(drafts.keys().next().value);
    drafts.set(draft,checked);
    return draft;
  }
  const expired=()=>fail(['Draft expired or unknown. Resubmit {studio: savedStudio} from the last successful call or creation.json. For legacy games resubmit character and level.']);
  examples.forEach((g,i)=>{
    const uri='chonk://studio/example/'+(i+1);
    server.resource('studio-'+(i+1),uri,{mimeType:'application/json'},async()=>({contents:[{uri,mimeType:'application/json',text:JSON.stringify(g)}]}));
    server.prompt('studio-'+(i+1),'Design a variation of '+g.title,{idea:z.string()},({idea})=>({messages:[{role:'user',content:{type:'text',text:JSON.stringify({idea,reference:g,instructions:[...instructions,...guide.instructions]})}}]}));
  });
  server.tool('start','Plan visual direction from the idea. Use direct:true for a themed remix or load a prebuilt example. Use validate_creation only to change a draft. Unchanged samples require asExample:true at export.',{
    idea:z.string().trim().min(1).max(1500).describe('The player’s idea in any language.'),
    mode:studioOnly?z.literal('studio').optional():z.enum(['studio','guide']).optional().describe('studio starts an editable game. Omit for the original reference guide.'),
    oneButton:design.shape.oneButton,
    blocks:design.shape.blocks,
    direct:z.boolean().optional().describe('Apply the proposed art direction before generating a hero and worlds. Course geometry and mechanics remain editable examples.'),
    identity:identitySchema.optional().describe('Named hero with an animated intro. Try {name:"Léon",description:"lapin bleu"} or {autoName:true,autoTitle:true,seed:51}.'),
    reference:z.number().int().min(1).max(references.length).optional().describe('Studio reference: 1 sea, 2 space, 3 clocks, 4 fox, 5 rhythm runner, 6 gravity puzzle, 7 sea combat. Use render_creation with effect for pixel animation.'),
  },async ({idea,identity,oneButton,blocks,direct:apply,mode=studioOnly||identity||apply||oneButton||blocks?'studio':'guide',reference})=>{
    if(mode==='studio'){
      if(blocks&&oneButton===false)return fail(['Block prototypes require oneButton:true. Omit blocks for separate controls.']);
      const seed=seedOf([idea.trim(),identity?.name||'',identity?.seed??''].join('|'));
      const base=apply&&!reference&&!oneButton&&!blocks?adapt(references[0],idea,seed):references[(reference??1)-1];
      const route=apply&&!oneButton&&!blocks?chooseRoute(base,seed):null;
      if(route&&!route.accepted)return fail(['No route passed the silent replay. Change the idea, identity seed or reference.',route.rejected]);
      const plan=propose(idea,base.worlds.length,route?.accepted.seed??seed);
      const concept=apply?direct(route?.trial??base,plan,identity):identity?identify(base,identity):base;
      const checked=prepare(design.parse({...concept,...(oneButton||blocks?{oneButton:true,blocks:!!blocks}:{})}));
      if(checked.errors)return fail(checked.errors);
      const draft=remember(checked);
      const answer=lesson(idea,draft,checked.input);
      if(checked.input.storyReview)answer.storyReview=reviewNotice(checked.input);
      if(checked.game.oneButton)answer.gesture='A / Space: jump as the marker reaches your feet. A close pass scores 3, a high pass 1.';
      if(route&&!checked.game.oneButton)answer.route={requested:seed,accepted:route.accepted,rejected:route.rejected};
      answer.artDirection={match:plan.match,applied:!!apply,...(!apply?{proposal:plan.direction}:{})};
      if(checked.game.oneButton){
        answer.status=blocks?'BLOCK PROTOTYPE':'RHYTHM RUN'
        answer.referenceOnly=false
        answer.warning='One-button run. Only track length and the score set the crossings. Disable blocks to reveal your art.'
        answer.nextCall={name:'playtest',arguments:{draft,metricsOnly:true}}
      }else if(!checked.referenceOnly)Object.assign(answer,{status:apply?'DIRECTED REMIX':'IDENTITY REMIX',referenceOnly:false,
        nextCall:{name:'render_creation',arguments:{draft,landscape:1}},
        warning:(apply&&plan.match==='fallback'?'Fallback assembled from your words. Inspect the subject and refine its drawings. ':'')+(apply?'Review the opening action and props, then the reference platforming mechanics and enemies.':'Customize the reference course, enemies and ending before delivery.')});
      return result(answer);
    }
    return result({idea,recommended:{name:'start',arguments:{idea,mode:'studio',reference:reference??1,identity}},studio:guide,example,legacySteps:[
    'Design new pixels and/or a course from the idea. Omit either object to use its example. Use validate_creation with character and/or level.',
    'Use equal rows of .0123 and no isolated pixels. Columns start at 0. Notes: 6 to width-6, at least 3 apart. Hazards: 10 to width-12, at least 12 apart. Keep notes outside hazard-3 to hazard+6.',
    'Fix any errors. Pass the returned draft to render_creation for both PNGs and export_creation with play:true for a local keyboard test.',
  ]});});
  server.tool('validate_creation','Submit a complete studio cartridge OR edit a draft one field or world at a time. Returns a new independent draft.',{
    compact:z.boolean().optional().describe('Studio only. Omit the full cartridge from the reply while iterating. The export always includes creation.json.'),
    edit:editSchema.optional(),
    ...(!studioOnly?{character:character.optional(),level:level.optional()}:{}),studio:design.optional(),
  },async input=>{
    const compact=input.compact;
    if(input.edit){
      if(input.studio||input.character||input.level)return fail(['Use edit alone.']);
      const current=drafts.get(input.edit.draft);
      if(!current)return expired();
      if(!current.game)return fail(['Only studio drafts can be edited.']);
      const change=revise(current.input,input.edit);
      if(change.errors)return fail(change.errors);
      input={studio:change.input};
    }
    if(input.studio){
      if(input.character||input.level)return fail(['Use only studio for a new cartridge.']);
      const checked=prepare(input.studio);
      if(checked.errors)return fail(checked.errors);
      const draft=remember(checked);
      return result({draft,storyReview:reviewNotice(checked.input),referenceOnly:checked.referenceOnly,...(compact?{title:checked.input.title,worldCount:checked.input.worlds.length}:{studio:checked.input}),derived:checked.derived,next:'Continue editing or run playtest and critique.',nextCall:{name:'playtest',arguments:{draft,metricsOnly:true}}});
    }
    if (!input.character && !input.level) return fail(['Use edit with a draft, studio for a full game, or character and/or level for legacy radio. See start.']);
    const checked = validate(input);
    if (checked.errors) return fail(checked.errors);
    const draft=remember(checked);
    return result({draft,theme:checked.sprite.palette,colors:checked.sprite.couleurs,info:checked.info,next:'Use this draft in render_creation and export_creation. The console has separate physics.'});
  });
  const draft = z.string().describe('Session ID from validate_creation.');
  function run(action,exporting=false) {
    return async (args,extra)=>{
      let checked=drafts.get(args.draft);
      if (!checked) return expired();
      if(exporting&&checked.referenceOnly&&!args.asExample)
        return {...result({referenceOnly:true,errors:['Unchanged reference: '+checked.input.title],next:'Use validate_creation with edit and this draft to make the requested game. Only to play the original demo, repeat export_creation with asExample:true.'}),isError:true};
      if(checked.game&&args.play)return fail(['play is for legacy radio. Use playtest with your draft, then export_creation without play.']);
      if(args.includeDialogue&&!checked.game)return fail(['includeDialogue requires a studio draft.']);
      if(args.workshop&&!checked.game)return fail(['workshop requires a studio draft.']);
      if(args.htmlOnly&&!checked.game)return fail(['htmlOnly requires a studio draft.']);
      if(exporting&&checked.game){
        const review=inspectCartridge(checked.game,simulate(checked.game).report);
        if(review.blocked)
          return fail(review.findings.filter(f=>f.major).map(f=>f.repair));
        checked={...checked,review};
      }
      mkdirSync(output,{recursive:true});
      const dir=mkdtempSync(join(output,(checked.game?"studio":checked.grid.id)+'-'));
      if(!exporting||!checked.game)return action(dir,checked,args);
      const token=extra?._meta?.progressToken;
      let value=0,message='Preparing the cartridge';
      const progress=async (n,label)=>{
        if(token==null)return;
        value=Math.max(n,value+.01);message=label;
        await extra.sendNotification({method:'notifications/progress',params:{progressToken:token,progress:value,total:100,message}}).catch(()=>{});
      };
      const timer=token==null?null:setInterval(()=>{void progress(value,message)},8000);
      const limit=Number(process.env.CHONK_EXPORT_TIMEOUT_MS)||900000;
      const deadline=AbortSignal.timeout(Math.max(1,Math.min(2147483647,Math.floor(limit))));
      const controller=new AbortController();
      const cancel=()=>controller.abort();
      extra?.signal?.addEventListener('abort',cancel,{once:true});
      deadline.addEventListener('abort',cancel,{once:true});
      if(extra?.signal?.aborted)cancel();
      const signal=controller.signal;
      try{
        await progress(1,message);
        const files=await action(dir,checked,args,{progress,signal});
        await progress(100,'Export complete');
        return files;
      }catch(error){
        const paths=readdirSync(dir).filter(name=>name!=='trailer.gif').map(name=>join(dir,name)).filter(f=>statSync(f).isFile()&&statSync(f).size);
        const cause=deadline.aborted?'Export timeout after '+limit+' ms. '+error.message:error.message;
        return {...result({errors:[cause],dir,paths,next:'Keep the saved files. Use htmlOnly:true for a browser-free export.'}),isError:true};
      }finally{
        clearInterval(timer);
        extra?.signal?.removeEventListener('abort',cancel);
        deadline.removeEventListener('abort',cancel);
      }

    };
  }
  server.tool('playtest','Run the fixed-step robot and render all worlds in a PNG. Set metricsOnly for rapid iteration.',{draft,metricsOnly:z.boolean().optional()},async args=>{
    const checked=drafts.get(args.draft);
    if(!checked)return expired();
    if(!checked.game)return fail(['Use studio.']);
    if(args.metricsOnly)return result(simulate(checked.game).report);
    return run(async(dir,c)=>result(await board(dir,c.game)))(args);
  });
  server.tool('critique','passes reflects the export gate. Check meetsRecommendations and advice separately. Inspect the returned 1x PNG and review measured risks for playability, silhouette, colour, repetition, animation and sound.',{draft},async({draft})=>{
    const c=drafts.get(draft);
    if(!c)return expired();
    if(!c.game)return fail(['Use a studio draft.']);
    const report=simulate(c.game).report;
    const qc=critique(c.game,report);
    qc.review=inspectCartridge(c.game,report);
    const {data,...native}=nativeSheet(null,c.game);
    qc.native=native;
    // The export gate is identical for directed and hand-authored cartridges.
    // Keep every quality recommendation visible even when the exit is reachable.
    qc.meetsRecommendations=qc.passes&&!qc.review.findings.length;
    qc.passes=!qc.review.blocked;
    qc.status=qc.review.blocked?'BLOCKED':qc.meetsRecommendations?'READY':'PLAYABLE WITH ADVICE';
    const first=report.impossible[0];
    if(first){
      const number=first[0],track=c.game.worlds[number-1].track.replaceAll('X','p');
      qc.suggestedCall={name:'validate_creation',arguments:{edit:{draft,world:{number,track}}}};
    }
    if(c.input.storyReview){
      qc.storyReview=reviewNotice(c.input);
      qc.meetsRecommendations=false;
      if(qc.passes)qc.status='PLAYABLE WITH STORY REVIEW';
    }
    const reply=result(qc);
    reply.content.push({type:'image',mimeType:'image/png',data});
    return reply;
  });
  server.tool('render_creation','Use draft for a game preview or effect alone for a transparent PNG strip and looping APNG. Example: effect={kind:"impact",frames:8,size:40,seed:51}.',{
    draft:draft.optional(),effect:effectSchema.optional(),
    landscape:z.number().int().min(1).max(6).optional().describe('One-based world in a studio draft. Export a five-second idle APNG and the scenery at 0 and 30 seconds. No browser required.'),
    birth:z.boolean().optional().describe('Use with a named studio draft to export its opening animation and four key PNGs.')
  },async args=>{
    if(args.landscape){
      const game=drafts.get(args.draft)?.game;
      if(!game||args.birth||args.effect||args.landscape>game.worlds.length)
        return {...result({errors:['Supply a studio draft and one existing landscape number, starting at 1. Omit birth and effect.']}),isError:true};
      return run(async(dir,c)=>result(exportLandscape(dir,c.game,args.landscape)))(args);
    }
    if(args.birth){
      if(!args.draft||args.effect||!drafts.get(args.draft)?.game?.heroName)
        return {...result({errors:['Supply a named studio draft alone with birth:true. Use start.identity or edit.identity first.']}),isError:true};
      return run(async(dir,c)=>result(exportBirth(dir,c.game)))(args);
    }
    if(args.effect){
      if(args.draft)return {...result({errors:['Send effect or draft separately.']}),isError:true};
      mkdirSync(output,{recursive:true});
      return result(exportEffect(mkdtempSync(join(output,'fx-')),args.effect));
    }
    if(!args.draft)return {...result({errors:['Supply draft or effect.']}),isError:true};
    return run(async(dir,c)=>result(c.game?{...await board(dir,c.game),derived:c.derived}:render(dir,c)))(args);
  });
  server.tool('export_creation','Build the local playable console. Set htmlOnly=true and workshop=true for the game, JSON and visual editor without a browser. Full export adds previews, 3D poster and GIF.',{
    asExample:z.boolean().optional().describe('Confirm that the player explicitly wants to export the unchanged demo. Never use for an original game.'),
    includeDialogue:z.boolean().optional().describe('Also save dialogue.json for review. The playable page always embeds the local script.'),
    workshop:z.boolean().optional().describe('Also build START.html, an offline visual remix editor with a live robot replay, JSON and HTML export.'),
    htmlOnly:z.boolean().optional().describe('Studio only. Export offline index.html and editable creation.json without launching Chromium or ffmpeg.'),
    draft,play:z.boolean().optional().describe('Legacy radio only. For studio games use playtest before export.'),
  },run(async (dir,checked,args,options)=>{
    if(checked.game){
      const files=await exportStudio(dir,checked,{htmlOnly:args.htmlOnly,includeDialogue:args.includeDialogue,...options});
      files.review=checked.review;
      if(checked.input.storyReview){
        files.status='EXPORTED WITH STORY REVIEW';
        files.storyReview=reviewNotice(checked.input);
      }
      if(checked.game.direction)files.native=nativeSheet(dir,checked.game);
      if(args.workshop){
        files.workshop=join(dir,'START.html');
        writeFileSync(files.workshop,workshop(checked));
      }
      return result(checked.referenceOnly?{status:'EXAMPLE ONLY',referenceOnly:true,...files}:files);
    }
    const course=exportGame(dir,checked);
    const files={dir,page:join(dir,'index.html'),levels:join(dir,'niveaux.json'),preview:render(dir,checked)};
    if (!args.play) return result(files);
    try { return result({...files,run:await play(dir,course)}); }
    catch (error) { return {...result({...files,journal:join(dir,'play.json'),error:error.message}),isError:true}; }
  },true));
}
