// Results stay in the local browser, separate from the cartridge's input log.

const clean=name=>Array.from((typeof name==='string'?name:'').normalize('NFC')
  .replace(/[\p{Cc}\p{Cf}]/gu,'').replace(/\s+/g,' ').trim()).slice(0,16).join('').trim();
const same=name=>name.toLowerCase();
export function scoreVol(s){
  return Math.max(0,3000-Math.round(10*s.time)-200*(s.misses||0)+300*Math.min(3,s.loops||0));
}
function format(points,flight,en){
  if(flight)return points.toLocaleString(en?'en-US':'fr-FR')+' pts';
  const pad=v=>String(v).padStart(2,'0');
  return Math.floor(points/6000)+':'+pad(Math.floor(points/100)%60)+(en?'.':',')+pad(points%100);
}
export function leaderboard(key,storage=()=>localStorage){
  const prefix='pocket.scores.v1.'+key+'.';
  const fallback=new Map();
  let temporary=false;
  function read(k){
    if(fallback.has(k))return fallback.get(k);
    try{return storage().getItem(prefix+k)}
    catch{temporary=true;return null}
  }
  function save(k,v){
    try{storage().setItem(prefix+k,v)}
    catch{temporary=true;fallback.set(k,v)}
    if(fallback.has(k))fallback.set(k,v);
  }
  function top(c,index,level,score){
    const id=[index,c.id,level].join('.');
    const flight=c.id==='soar';
    const raw=read(id);
    let list=[];
    if(raw&&raw.length<=8192)try{list=JSON.parse(raw)}catch{}
    if(!Array.isArray(list))list=[];
    if(score)list.push(score);
    const seen=new Set(),rows=[];
    for(const entry of list.filter(e=>e&&typeof e.name==='string'&&clean(e.name)&&
      Number.isSafeInteger(e.value)&&e.value>=(flight?0:1)&&e.value<=(flight?3900:8640000))
      .sort((a,b)=>flight?b.value-a.value:a.value-b.value)){
      const name=clean(entry.name);
      if(seen.has(same(name)))continue;
      seen.add(same(name));
      rows.push({name,value:entry.value});
      if(rows.length===10)break;
    }
    if(score)save(id,JSON.stringify(rows));
    return rows;
  }
  return {
    get temporary(){return temporary},
    player:()=>clean(read('name')),
    name:v=>save('name',clean(v)),
    top,
    record(c,index,s){
      if(s.status!=='won')return;
      const flight=c.id==='soar',t=c.id==='race'?s.age:s.time;
      if(!Number.isFinite(t)||t<=0)return;
      const result={name:this.player()||'Invité',value:flight?scoreVol(s):Math.round(t*100)};
      top(c,index,c.difficulty,result);
      return result;
    }
  };
}

const css=`
#podium{font:550 16px/1.35 DM,sans-serif;color:#fff8e9;background:#101d32;border:1px solid #fff3;border-radius:22px;width:min(440px,96vw);max-width:96vw;max-height:94dvh;padding:0;overscroll-behavior:contain}
#podium::backdrop{background:#050e1ccc}
#podium form{padding:18px;display:grid;gap:14px}
#podium header,#podium li{display:flex;justify-content:space-between;align-items:center;gap:10px}
#podium h2,#podium ol,#podium p{margin:0}
#podium h2{font-size:29px;letter-spacing:-.04em}
#podium label{font-weight:680}
#podium section{padding:14px 15px;border-radius:14px;background:#1a2a42}
#podium section p{margin-top:5px}
#podium section p:empty{display:none}
#podium #boardRule{font-weight:500;line-height:1.42;text-wrap:pretty}
#podium small{font-size:13px;color:#b5c3d5;line-height:1.4}
#podium #boardClose{border-color:transparent;background:transparent;color:#ffe4a0}
#podium [role=group] button{transition:none;border-radius:12px}
#podium [role=group] button[aria-pressed=false]{background:#26364b}
#podium header,#podium footer{isolation:isolate}
#podium output{font-size:20px;font-weight:780;overflow-wrap:anywhere}
#podium p,#podium label{font-size:14px;color:#d4dfef}
#podium input{display:block;width:100%;user-select:text;-webkit-user-select:text;background:#0a1326;color:inherit;font:600 16px DM,sans-serif;border:1px solid #fff4;padding:10px 12px;border-radius:10px;margin-top:5px}
#podium button{font-size:14px;min-height:44px;padding:8px 10px}
#podium :focus-visible{outline:2px solid #fff;outline-offset:2px}
#podium [role=group]{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
#podium [aria-pressed=true],#podium [type=submit]{background:#ffda74;color:#0c192b;font-weight:850}
#podium ol{list-style:none;padding:0;font-variant-numeric:tabular-nums}
#podium li{padding:8px 0;border-bottom:1px solid #fff2}
#podium li:first-child,#podium output{color:#ffda74}
#podium li span{flex:1;overflow-wrap:anywhere}
#podium strong{white-space:nowrap}
#podium footer{position:sticky;bottom:0;background:#101d32;padding-block:6px}
#podium footer button{width:100%;font-size:16px}
#podium section ol{max-height:min(27dvh,190px);overflow:auto;touch-action:pan-y}
#podium section ol:not(:empty){margin-top:6px}
@media(max-height:600px){#podium form{padding:12px;gap:8px}#podium section{padding:8px 10px}}
`;
const markup=en=>`
<form autocomplete="off">
  <header><h2 id="boardTitle">${en?'Challenges':'Défis'}</h2><button type="button" id="boardClose">${en?'Close':'Fermer'}</button></header>
  <label>${en?'Nickname on this device':'Pseudo sur cet appareil'}<input id="nickname" maxlength="24" placeholder="${en?'Guest':'Invité'}" spellcheck="false"></label>
  <div role="group" aria-label="${en?'Difficulty':'Difficulté'}"></div>
  <output></output>
  <section><strong id="boardHeading"></strong><ol aria-labelledby="boardHeading"></ol><p></p></section>
  <p id="boardRule"></p>
  <small></small>
  <footer><button type="submit">${en?'Confirm':'Valider'}</button></footer>
</form>`;

export function podium({key,el,reset,select,en=false}){
  const levels=[en?'Relaxed':'Détente','Normal','Expert'];
  const displayName=v=>en&&v==='Invité'?'Guest':v;
  const board=leaderboard(key);
  const style=document.createElement('style');style.textContent=css;document.head.append(style);
  const dialog=document.createElement('dialog');
  dialog.id='podium';dialog.setAttribute('aria-labelledby','boardTitle');
  dialog.innerHTML=markup(en);
  document.body.append(dialog);
  const get=selector=>dialog.querySelector(selector);
  const group=get('[role=group]'),name=get('input'),list=get('ol'),current=get('output');
  let c,index,level,result;
  const active=()=>dialog.open;
  function close(){
    if(!active())return;
    dialog.close();
    name.value='';reset();
  }
  function choose(n){
    level=n;
    Array.from(group.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n-1)));
    const rows=board.top(c,index,n);
    list.replaceChildren();
    for(const [i,row] of rows.entries()){
      const li=document.createElement('li'),player=document.createElement('span'),score=document.createElement('strong');
      player.dir='auto';player.textContent=displayName(row.name);
      score.textContent=format(row.value,c.id==='soar',en);
      li.append(String(i+1).padStart(2,'0'),player,score);list.append(li);
    }
    get('#boardHeading').textContent=(en?'Local top 10 · ':'Top 10 local · ')+levels[n-1];
    get('section p').textContent=rows.length?'':en?'No wins at this level yet.':'Pas encore de victoire à ce niveau.';
    get('small').textContent=en?(board.temporary?'Storage unavailable. Scores only last in this tab.':'One record per nickname in this browser. Leave blank to play as a guest.'):board.temporary?'Stockage indisponible. Résultats gardés dans cet onglet seulement.':
      'Un record par pseudo dans ce navigateur. Laisse le champ vide pour jouer en invité.';
  }
  for(const [i,label] of levels.entries()){
    const b=document.createElement('button');
    b.type='button';b.textContent=label;b.onclick=()=>choose(i+1);group.append(b);
  }
  function open(edit){
    if(active()||!c)return;
    reset();
    get('h2').textContent=en?(edit?'Challenges':'Leaderboard'):edit?'Défis':'Classement';
    name.value=board.player();
    get('label').hidden=group.hidden=get('footer').hidden=!edit;
    current.hidden=edit||!result;
    current.textContent=current.hidden?'':displayName(result.name)+' · '+format(result.value,c.id==='soar',en);
    get('#boardRule').textContent=en?(c.id==='soar'?'Start with 3,000 points. Each second costs 10 points and each miss costs 200. Earn 300 per loop, up to three times.':
      c.id==='race'?'Fastest three laps win. Garage time and the countdown are excluded.':'Fastest time wins. Pauses don’t count.'):c.id==='soar'?'3 000 points au départ. Chaque seconde coûte 10 points, chaque échec 200. Un looping rapporte 300 points, jusqu’à trois fois.':
      c.id==='race'?'Le meilleur chrono sur trois tours gagne. Le temps passé au garage et le décompte ne comptent pas.':
      'Le temps de jeu le plus court gagne, hors pauses.';
    choose(c.difficulty);
    if(!edit&&!board.temporary)get('small').textContent=en?'Each player’s best score in this browser.':'Meilleur résultat de chaque joueur dans ce navigateur.';
    dialog.showModal();dialog.scrollTop=0;
  }
  for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
    if(active())e.stopImmediatePropagation();
  },true);
  dialog.oncancel=e=>{e.preventDefault();close()};
  get('#boardClose').onclick=close;
  get('form').onsubmit=e=>{
    e.preventDefault();
    if(group.hidden)return;
    board.name(name.value);close();
    if(level!==c.difficulty)select(level);
  };
  el('records').onclick=()=>open(true);
  el('scores').onclick=()=>open(false);
  return {active,close,
    cover(game,i){close();c=game;index=i;result=null},
    finish(game,i,s){c=game;index=i;result=board.record(c,i,s)}
  };
}
