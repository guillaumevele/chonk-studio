import {testFlight} from './aerobatics.js';
import {compile,courseKey,adventures,crossing,switches,canonical,raceTitle} from './catalog.js';
import {compose} from './compose.js';
import {englishModes,labels} from './studio-en.js';
import {coast,wrapGift} from './present.js';
import {replayKeys} from './identity.js';
import {circuitNames} from './circuits.js';
import * as soar from './soar.js';
import * as watch from './watch.js';
import {defaultsFor,tracksEN} from './stories-en.js';
import sky from './sky-run.json';
import * as forge from './forge.js';
import * as bloom from './bloom.js';
import * as port from './crossing.js';
import * as escale from './escale.js';
import * as village from './village.js';
import * as swim from './swim.js';
import * as pulse from './pulse.js';
import * as brawl from './brawl.js';
import * as race from './race.js';
const engines={watch,soar,forge,bloom,crossing:port,escale,village,swim,pulse,brawl,race};
const base={...adventures,crossing};
const stopFields=Object.keys(base.escale.stop);
const modes={
 soar:['Pilotage','Vent',['Brise','Alizé','Rafales'],'M2 14l8-5 1-6q1-2 2 0l1 6 8 5v2l-8-2-1 5 3 2H8l3-2-1-5-8 2Z','Flèches pour piloter, haut pour monter. Accélère avec A. Avant chaque arche, L ou Looping rapporte 300 points. Freine avec B pour amerrir ou largue le courrier avec A.'],
 bloom:['Énigme','Bassin',['Petit','Moyen','Grand'],'M12 20C3 20 2 14 2 10q8 0 10 10ZM12 20q2-10 10-10 0 10-10 10ZM7 11Q7 6 12 3q5 3 5 8','Une impulsion par bond. Relie toutes les feuilles sans repasser sur tes pas. A guide et B annule. Sans aide ni retour, tu gagnes un lotus d’or.'],
 forge:['Combat','Armure',['Légère','Trempée','Renforcée'],'M6 4l4 4-2 2-4-4zM10 12l9 9m-6-4 4-4M18 3l3 3-14 14-3-3zM4 13l7 7','Approche avec les flèches. A frappe, B pare. Maintiens une direction et presse B pour esquiver. Avec Esquive et riposte, quitte le cercle avant l’impact et reviens frapper le poing.'],
 crossing:['Plateforme','Chant',['BAAB','ABBA','BAB','ABABA','BBAABA'],'M3 19h18M5 16v-4h5v4M14 16V8h5v8M4 5h6M7 2v6','Déplace-toi vers le bac. Saute avec A, accroche les anneaux avec B. Près des filets, écoute le chant.'],
 village:['Village','Saison',['Soleil','Alternance','Pluie · récolte double'],'M3 11 12 3l9 8v10H3Zm6 10v-8h6v8','Flèches pour marcher. Près des parcelles, A sème une carotte et B une fleur. Parle et offre tes récoltes aux voisins. Chez toi, dors ou décore la maison.'],
 swim:['Nage','Courant',['Faible','Changeant','Puissant'],'M2 14q3-3 6 0t6 0 7 0M2 19q3-3 6 0t6 0 7 0M4 10l5-4 5 5m2-4a2 2 0 1 1 4 0 2 2 0 1 1-4 0','Flèches pour nager. A accélère. Tiens B près des nœuds jaunes pour libérer la raie. Respire dans les bulles et choisis ta destination.'],
 watch:['Zombies','Horde',['Lente','Mixte','Rapide'],'M4 13V9a8 8 0 0 1 16 0v4l-3 3v5H7v-5l-3-3ZM8 10l2 1m6-1-2 1m-4 7v3m4-3v3','Pivote à gauche ou à droite, avance et recule. Maintiens A pour tirer. B recharge et libère une onde si elle est prête. Rejoins chaque balise dorée.'],
 pulse:['Tir','Salves du boss',['Verticales','Alternées','En éventail'],'M12 2 3 19l9-4 9 4ZM12 17v5M3 3v5m18-5v5','Dirige le vaisseau de gauche à droite. Tiens A pour tirer. Tiens B pour absorber les tirs. Relâche pour renvoyer une salve de prismes.'],
 brawl:['Bagarre','Soin des caisses',['1 point','2 points','3 points'],'M4 15 3 8a3 3 0 0 1 3-3l7-1a4 4 0 0 1 5 4v3l3-1-2 7-11 2zM8 19v3h10v-5','Déplace-toi dans les deux axes. Appuie plusieurs fois sur A pour enchaîner les frappes, ou charge puis relâche. B permet d’esquiver. Brise les caisses pour te soigner.'],
 race:['Course','Durée du turbo',['Court','Classique','Prolongé'],'M3 10h18v8H3ZM4 10l3-6h10l3 6M6 14h2m8 0h2M5 18v2m14-2v2','Trois tours pour le podium. A accélère, B freine. Tiens les deux en virage pour déraper. A + haut ou E utilise ton objet. Maintiens bas ou R pour regarder derrière toi.'],
 escale:['Escale',null,null,'M12 8v13M5 12H2a10 10 0 0 0 20 0h-3M8 11h8M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0','Déplace-toi avec les flèches. A permet de parler et de prendre les objets. Choisis ta réponse avec A ou B. Sur le perron, A pour entrer et B pour parler au voisin. Ailleurs, B indique le souvenir après la rencontre.']
};
const sixEN={"lang":"en","projectId":"pocket-six","name":"Pocket Six","mode":"library","missions":[{"id":"race","rules":{"secret":"on"}},{"id":"swim","rules":{"secret":"on"}},{"id":"pulse","rules":{"secret":"on"}},{"id":"watch","rules":{"secret":"on"}},{"id":"village","rules":{"build":"on"}},{"rules":{"wind":1,"secret":"on"},"id":"soar","title":"Lou’s Sky Run","hero":"Lou","companion":"Grandpa","color":"#dc4633","story":"Lou, Grandpa wrote a waltz for your first flight. Fly his music across the islands. Who plays the last note, the pianist or the ferry band?","ending":"One last note floats across the harbour. Grandpa whistles it back. Ever since your first flight, Lou, that’s the sound your engine makes.","alternate":"On the ferry, the first violin hands you the bow. You play the final note. For once, nobody minds missing the tide.","seed":263,"difficulty":1}]};
const sixFR={"lang":"fr","projectId":"pocket-six","name":"Pocket Six","mode":"library","missions":[{"id":"race","rules":{"secret":"on"}},{"id":"swim","rules":{"secret":"on"}},{"id":"pulse","rules":{"secret":"on"}},{"id":"watch","rules":{"secret":"on"}},{"id":"village","rules":{"build":"on"}},{"rules":{"wind":1,"secret":"on"},"id":"soar","color":"#dc4633","seed":263,"difficulty":1}]};
const $=id=>document.getElementById(id);
const seed=()=>1+crypto.getRandomValues(new Uint32Array(1))[0]%2147483647;
const uuid=()=>crypto.randomUUID?.()||'pocket-'+seed()+'-'+seed();
const key='pocket.studio.v5.shelf';
const prefix=key+'.';
const copies=new Map();
const pending=new Map();
const drafts=new Map();
let id,level,projectId,serial=0,lastStamp=0,shelf=[],collection=[];
const raceFields=['gear','place','chapters','finaleTitles'];
function snowControl(){
 $('snowBox').hidden=id!=='race'||$('circuit').value!=='2';
 if($('snowBox').hidden)$('snow').value='dry';
 $('pitBox').hidden=id!=='race';
 $('hideoutBox').hidden=!switches[id]?.includes('secret')||expedition();
 $('worksBox').hidden=id!=='village';
}
let customTitle=false,raceRules,raceDetails,swimRules,watchRules;
const languageKey='pocket.studio.language';
const request=new URLSearchParams(location.search);
let gameLang=request.get('lang')==='en'?'en':'fr';
const expedition=()=>id==='swim'&&$('rescue').value==='expedition';
function currentBase(rescue=expedition()){
 const source=defaultsFor(id,base[id],gameLang);
 const stock=rescue?{...source,...swim.rescueStory(gameLang)}:source;
 if(gameLang!=='en'&&!rescue)return stock;
 const fields={...stock};
 for(const key of ['story','ending','alternate']){
  if(stock[key])fields[key]=stock[key].replace(/\{(hero|companion)\}/g,(_,name)=>stock[name]);
 }
 return fields;
}
const trackTitle=n=>gameLang==='en'?tracksEN[n-1]:raceTitle(n);
function languageForGame(value){
 gameLang=$('gameLang').value=value;
 for(const field of $('settings').querySelectorAll('textarea,input:not([type]),input[type=text]'))field.lang=value;
 $('giftName').lang=value;
}

let english=false,lastNote='';
const translate=t=>english?(labels.get(t)??t):t;
const note=(t,bad=false)=>{lastNote=t;$('note').textContent=translate(t);$('note').classList.toggle('error',bad)};
// Track names are fixed labels. Translation must never change their numeric values.
$('circuit').replaceChildren(...circuitNames.map((name,i)=>new Option(name,String(i+1))));
// Capture only fixed labels, before generating options or reading user content.
const fixed=[];
for(const element of document.querySelectorAll('button,label,h1,h2,legend,summary,option,footer span,#giftInfo,#giftPrivacy')){
 for(const node of element.childNodes){
  if(node.nodeType===Node.TEXT_NODE&&labels.has(node.data.trim()))fixed.push([node,node.data.trim()]);
 }
}
function modeLabels(){
 const [,rule,options]=modes[id];
 const translated=englishModes[id];
 $('guide').textContent=expedition()
  ?translate('Flèches pour nager. A pour palmer. B pour utiliser la lampe ou porter secours.')
  :english?translated[3]:modes[id][4];
 if(id==='watch'){
  if($('arsenal').value==='ladder')$('guide').textContent+=' '+translate('Chaque élimination change ton arme.');
  if($('station').value==='hall')$('guide').textContent+=' '+translate('La billetterie est accessible depuis le quai.');
 }
 if(!rule)return;
 $('rule').textContent=english?translated[1]:rule;
 [...$('value').options].forEach((option,i)=>option.textContent=(english?translated[2]:options)[i]);
}
function setLanguage(en){
 english=en;
 document.documentElement.lang=$('language').value=en?'en':'fr';
 document.title=en?'Pocket Studio · Editor':'Pocket Studio · Atelier';
 $('language').setAttribute('aria-label',en?'Editor language':'Langue de l’atelier');
 $('languageNote').hidden=!en;
 $('gallery').setAttribute('aria-label',en?'Choose a game type':'Choisir le type de jeu');
 $('full').setAttribute('aria-label',translate('Plein écran'));
 $('preview').title=en?'Game preview':'Jeu en cours de création';
 for(const [node,text] of fixed)node.data=translate(text);
 for(const b of $('gallery').children)b.lastChild.data=(en?englishModes:modes)[b.dataset.id][0];
 if(id)modeLabels();
 $('note').textContent=translate(lastNote);
}
function validated(raw){
 const p=canonical(raw);
 if(p.mode!=='library'||p.missions.length!==1||!Object.hasOwn(base,p.missions[0].id))throw Error('Cartouche inconnue.');
 compile(p);return p;
}
const count=()=>$('count').textContent=shelf.length||'';
function mergeShelf(){
 try{
  for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i);
   if(!k?.startsWith(prefix)||copies.has(k))continue;
   try{copies.set(k,validated(JSON.parse(localStorage.getItem(k))))}catch{}
  }
  const legacy=JSON.parse(localStorage.getItem(key)||'[]');
  if(Array.isArray(legacy))for(const item of legacy){
   try{
    const p=validated(item),k='legacy:'+JSON.stringify(p);
    if(!copies.has(k))copies.set(k,p);
   }catch{}
  }
 }catch{}
 const seen=new Set();
 const recent=[...copies.keys()].filter(k=>k.startsWith(prefix)).sort().reverse();
 if(recent.length)lastStamp=Number(recent[0].slice(prefix.length).split('.')[0])||0;
 const old=[...copies.keys()].filter(k=>!k.startsWith(prefix));
 shelf=[];
 for(const k of [...recent,...old]){
  const p=copies.get(k),signature=JSON.stringify(p);
  if(!seen.has(signature)){seen.add(signature);shelf.push(p)}
 }
 count();
}
function rememberDraft(){
 const fields=Array.from($('settings').elements).filter(el=>el.id&&el.matches('input,textarea,select'));
 drafts.set(id,{projectId,level,gameLang,customTitle,raceRules,raceDetails,swimRules,watchRules,values:fields.map(el=>[el.id,el.value])});
}
function difficulty(n){
 level=n;
 [...$('levels').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i+1)));
}
const hide=m=>{if($('hideout').value==='on')m.rules.secret='on'};
function getProject(){
 if(!$('settings').reportValidity())throw Error('Vérifie les champs de la cartouche.');
 const m={id,title:$('title').value,seed:Number($('seed').value),difficulty:level,color:$('tint').value};
 if(id==='escale'){
  m.stop=Object.fromEntries(stopFields.map(f=>[f,$(f).value]));
  if($('weather').value==='clear')m.stop.weather='clear';
 }
 else if(switches[id]?.length)m.rules={[switches[id][0]]:id==='crossing'?$('value').value:Number($('value').value)};
 if(id==='swim'){
  if(expedition())m.rules.rescue='expedition';
  else hide(m);
  if(m.rules.current===2&&swimRules?.current===undefined)delete m.rules.current;
  if(!Object.keys(m.rules).length&&(!swimRules||swimRules.rescue))delete m.rules;
 }
 if(id==='watch'){
  hide(m);
  if(m.rules.horde===2&&watchRules?.horde===undefined)delete m.rules.horde;
  for(const [key,base] of [['arsenal','classic'],['station','platform']]){
   const value=$(key).value;
   if(value!==base||watchRules?.[key]===base)m.rules[key]=value;
  }
  const survival=$('survival').value==='on';
  if(survival||watchRules?.survival===false)m.rules.survival=survival;
  if(!Object.keys(m.rules).length&&!watchRules)delete m.rules;
 }
 if(['soar','brawl','pulse'].includes(id))hide(m);
 if(id==='village'&&$('works').value==='on')m.rules.build='on';
 if(id==='forge')m.rules.style=$('style').value;
 if(id==='race'){
  const circuit=Number($('circuit').value);
  if(raceDetails.defaultDifficulty&&level===2)delete m.difficulty;
  Object.assign(m,raceDetails.fields);
  if(circuit===2&&$('snow').value==='tracks')m.rules.snow='tracks';
  if($('pit').value==='crew')m.rules.pit='crew';
  hide(m);
  if(circuit!==1||raceRules?.circuit!==undefined)m.rules.circuit=circuit;
  if(m.rules.turbo===2&&raceRules?.turbo===undefined)delete m.rules.turbo;
  if(!Object.keys(m.rules).length&&!raceRules)delete m.rules;
 }
 const fields=id==='crossing'?['story','ending']:['hero','companion','story','ending','alternate'];
 for(const f of fields)if($(f).value!==currentBase()[f])m[f]=$(f).value;
 return compose({mode:'studio',...(gameLang==='en'?{lang:'en'}:{}),games:[m],projectId});
}
function attempt(fn){
 return async e=>{
  e?.preventDefault();
  try{await fn()}catch(err){
   const issue=err.issues?.[0];
   note(issue?'Vérifie les textes. Évite les lignes vides, les retours et les chevrons.':err.message,true);
  }
 };
}
function prepare(next,p){
 id=next;
 languageForGame(p?(p.lang||'fr'):gameLang);
 const m=p?.missions[0]||{};
 $('rescueBox').hidden=id!=='swim';
 if(id==='swim'){
  swimRules=p?m.rules:{current:2,rescue:'expedition'};
  $('rescue').value=swimRules?.rescue??'free';
 }
 const c={...currentBase(),...m};
 // Workshop JSON stores the displayed title even when it came from the track.
 // Compare only with this track, so the name of a different track can be custom.
 if(id==='race')c.title=m.title??trackTitle(m.rules?.circuit||1);
 customTitle=m.title!==undefined&&(id!=='race'||m.title!==trackTitle(m.rules?.circuit||1));
 raceDetails={
  defaultDifficulty:!!p&&m.difficulty===undefined,
  fields:Object.fromEntries(raceFields.filter(k=>Object.hasOwn(m,k)).map(k=>[k,m[k]]))
 };
 raceRules=p?m.rules:{turbo:2,circuit:1};
 projectId=p?.projectId||uuid();
 for(const b of $('gallery').children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
 for(const field of ['title','hero','companion','story','ending','alternate','seed'])$(field).value=c[field]||'';
 $('tint').value=c.color;difficulty(c.difficulty||2);
 $('watchSettings').hidden=id!=='watch';
 if(id==='watch'){
  watchRules=p?m.rules:{horde:2};
  $('arsenal').value=m.rules?.arsenal??'classic';
  $('station').value=m.rules?.station??'platform';
  $('survival').value=m.rules?.survival?'on':'off';
 }
 $('styleBox').hidden=id!=='forge';$('style').value=m.rules?.style||'choice';
 $('circuitBox').hidden=id!=='race';$('circuit').value=m.rules?.circuit??1;
 $('snow').value=m.rules?.snow??'dry';$('pit').value=m.rules?.pit??'none';
 // A new cartridge starts with its secret and its hamlet. An opened project keeps what it had.
 $('hideout').value=m.rules?.secret??(p?'none':'on');$('works').value=m.rules?.build??(p?'none':'on');snowControl();
 $('altBox').hidden=$('names').hidden=id==='crossing';
 const [,rule,options]=modes[id];
 $('rulesBox').hidden=!rule;
 $('stopSettings').hidden=$('stopBox').hidden=id!=='escale';
 if(id==='escale'){
  modeLabels();
  $('weather').value=c.stop.weather||'showers';
  for(const field of stopFields)$(field).value=c.stop[field]??base.escale.stop[field];
  return;
 }
 if(!rule)return;
 $('value').replaceChildren(...options.map((v,i)=>new Option(v,id==='crossing'?v:String(i+1))));
 modeLabels();
 $('value').value=m.rules?.[switches[id][0]]??(id==='crossing'?(c.seed%2?'BAAB':'ABBA'):id==='soar'?1+c.seed%3:2);
}
function prove(config){
 for(const c of config.games){
  const game=engines[c.id];
  for(const other of [false,true])for(const seek of c.stop?[false,true]:[other]){
   const s=game.create(c);
   for(let f=0;f<10800&&s.status==='playing';f++){
    const u=game.solve(s,c,other,seek);
    game.step(s,testFlight(c,s,other,{x:u.x||0,y:u.y||0,a:!!u.a,b:!!u.b}),c);
   }
   const expected=c.id==='crossing'?(other?'song':'winch'):(other?'alt':'main');
   if((c.id==='soar'&&s.loops!==(other?3:0))||s.status!=='won'||s.stage!==3||s.fin!==expected||(c.stop&&s.keepsake!==seek))throw Error('Ce parcours ne passe pas le contrôle des deux fins. Essaie une autre graine.');
  }
 }
}
async function bake(p){
 const config=compile(p);
 prove(config);
 const {key,...migration}=await replayKeys(config,async identity=>{
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(identity));
  return [...new Uint8Array(digest)].slice(0,16).map(n=>n.toString(16).padStart(2,'0')).join('');
 });
 const data=JSON.stringify({...config,...migration}).replaceAll('<','\\u003c');
 return blankGame.replace(/(<script type="application\/json" id="project" data-key=")[^"]+">[^<]+(?=<\/script>)/,(_,tag)=>tag+key+'">'+data);
}
async function show(){
 const token=++serial,p=getProject(),html=await bake(p);
 if(token!==serial)return;
 $('preview').srcdoc=html;
 note('Deux fins vérifiées · Clique dans le jeu pour jouer.');
}
function download(p,data,type,suffix=''){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type:type==='json'?'application/json':'text/html;charset=utf-8'}));
 a.href=url;a.download=p.name.replace(/[^\p{L}\p{N}-]+/gu,'-')+'-'+(p.missions[0].seed??base[p.missions[0].id].seed)+suffix+'.'+type;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
}
for(const [next,[title,,,path]] of Object.entries(modes)){
 const button=document.createElement('button');button.dataset.id=next;
 button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+title;
 button.onclick=attempt(async()=>{
  if(next===id)return;
  rememberDraft();
  prepare(next);
  const draft=drafts.get(next);
  if(draft){
   languageForGame(draft.gameLang);projectId=draft.projectId;difficulty(draft.level);
   customTitle=draft.customTitle;raceRules=draft.raceRules;raceDetails=draft.raceDetails;swimRules=draft.swimRules;watchRules=draft.watchRules;
   for(const [field,value] of draft.values)$(field).value=value;
   snowControl();
   modeLabels();
  }
  await show();
 });
 $('gallery').append(button);
}
function refreshStory(old,next){
 for(const f of ['story','ending','alternate'])if($(f).value===old[f])$(f).value=next[f];
}
for(const key of ['arsenal','station','survival'])$(key).onchange=attempt(async()=>{
 modeLabels();
 await show();
});
$('rescue').onchange=attempt(async()=>{
 refreshStory(currentBase(!expedition()),currentBase());
 snowControl();
 modeLabels();
 await show();
});
$('gameLang').onchange=attempt(async()=>{
 const old=currentBase(),previousTitle=id==='race'?trackTitle(Number($('circuit').value)):old.title;
 languageForGame($('gameLang').value);
 const next=currentBase();
 if($('title').value===previousTitle&&!customTitle)$('title').value=id==='race'?trackTitle(Number($('circuit').value)):next.title;
 refreshStory(old,next);
 if(id==='escale')for(const f of stopFields)if($(f).value===old.stop[f])$(f).value=next.stop[f];
 await show();
});
$('settings').onsubmit=attempt(show);
$('title').oninput=()=>{customTitle=true};
$('circuit').onchange=()=>{
 snowControl();
 if(id==='race'&&!customTitle)$('title').value=trackTitle(Number($('circuit').value));
};
$('settings').oninput=()=>{serial++;note('Clique sur Essayer pour actualiser l’aperçu.')};
[...$('levels').children].forEach((b,i)=>b.onclick=()=>{difficulty(i+1);$('settings').oninput()});
$('reroll').onclick=attempt(async()=>{$('seed').value=seed();projectId=uuid();await show()});
$('download').onclick=attempt(async()=>{const p=getProject();download(p,await bake(p),'html');note('Jeu autonome exporté. Les deux fins ont été vérifiées.')});
// Keep gift text outside the editor's drafts, shelf, project and file name.
const giftDialog=$('giftDialog'),giftForm=$('giftForm'),giftTo=$('giftTo'),giftMessage=$('giftMessage');
let giftProject;
const pilot=$('asPilot');
function clearGift(){
 giftProject=undefined;
 $('giftRecipient').textContent='';
 $('giftArt').replaceChildren();
 $('giftPilot').hidden=true;
 giftForm.reset();
 $('giftTiming').hidden=true;
 giftTo.setCustomValidity('');
 $('giftCount').textContent='0 / '+giftMessage.maxLength;
 $('giftDownload').disabled=false;
 $('giftError').textContent='';
}
function openGift(p,flight=false){
 clearGift();
 const many=p.missions.length>1;
 const first=compile(p).games[0];
 giftProject=p;
 $('giftHeading').textContent=flight?(english?'Who’s flying?':'Qui pilote ?'):many?(english?'Give this collection':'Offrir cette collection'):translate('Offrir ce jeu');
 $('giftInfo').textContent=many?(english?'One offline file with '+p.missions.length+' games and a printable card.':'Un seul fichier avec '+p.missions.length+' jeux hors ligne et une carte à imprimer.'):translate('Un fichier HTML contient le jeu et une carte à imprimer.');
 $('giftName').textContent=p.name;
 $('giftName').lang=p.lang||'fr';
 $('giftChip').hidden=many||flight;
 $('giftChip').style.setProperty('--cover',first.color);
 $('giftArt').hidden=!many&&!flight;
 if(many||flight)$('giftArt').innerHTML=coast(first.id,first.color);
 $('giftPilot').hidden=!flight;
 pilot.checked=flight;
 $('giftPilot').lastElementChild.textContent=english?'Name the pilot after the recipient':'Donner ce prénom au pilote';
 const limit=document.createElement('small');
 limit.textContent=english?'Up to 14 characters':'14 caractères maximum';
 $('giftPilot').lastElementChild.append(limit);
 giftDialog.showModal();
 giftDialog.scrollTop=0;
}
$('gift').onclick=attempt(()=>openGift(getProject()));
function dismissGift(){giftDialog.close();clearGift()}
$('giftClose').onclick=dismissGift;
giftDialog.oncancel=clearGift;
giftDialog.onclose=()=>{if(!giftDialog.open)clearGift()};
window.addEventListener('pagehide',dismissGift);
giftTo.oninput=()=>{
 giftTo.setCustomValidity('');
 const name=giftTo.value.trim();
 $('giftRecipient').textContent=name?(english?'For ':'Pour ')+name:'';
};
pilot.onchange=()=>giftTo.setCustomValidity('');
giftMessage.oninput=()=>{
 $('giftCount').textContent=giftMessage.value.length+' / '+giftMessage.maxLength;
 $('giftTiming').hidden=!giftMessage.value.trim();
 if($('giftTiming').hidden)$('giftReveal').value='start';
};
giftForm.onsubmit=async e=>{
 e.preventDefault();
 const p=giftProject,button=$('giftDownload');
 if(!p||!giftDialog.open||button.disabled)return;
 const to=giftTo.value.trim();
 if(!to){
  giftTo.setCustomValidity(translate('Indique à qui tu offres ce jeu.'));
  giftTo.reportValidity();return;
 }
 const hero=to.normalize('NFC');
 if(pilot.checked&&!$('giftPilot').hidden&&(hero.length>14||/[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(hero))){
  giftTo.setCustomValidity(english?'Use a first name up to 14 characters, or uncheck the pilot option.':'Utilise un prénom de 14 caractères maximum ou décoche l’option pilote.');
  giftTo.reportValidity();return;
 }
 const card={to,reveal:$('giftReveal').value,from:$('giftFrom').value.trim(),message:giftMessage.value.trim(),lang:english?'en':'fr'};
 button.disabled=true;
 $('giftError').textContent='';
 try{
  // A personal pilot belongs only to this copy. Never edit the original mission.
  const offered=pilot.checked&&!$('giftPilot').hidden?{...p,projectId:uuid(),missions:[{...p.missions[0],hero}]}:p;
  const html=await bake(offered);
  if(p!==giftProject||!giftDialog.open)return;
  const {id:kind,color}=compile(offered).games[0];
  const file=wrapGift(html,card,{title:p.name,kind,color});
  download(p,file,'html',english?'-gift':'-cadeau');
  dismissGift();
  if($('library').open)$('packStatus').textContent=english?'Gift ready. Share the downloaded HTML file.':'Cadeau prêt. Partage le fichier HTML téléchargé.';
  else note('Le cadeau est prêt. Partage le fichier HTML pour offrir le jeu.');
 }catch(err){
  if(p!==giftProject||!giftDialog.open)return;
  $('giftError').textContent=translate(labels.has(err?.message)?err.message:'Impossible de préparer le cadeau. Vérifie le jeu et les champs de la carte.');
 }finally{
  if(p===giftProject)button.disabled=false;
 }
};
$('recipe').onclick=attempt(()=>{const p=getProject();prove(compile(p));download(p,JSON.stringify(p,null,2),'json');note('Rouvre le JSON dans Mes cartouches ou avec world_create.')});
$('full').onclick=attempt(async()=>{if(!$('frame').requestFullscreen)throw Error('Plein écran indisponible. Exporte le jeu pour l’ouvrir seul.');await $('frame').requestFullscreen();$('preview').focus()});
$('save').onclick=attempt(()=>{
 const p=getProject();prove(compile(p));
 mergeShelf();
 const data=JSON.stringify(p);
 let k=pending.get(data);
 if(!k){
  if(shelf.some(t=>JSON.stringify(t)===data)){note('Cette cartouche figure déjà dans ta bibliothèque.');return}
  const stamp=Math.max(Date.now(),lastStamp+1);
  k=prefix+String(stamp).padStart(15,'0')+'.'+uuid();
  copies.set(k,p);pending.set(data,k);shelf.unshift(p);count();
 }
 try{localStorage.setItem(k,data);pending.delete(data);note('Copie conservée dans ce navigateur.')}
 catch{note('Copie en mémoire pour cette session. Exporte le fichier pour la garder.',true)}
});
let arranging=false,choices=[],packSource;
// Show compiled defaults without adding fields to a compact MCP recipe.
const courseLabels=new WeakMap();
function renderShelf(){
 const seen=new Set();
 arranging=false;
 choices=[];
 packSource={mode:'library',lang:gameLang,name:gameLang==='en'?'My games':'Ma collection',projectId:uuid()};
 collection=[];
 $('shelf').replaceChildren();
 if(!shelf.length)$('shelf').textContent=translate('Utilise « Garder une copie » pour retrouver tes jeux ici.');
 for(const p of shelf){
  if((p.lang||'fr')===gameLang){
   const m=p.missions[0],seed=m.seed??base[m.id].seed,difficulty=m.difficulty??2;
   try{
    const mission={...m,seed,difficulty};
    const config=compile({mode:'library',lang:gameLang,name:p.name,missions:[mission]});
    // Materialize defaults for older shelf entries in the export copy only.
    const game=config.games[0],identity=courseKey(game);
    mission.title??=game.title;
    mission.color??=game.color;
    if(!seen.has(identity)){
     if(collection.length<7){prove(config);collection.push(mission)}
     choices.push(mission);seen.add(identity);
    }
   }catch{}
  }
  const b=document.createElement('button'),icon=document.createElement('i'),tag=document.createElement('small');
  const first=p.missions[0],stock=base[first.id];
  icon.style.background=first.color??stock.color;
  tag.textContent=(english?'#':'N°\u00a0')+(first.seed??stock.seed);
  if(p.missions[0].id==='race'){
    const track=circuitNames[(p.missions[0].rules?.circuit??1)-1];
    const number=document.createElement('bdi');
    number.textContent=tag.textContent;
    tag.replaceChildren(translate(track),number);
  }
  const name=document.createElement('span');
  name.lang=p.lang||'fr';name.textContent=p.name;
  if(p.lang==='en')tag.append(' · EN');
  b.append(icon,name,tag);
  b.onclick=attempt(async()=>{$('library').close();rememberDraft();prepare(p.missions[0].id,p);await show()});
  $('shelf').append(b);
 }
 renderQueue();
}
function renderQueue(focus,step){
 const queue=$('packQueue'),toggle=$('composePack'),n=collection.length;
 $('starterPack').hidden=$('shelf').hidden=$('load').hidden=$('importNote').hidden=arranging;
 queue.hidden=$('packLabel').hidden=$('packRecipe').hidden=$('packHint').hidden=$('packStatus').hidden=!arranging;
 $('libraryTitle').textContent=arranging?'Collection':translate('Mes cartouches');
 toggle.hidden=$('pack').hidden=choices.length<2;
 $('packBar').hidden=choices.length<2;
 $('packGift').hidden=!arranging;
 $('pack').disabled=$('packGift').disabled=$('packRecipe').disabled=n<2;
 toggle.setAttribute('aria-expanded',String(arranging));
 toggle.textContent=arranging?(english?'Back to my games':'Retour aux cartouches'):(english?'Arrange collection':'Composer une collection');
 $('pack').textContent=(arranging?(english?'Export HTML':'Exporter en HTML'):(english?'Export the last '+n+' different courses':'Exporter les '+n+' derniers parcours distincts'))+' · '+(packSource.lang||'fr').toUpperCase();
 queue.replaceChildren();
 if(!arranging)return;
 $('packLabel').firstElementChild.textContent=english?'Collection name':'Nom de la collection';
 if(!focus)$('packName').value=packSource.name;
 $('packHint').textContent=english?'Pick 2 to 7 courses in your preferred order.':'Choisis 2 à 7 parcours dans l’ordre qui te plaît.';
 const selected=new Set(collection);
 const order=[...collection,...choices.filter(m=>!selected.has(m))];
 $('packStatus').textContent=(english?'Selected games':'Jeux sélectionnés')+' · '+n+' / 7';
 for(const [i,m] of order.entries()){
  const row=document.createElement('li'),label=document.createElement('label');
  const tick=document.createElement('input'),name=document.createElement('span'),tag=document.createElement('small');
  tick.type='checkbox';tick.checked=i<n;tick.disabled=!tick.checked&&n===7;
  tick.onchange=()=>{
   if(tick.checked)collection.push(m);
   else collection.splice(i,1);
   renderQueue(m);
  };
  const {title,seed}=courseLabels.get(m)??m;
  name.lang=packSource.lang||'fr';name.textContent=title;
  tag.textContent=(tick.checked?(i+1)+' · ':'')+(m.id==='race'?translate(circuitNames[(m.rules?.circuit??1)-1])+' · ':'')+'#'+seed;
  name.append(tag);label.append(tick,name);row.append(label);
  if(tick.checked)for(const d of [-1,1]){
   const button=document.createElement('button');
   button.dataset.step=d;
   button.disabled=i+d<0||i+d>=n;
   button.setAttribute('aria-label',(d<0?(english?'Move up':'Monter'):(english?'Move down':'Descendre'))+' · '+title);
   button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+(d<0?'M5 15L12 8L19 15':'M5 9L12 16L19 9')+'"/></svg>';
   button.onclick=()=>{
    collection.splice(i,1);collection.splice(i+d,0,m);
    renderQueue(m,d);
   };
   row.append(button);
  }
  queue.append(row);
 }
 if(focus){
  const row=queue.children[order.indexOf(focus)];
  (row.querySelector('button[data-step="'+step+'"]:enabled')||row.querySelector('input')).focus();
 }
}
$('composePack').onclick=()=>{
 if(arranging){mergeShelf();renderShelf()}
 else{arranging=true;renderQueue()}
};
function packProject(){
 if(collection.length<2||collection.length>7)throw Error('Collection invalide.');
 return canonical({...packSource,name:arranging?$('packName').value:packSource.name,missions:collection});
}
window.addEventListener('storage',e=>{
 if(e.key!==null&&e.key!==key&&!e.key.startsWith(prefix))return;
 mergeShelf();
 if($('library').open&&!arranging)renderShelf();
});
function arrange(raw){
 const next=canonical(raw);
 if(!next.projectId||next.missions.length>7||Object.keys(next).some(k=>!['mode','name','projectId','missions','lang'].includes(k)))throw Error();
 if(next.missions.some(m=>!Object.hasOwn(base,m.id)))throw Error();
 const config=compile(next);
 prove(config);
 next.missions.forEach((m,i)=>courseLabels.set(m,config.games[i]));
 packSource=next;choices=next.missions;collection=[...choices];arranging=true;
 renderQueue();$('composePack').focus();
}
function remixSix(){
 const sample=gameLang==='en'?sixEN:sixFR;
 arrange({...sample,projectId:uuid()});
}
$('starterPack').onclick=attempt(remixSix);
$('packGift').onclick=()=>{
 if(!$('packName').reportValidity())return;
 try{openGift(packProject())}
 catch{$('packStatus').textContent=english?'Check your collection name.':'Vérifie le nom de la collection.'}
};
$('load').onclick=()=>$('upload').click();
$('upload').onchange=async()=>{
 const file=$('upload').files[0];
 $('upload').value='';
 if(!file)return;
 const info=$('importNote');
 try{
  if(file.size>65536)throw Error();
  const raw=JSON.parse(await file.text());
  if(raw?.mode==='library'&&raw.missions?.length>1){
   if(!$('library').open)return;
   arrange(raw);
   return;
  }
  const p=validated(raw);
  const m=p.missions[0];
  // Reject projects whose extra fields would be silently dropped by this editor.
  if(!p.projectId||p.name!==m.title||!m.seed||!m.color||(!m.difficulty&&m.id!=='race')||Object.keys(p).some(k=>!['mode','name','projectId','missions','lang'].includes(k)))throw Error();
  if(Object.keys(m).some(k=>!['id','title','seed','difficulty','color','hero','companion','story','ending','alternate','rules','stop'].includes(k)&&!(m.id==='race'&&raceFields.includes(k))))throw Error();
  if(m.id==='crossing'&&(m.hero||m.companion||!modes.crossing[2].includes(m.rules?.signal)))throw Error();
  if(m.id==='escale'&&!m.stop)throw Error();
  const html=await bake(p);
  if(!$('library').open)return;
  rememberDraft();prepare(m.id,p);serial++;
  $('preview').srcdoc=html;
  $('library').close();note('Projet ouvert. Les deux fins ont été vérifiées.');
 }catch{
  info.className='error';
  info.textContent=translate('Choisis une cartouche JSON exportée par cet atelier. Pour une campagne ou des règles avancées, utilise world_create.');
 }
};
$('saves').onclick=()=>{
 $('importNote').className='';
 $('importNote').textContent=translate('Choisis le fichier créé avec « Projet MCP ». Garde une copie des changements en cours avant de le remplacer.');
 mergeShelf();renderShelf();
 $('library').showModal();
};
async function exportPack(recipe){
 if(arranging&&!$('packName').reportValidity())return;
 try{
  const p=packProject();
  if(recipe){
   prove(compile(p));download(p,JSON.stringify(p,null,2),'json');
   $('packStatus').textContent=english?'Reopen this project in My games.':'Rouvre ce projet dans Mes cartouches.';
  }else{
   const html=await bake(p);
   if(!$('library').open)return;
   download(p,html,'html');$('library').close();
   note('Collection exportée. Utilise les flèches pour choisir ton jeu.');
  }
 }catch{
  const info=arranging?$('packStatus'):$('importNote');
  info.textContent=english?'Cannot export. Check your selected games.':'Export impossible. Vérifie les jeux sélectionnés.';
 }
}
$('pack').onclick=()=>exportPack(false);
$('packRecipe').onclick=()=>exportPack(true);
$('close').onclick=()=>$('library').close();
const entry=location.hash.slice(1);
let initialLanguage='fr';
try{initialLanguage=localStorage.getItem(languageKey)}catch{}
setLanguage(['en','fr'].includes(request.get('lang'))?request.get('lang')==='en':initialLanguage==='en');
$('language').onchange=()=>{
 setLanguage($('language').value==='en');
 try{localStorage.setItem(languageKey,$('language').value)}catch{}
};
mergeShelf();
if(request.get('remix')==='sky'&&!entry)prepare('soar',{...sky,projectId:uuid()});
else prepare(Object.hasOwn(modes,entry)?entry:'soar');
const flightGift=!entry&&!request.has('remix')&&request.get('gift')==='flight';
if(flightGift){difficulty(1);$('value').value='1'}
attempt(show)();
if(!entry&&request.get('remix')==='six'){
 $('saves').click();
 remixSix();
}else if(flightGift){
 attempt(()=>openGift(getProject(),true))();
}
window.addEventListener('hashchange',()=>{
 const next=location.hash.slice(1);
 if(Object.hasOwn(modes,next))document.querySelector('[data-id="'+next+'"]').click();
});
