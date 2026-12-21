import {compile,courseKey,adventures,crossing,switches,canonical} from './catalog.js';
import {compose} from './compose.js';
import {identityOf} from './identity.js';
import * as soar from './soar.js';
import * as forge from './forge.js';
import * as bloom from './bloom.js';
import * as port from './crossing.js';
import * as escale from './escale.js';
import * as village from './village.js';
import * as swim from './swim.js';
import * as pulse from './pulse.js';
import * as brawl from './brawl.js';
import * as race from './race.js';
const engines={soar,forge,bloom,crossing:port,escale,village,swim,pulse,brawl,race};
const base={...adventures,crossing};
const stopFields=Object.keys(base.escale.stop);
const modes={
 soar:['Pilotage','Vent',['Brise','Alizé','Rafales'],'M2 14l8-5 1-6q1-2 2 0l1 6 8 5v2l-8-2-1 5 3 2H8l3-2-1-5-8 2Z','Flèches pour piloter, haut pour monter. Accélère avec A. Freine avec B pour amerrir ou largue le courrier avec A.'],
 bloom:['Énigme','Bassin',['Petit','Moyen','Grand'],'M12 20C3 20 2 14 2 10q8 0 10 10ZM12 20q2-10 10-10 0 10-10 10ZM7 11Q7 6 12 3q5 3 5 8','Une impulsion par bond. Relie toutes les feuilles sans repasser sur tes pas. A guide et B annule. Sans aide ni retour, tu gagnes un lotus d’or.'],
 forge:['Combat','Armure',['Légère','Trempée','Renforcée'],'M6 4l4 4-2 2-4-4zM10 12l9 9m-6-4 4-4M18 3l3 3-14 14-3-3zM4 13l7 7','Approche avec les flèches. A frappe, B pare. Maintiens une direction et presse B pour esquiver. Choisis ensuite l’onde ou la garde.'],
 crossing:['Plateforme','Chant',['BAAB','ABBA','BAB','ABABA','BBAABA'],'M3 19h18M5 16v-4h5v4M14 16V8h5v8M4 5h6M7 2v6','Déplace-toi vers le bac. Saute avec A, accroche les anneaux avec B. Près des filets, écoute le chant.'],
 village:['Village','Saison',['Soleil','Alternance','Pluie · récolte double'],'M3 11 12 3l9 8v10H3Zm6 10v-8h6v8','Flèches pour marcher. Près des parcelles, A sème une carotte et B une fleur. Parle et offre tes récoltes aux voisins. Chez toi, dors ou décore la maison.'],
 swim:['Nage','Courant',['Faible','Changeant','Puissant'],'M2 14q3-3 6 0t6 0 7 0M2 19q3-3 6 0t6 0 7 0M4 10l5-4 5 5m2-4a2 2 0 1 1 4 0 2 2 0 1 1-4 0','Flèches pour nager. A accélère. Tiens B près des nœuds jaunes pour libérer la raie. Respire dans les bulles et choisis ta destination.'],
 pulse:['Tir','Salves du boss',['Verticales','Alternées','En éventail'],'M12 2 3 19l9-4 9 4ZM12 17v5M3 3v5m18-5v5','Dirige le vaisseau de gauche à droite. Tiens A pour tirer. B absorbe les salves. Surveille la réserve du bouclier.'],
 brawl:['Bagarre','Soin des caisses',['1 point','2 points','3 points'],'M4 15 3 8a3 3 0 0 1 3-3l7-1a4 4 0 0 1 5 4v3l3-1-2 7-11 2zM8 19v3h10v-5','Déplace-toi dans les deux axes. Appuie plusieurs fois sur A pour enchaîner les frappes, ou charge puis relâche. B permet d’esquiver. Brise les caisses pour te soigner.'],
 race:['Course','Turbo des caisses',['Court','Classique','Prolongé'],'M3 10h18v8H3ZM4 10l3-6h10l3 6M6 14h2m8 0h2M5 18v2m14-2v2','Kart ou coupé, trois tours pour atteindre le podium. A accélère, B freine. Tiens les deux en virage pour déraper, puis relâche B. Brise les caisses pour le turbo.'],
 escale:['Escale',null,null,'M12 8v13M5 12H2a10 10 0 0 0 20 0h-3M8 11h8M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0','Déplace-toi avec les flèches. A permet de parler et de prendre les objets. Choisis ta réponse avec A ou B. Sur le perron, A pour entrer et B pour parler au voisin. Ailleurs, B indique le souvenir après la rencontre.']
};
const $=id=>document.getElementById(id);
const seed=()=>1+crypto.getRandomValues(new Uint32Array(1))[0]%2147483647;
const uuid=()=>crypto.randomUUID?.()||'pocket-'+seed()+'-'+seed();
const key='pocket.studio.v5.shelf';
const prefix=key+'.';
const copies=new Map();
const pending=new Map();
const drafts=new Map();
let id,level,projectId,serial=0,lastStamp=0,shelf=[],collection=[];
const note=(t,bad=false)=>{$('note').textContent=t;$('note').classList.toggle('error',bad)};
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
 drafts.set(id,{projectId,level,values:fields.map(el=>[el.id,el.value])});
}
function difficulty(n){
 level=n;
 [...$('levels').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i+1)));
}
function getProject(){
 if(!$('settings').reportValidity())throw Error('Vérifie les champs de la cartouche.');
 const m={id,title:$('title').value,seed:Number($('seed').value),difficulty:level,color:$('tint').value};
 if(id==='escale'){
  m.stop=Object.fromEntries(stopFields.map(f=>[f,$(f).value]));
  if($('weather').value==='clear')m.stop.weather='clear';
 }
 else if(switches[id]?.length)m.rules={[switches[id][0]]:id==='crossing'?$('value').value:Number($('value').value)};
 if(id==='forge')m.rules.style=$('style').value;
 const fields=id==='crossing'?['story','ending']:['hero','companion','story','ending','alternate'];
 for(const f of fields)if($(f).value!==base[id][f])m[f]=$(f).value;
 return compose({mode:'studio',games:[m],projectId});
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
 const m=p?.missions[0]||{},c={...base[id],...m};
 projectId=p?.projectId||uuid();
 for(const b of $('gallery').children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
 for(const field of ['title','hero','companion','story','ending','alternate','seed'])$(field).value=c[field]||'';
 $('tint').value=c.color;difficulty(c.difficulty||2);
 $('styleBox').hidden=id!=='forge';$('style').value=m.rules?.style||'choice';
 $('altBox').hidden=$('names').hidden=id==='crossing';
 const [,rule,options,,guide]=modes[id];
 $('guide').textContent=guide;
 $('rulesBox').hidden=!rule;
 $('stopSettings').hidden=$('stopBox').hidden=id!=='escale';
 if(id==='escale'){
  $('weather').value=c.stop.weather||'showers';
  for(const field of stopFields)$(field).value=c.stop[field]??base.escale.stop[field];
  return;
 }
 if(!rule)return;
 $('rule').textContent=rule;
 $('value').replaceChildren(...options.map((v,i)=>new Option(v,id==='crossing'?v:String(i+1))));
 $('value').value=m.rules?.[switches[id][0]]??(id==='crossing'?(c.seed%2?'BAAB':'ABBA'):id==='soar'?1+c.seed%3:2);
}
function prove(config){
 for(const c of config.games){
  const game=engines[c.id];
  for(const other of [false,true])for(const seek of c.stop?[false,true]:[other]){
   const s=game.create(c);
   for(let f=0;f<10800&&s.status==='playing';f++){
    const u=game.solve(s,c,other,seek);
    game.step(s,{x:u.x||0,y:u.y||0,a:!!u.a,b:!!u.b},c);
   }
   const expected=c.id==='crossing'?(other?'song':'winch'):(other?'alt':'main');
   if(s.status!=='won'||s.stage!==3||s.fin!==expected||(c.stop&&s.keepsake!==seek))throw Error('Ce parcours ne passe pas le contrôle des deux fins. Essaie une autre graine.');
  }
 }
}
async function bake(p){
 const config=compile(p);
 prove(config);
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(identityOf(config)));
 const key=[...new Uint8Array(digest)].slice(0,16).map(n=>n.toString(16).padStart(2,'0')).join('');
 const upgradeKey=config.games.some(g=>g.stop)?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(identityOf(config,1,1))))).slice(0,16).map(n=>n.toString(16).padStart(2,'0')).join(''):undefined;
 const data=JSON.stringify({...config,upgradeKey}).replaceAll('<','\\u003c');
 return blankGame.replace(/(<script type="application\/json" id="project" data-key=")[^"]+">[^<]+(?=<\/script>)/,(_,tag)=>tag+key+'">'+data);
}
async function show(){
 const token=++serial,p=getProject(),html=await bake(p);
 if(token!==serial)return;
 $('preview').srcdoc=html;
 note('Deux fins vérifiées · Clique dans le jeu pour jouer.');
}
function download(p,data,type){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type:type==='json'?'application/json':'text/html;charset=utf-8'}));
 a.href=url;a.download=p.name.replace(/[^\p{L}\p{N}-]+/gu,'-')+'-'+p.missions[0].seed+'.'+type;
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
   projectId=draft.projectId;difficulty(draft.level);
   for(const [field,value] of draft.values)$(field).value=value;
  }
  await show();
 });
 $('gallery').append(button);
}
$('settings').onsubmit=attempt(show);
$('settings').oninput=()=>{serial++;note('Clique sur Essayer pour actualiser l’aperçu.')};
[...$('levels').children].forEach((b,i)=>b.onclick=()=>{difficulty(i+1);$('settings').oninput()});
$('reroll').onclick=attempt(async()=>{$('seed').value=seed();projectId=uuid();await show()});
$('download').onclick=attempt(async()=>{const p=getProject();download(p,await bake(p),'html');note('Jeu autonome exporté. Les deux fins ont été vérifiées.')});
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
function renderShelf(){
 const seen=new Set();
 collection=[];
 $('shelf').replaceChildren();
 if(!shelf.length)$('shelf').textContent='Utilise « Garder une copie » pour retrouver tes jeux ici.';
 for(const p of shelf){
  if(collection.length<7){
   const m=p.missions[0],seed=m.seed??base[m.id].seed,difficulty=m.difficulty??2;
   try{
    const mission={...m,seed,difficulty};
    const config=compile({mode:'library',name:p.name,missions:[mission]});
    const identity=courseKey(config.games[0]);
    if(!seen.has(identity)){
     prove(config);
     collection.push(mission);seen.add(identity);
    }
   }catch{}
  }
  const b=document.createElement('button'),icon=document.createElement('i'),tag=document.createElement('small');
  icon.style.background=p.missions[0].color;tag.textContent='N° '+p.missions[0].seed;
  b.append(icon,p.name,tag);
  b.onclick=attempt(async()=>{$('library').close();rememberDraft();prepare(p.missions[0].id,p);await show()});
  $('shelf').append(b);
 }
 $('pack').hidden=collection.length<2;
 $('pack').textContent='Exporter les '+collection.length+' derniers parcours jouables distincts';
}
window.addEventListener('storage',e=>{
 if(e.key!==null&&e.key!==key&&!e.key.startsWith(prefix))return;
 mergeShelf();
 if($('library').open)renderShelf();
});
$('load').onclick=()=>$('upload').click();
$('upload').onchange=async()=>{
 const file=$('upload').files[0];
 $('upload').value='';
 if(!file)return;
 const info=$('importNote');
 try{
  if(file.size>65536)throw Error();
  const p=validated(JSON.parse(await file.text()));
  const m=p.missions[0];
  // Reject projects whose extra fields would be silently dropped by this editor.
  if(!p.projectId||p.name!==m.title||!m.seed||!m.color||!m.difficulty||Object.keys(p).some(k=>!['mode','name','projectId','missions'].includes(k)))throw Error();
  if(Object.keys(m).some(k=>!['id','title','seed','difficulty','color','hero','companion','story','ending','alternate','rules','stop'].includes(k)))throw Error();
  if(m.id==='crossing'&&(m.hero||m.companion||!modes.crossing[2].includes(m.rules?.signal)))throw Error();
  if(m.id==='escale'&&!m.stop)throw Error();
  const html=await bake(p);
  if(!$('library').open)return;
  rememberDraft();prepare(m.id,p);serial++;
  $('preview').srcdoc=html;
  $('library').close();note('Projet ouvert. Les deux fins ont été vérifiées.');
 }catch{
  info.className='error';
  info.textContent='Choisis une cartouche JSON exportée par cet atelier. Pour une campagne ou des règles avancées, utilise world_create.';
 }
};
$('saves').onclick=()=>{
 $('importNote').className='';
 $('importNote').textContent='Choisis le fichier créé avec « Projet MCP ». Garde une copie des changements en cours avant de le remplacer.';
 mergeShelf();renderShelf();
 $('library').showModal();
};
$('pack').onclick=attempt(async()=>{
 $('library').close();
 const p=compose({mode:'studio',name:'Ma collection',projectId:uuid(),games:collection});
 download(p,await bake(p),'html');note('Collection exportée. Utilise les flèches pour choisir ton jeu.');
});
$('close').onclick=()=>$('library').close();
const entry=location.hash.slice(1);
mergeShelf();prepare(Object.hasOwn(modes,entry)?entry:'soar');attempt(show)();
window.addEventListener('hashchange',()=>{
 const next=location.hash.slice(1);
 if(Object.hasOwn(modes,next))document.querySelector('[data-id="'+next+'"]').click();
});
