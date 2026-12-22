// An export-only layer. Never add a dedication to a project, a save or a proof.
function field(text,limit){
  if(typeof text!=='string'||text.length>limit||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(text))throw Error('Texte de carte invalide.');
  return text.normalize('NFC').trim().replace(/\s+/gu,' ').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// Original postcard cut-outs. Color is validated before it reaches any SVG attribute.
export function coast(kind,color){
 const racer=kind==='race',dusk=['brawl','pulse','rpg','moon'].includes(kind);
 const accent=/^#[0-9a-f]{6}$/i.test(color)?color:'#ed563f';
 const pines=Array.from({length:15},(_,i)=>{
   const right=i>6,x=right?364+(i-7)*15:6+i*15,y=right?277-(i-7)*4:278+i*3;
   return `<use href="#pcTree" transform="translate(${x} ${y}) scale(${(.35+(i*17%11)*.065).toFixed(2)})"/>`;
 }).join('');
 const plane=`<g transform="translate(219 329) rotate(-13)">
 <path fill="#f3fbde" opacity=".8" d="M-95 25h5l-23 182h-12ZM91 25h5l28 235h-12Z"/>
 <path d="M0-51Q-20-41-17-7L-6 68H6L17-7Q20-41 0-51Z" fill="#152e48"/>
 <path fill="${accent}" stroke="#162d42" stroke-width="4" d="M-104-1L-14-20H14L104-1L102 27L11 17H-11L-102 27ZM-39 49L0 40L39 49V60H-39Z"/>
 <path fill="#ffefc1" d="M-91-2l14-3v27l-14 1ZM91-2L77-5v27l14 1Z"/>
 <path fill="#fdd57d" stroke="#1b374a" stroke-width="3" d="M0-54Q-20-48-15-9L-4 60H4L15-9Q20-48 0-54Z"/>
 <path fill="#2f546a" d="M-10-12Q0-25 10-12L6 10H-6Z"/>
 <path stroke="#20374c" stroke-width="5" stroke-linecap="round" d="M-35-55H35M0 29V63"/>
 <circle r="6" fill="${accent}" cy="-55"/>
 </g>`;
 const kart=`<g transform="translate(173 418) rotate(-5) scale(.93)">
   <ellipse cx="0" cy="21" rx="100" ry="15" fill="#122638" opacity=".8"/>
   <path d="M-65 -31H65V11H-65Z" fill="#132433"/>
   <rect x="-84" y="-25" width="38" height="51" rx="9" fill="#132433"/><rect x="46" y="-25" width="38" height="51" rx="9" fill="#132433"/>
   <path d="M-79 -19h25m-25 8h25m-25 8h25m-25 8h25m106-24h25m-25 8h25m-25 8h25m-25 8h25" fill="none" stroke="#334555" stroke-width="4"/>
   <path fill="#17283c" d="M-52 -20Q-43 -60 0 -60T52 -20Z"/>
   <path d="M-31 -25q0 -22 31 -22t31 22Z" fill="#ffb22f"/>
   <path d="M-30 -54a30 30 0 1 1 60 0v9q-28 17-60 0Z" fill="#ffeabd" stroke="#17283c" stroke-width="4"/>
   <path d="M-28 -65q24 12 56 0v14q-32 10-56 0Z" fill="#1e3e52"/>
   <path d="M-7 -82h12l2 20H-5Z" fill="${accent}"/>
   <path fill="#f3a927" d="M-50 -23h100l-4 35h-92Z"/>
   <rect x="-61" y="-19" width="122" height="31" rx="7" fill="${accent}" stroke="#162b40" stroke-width="4"/>
   <path fill="#fff3cd" d="M-12 -17H14V9H-12Z"/><path fill="#17283c" d="M-6 -12H9v4L2 5h-6L3 -7h-9Z"/>
   <path fill="#ffe6aa" d="M-53 -11h21v7h-21zm85 0h21v7H32Z"/>
   <rect x="-64" y="12" width="128" height="7" rx="3" fill="#0b2132"/>
 </g>`;
 return `<svg class="post-scene" viewBox="0 0 440 510" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
 <defs>
   <linearGradient id="pcSky" x2="0" y2="1"><stop stop-color="${dusk?'#283771':'#42a4bc'}"/><stop offset=".76" stop-color="${dusk?'#dd7e8d':'#ffdba2'}"/><stop offset="1" stop-color="#ffab70"/></linearGradient>
   <linearGradient id="pcSea" x2="0" y2="1"><stop stop-color="#50bfd1"/><stop offset="1" stop-color="#0c516e"/></linearGradient>
   <path id="pcTree" fill="#143d44" d="M-3 3v-14h-14l9-18h-6l9-19h-4L0-77l9 29H5l9 19H8l9 18H3V3Z"/>
 </defs>
 <path fill="url(#pcSky)" d="M0 0h440v250H0z"/>
 <circle cx="281" cy="153" r="75" fill="#ffeeb2"/>
 <path fill="#fff2c7" opacity=".83" d="M-10 110h85l15-10h48l12 10h34l10 6H-10zm289 17h62l12-10h40l15-10h40v26H274zM81 148h133v3H81z"/>
 <path stroke="#203c51" fill="none" stroke-width="3" stroke-linecap="round" d="M178 108l10 4 9-5m13 11 6 3 6-4m-10-25 5 2 5-3"/>
 <path d="M0 148l38 8 37 21 29-8 47 21 13-4 49 24 28-8 25 6 47-14 40 14 67-47 20-6v92H0Z" fill="#7396a0"/>
 <path d="M0 169l50 18 42 21 38-5 38 22 65 6 5 8H0ZM440 183l-21 7-49 24-25-3-39 19-33 10h167Z" fill="#42697a"/>
 <path d="M0 232h440v280H0Z" fill="url(#pcSea)"/>
 <path d="M232 235h102v3H232zm23 7h66v3h-66zm-16 7h56v3h-56zm19 6h44v3h-44zm-19 9h43v3h-43zm-120-14h53v2h-53zm11 8h23v2h-23zm52 10h31v3h-31zm138-25h20v2h-20z" fill="#fff2bb"/>
 <path d="M0 214l47 10 54 43 46 7 61 39-34 91H0Zm440 8-44 19-61 8-35 33 49 18 91 40Z" fill="#214557"/>
 <path d="M440 228l-51 8-47 9-51 36h26l32-14 61 2 30-7ZM0 222l63 11 48 34 31 4 44 31H0Z" fill="#638e59"/>
 <g transform="translate(320 266) scale(.89)">
  <path fill="#f5eccb" d="M-18 2l9-74H9L18 2Z"/><path fill="#d94736" d="M-13-41H13L15-24H-15ZM-10-69H10L12-54H-12Z"/>
  <rect x="-12" y="-85" width="24" height="14" fill="#ffe098" stroke="#203143" stroke-width="4"/>
  <path fill="#203143" d="M-20-85 0-98l20 13ZM-19-71h38v5h-38zM-4 2v-12h8V2Z"/>
  <path fill="#fff1d2" d="M14-15h25V1H14Z"/><path fill="#e55433" d="M10-15h32L25-26Z"/>
 </g>
 ${pines}
 ${racer?`<path fill="#315c46" d="M0 272l157 21 54 6 99-21 130-4v236H0z"/>
 <path fill="#fff0bd" d="M323 279C212 282 363 303 202 322S-4 382 4 510h436v-69C73 363 292 338 310 312S250 291 323 279Z"/>
 <path fill="#c74f35" d="M318 280C212 284 363 306 203 326S4 382 26 510h414v-64C71 364 289 339 307 312S250 292 318 280Z"/>
 <path fill="#fff3d4" d="M0 437h71v25H0Zm17-43 52 4-5 12-55-3zm41-32 31 5-9 6-31-4Z" clip-path="url(#pcKerb)"/>
 <clipPath id="pcKerb"><path d="M318 280C212 284 363 306 203 326S4 382 26 510h414v-64C71 364 289 339 307 312S250 292 318 280Z"/></clipPath>
 <path fill="#394e62" d="M319 280C222 285 355 306 204 328S23 389 54 510h386v-43C56 364 285 336 303 313S256 292 319 280Z"/>
 <path d="M249 330l8-2-17 8-7 1zm26 103 43 20-6 4-44-22zm74 37 79 32v8h-24l-70-34Z" fill="#ffdf91"/>
 ${kart}`:`<path fill="#327559" d="M0 292l45 2 83 40 87 80 226 76v20H0zm440 19-46 36-54 21-60 122h160z"/>
 <path fill="#163a43" d="M0 350l73 50 98 32 116 11 153-68v135H0Z"/>
 <use href="#pcTree" transform="translate(56 445) scale(2.4)"/><use href="#pcTree" transform="translate(120 480) scale(1.7)"/><use href="#pcTree" transform="translate(416 465) scale(2.2)"/>
 ${kind==='soar'||kind==='fold'?plane:` <g transform="translate(242 351)"><path d="M-40 1h80L28 15h-55Z" fill="#152f41"/><path d="M-5-81v74h-33Z" fill="#fff1c6"/><path d="M1-79v72h38Z" fill="${accent}"/><path d="M-50 17h101v4H-50Zm25 12h33v2h-33z" fill="#f8d99a"/></g>`}`}
 </svg>`;
}

const style=`
#present{position:fixed;inset:0;display:flex;flex-direction:column;justify-content:safe center;align-items:center;overflow:auto;overscroll-behavior:contain;background:#102839;color:#172e3b;padding:24px clamp(14px,4vw,48px);font:500 17px/1.45 DM,sans-serif}
#present .post-paper{display:grid;grid-template-columns:46% minmax(0,1fr);flex:none;width:min(100%,896px);border:10px solid #fff9e9;border-radius:20px;overflow:hidden;background:#fff9e9;box-shadow:0 12px 32px #05152445}
#present .post-art{position:relative;min-height:475px;overflow:hidden;border-radius:11px}
#present .post-scene{position:absolute;width:100%;height:100%;inset:0;stroke:none;fill:none}
#present .post-copy{padding:clamp(23px,3.8vw,42px);display:flex;flex-direction:column;gap:22px;min-width:0;overflow-wrap:anywhere}
#present .post-mark{display:flex;align-items:center;gap:8px;font-weight:850;font-size:17px;letter-spacing:-.7px}
#present .post-mark svg{width:24px;height:24px;stroke:none;fill:currentColor}
#present .post-word{margin:auto 0}
#present h1{font-size:clamp(50px,6.4vw,76px);letter-spacing:-.054em;line-height:1.04;margin:0;padding:0 .06em .06em 0;word-break:normal;text-wrap:pretty}
#present.post-long h1{font-size:clamp(33px,4vw,48px)}
#present p{font:inherit;color:inherit;margin:16px 0 0;text-wrap:pretty}
#present #presentFrom{font-weight:770}
#present #presentFrom::before{content:'— ';color:#ac402e}
#present .post-title{display:flex;align-items:center;border-top:1.5px dashed #b4b8aa;gap:14px;padding-top:20px;font-size:19px;font-weight:750;line-height:1.15;letter-spacing:-.5px}
#present .post-title svg{stroke:none;width:36px;height:40px;flex:none}
#present .post-title small{display:block;color:#546357;letter-spacing:.13em;text-transform:uppercase;font-size:10px;font-weight:800;margin-bottom:5px}
#present .post-tools{flex:none;display:flex;justify-content:center;align-items:center;gap:14px;margin:26px 0 0;flex-wrap:wrap}
#present button{color:#fff9e9;display:flex;align-items:center;justify-content:center;font:700 16px/1.15 DM;min-height:50px;gap:10px}
#present button svg{width:20px;height:20px;stroke-width:1.8}
#present #presentPlay{background-color:#ffdc75;color:#142a39;border-color:transparent;padding-inline:30px}
#present #presentPlay:hover{background:#ffea9b}
#present #presentPrint{background:none;border-color:#ffffff60}
#present #presentPrint:hover{background:#ffffff14}
#present button:active{opacity:.82}
@media (max-width:680px){
 #present{padding:18px 14px max(22px,env(safe-area-inset-bottom));font-size:16px}
 #present .post-paper{display:flex;flex-direction:column;max-width:440px;border-width:7px;border-radius:17px}
 #present .post-art{min-height:0;aspect-ratio:1.15}
 #present .post-scene{height:112%;top:-12%}
 #present .post-copy{padding:20px 16px 17px;gap:18px}
 #present .post-mark{font-size:15px}
 #present .post-mark svg{width:20px;height:20px}
 #present .post-title{font-size:17px;padding-top:15px}
 #present h1{font-size:clamp(42px,12vw,56px)}
 #present p{margin-top:10px}
 #present .post-tools{width:min(100%,440px);display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:16px}
 #present button,#present #presentPlay{padding:10px 6px;font-size:15px;gap:7px}
 #present .post-tools svg{width:17px}
}
@media(max-height:540px) and (min-width:681px){
 #present{padding-block:8px;font-size:15px}
 #present .post-paper{grid-template-columns:37% minmax(0,1fr);max-width:760px;border-width:7px}
 #present button{min-height:44px;padding-block:9px}
 #present .post-art{min-height: min(320px,calc(100dvh - 86px))}
 #present .post-copy{padding:17px 22px;gap:12px}
 #present h1{font-size:43px}
 #present .post-title{padding-top:10px;font-size:16px}
 #present p{margin-top:8px}
 #present .post-tools{margin-top:10px}
}
@page{size:148mm 105mm;margin:0}
@media print{
 html,body,#present{position:static;width:148mm;height:auto;display:block;margin:0;overflow:visible;padding:0;background:white;print-color-adjust:exact;-webkit-print-color-adjust:exact}
 #present .post-tools{display:none}
 #present .post-paper{display:grid;grid-template-columns:41% minmax(0,1fr);width:148mm;max-width:none;height:104mm;box-shadow:none;border:3mm solid white;border-radius:0}
 #present .post-art{border-radius:0;min-height:0;aspect-ratio:auto}
 #present .post-scene{height:100%;top:0}
 #present .post-copy{padding:4mm;gap:3mm;font-size:10pt;line-height:1.28}
 #present .post-mark{font-size:11pt}
 #present h1{font-size:29pt}
 #present.post-long h1{font-size:17pt}
 #present p{margin-top:2mm}
 #present .post-title{padding-top:2mm;font-size:11pt;gap:2mm}
 #present .post-title small{font-size:7pt}
 #present .post-title svg{width:7mm;height:8mm}
 #present.post-dense .post-copy{gap:1.5mm;font-size:8pt}
 #present.post-dense h1{font-size:14pt}
 #present.post-dense .post-title{font-size:9pt}
}
`;

// Leave the trusted game bundle inert until opening. Keep the original URL and save origin.
// User text is only inserted into HTML text nodes, never into script or CSS.
const boot=`<script>
(()=>{
 const by=id=>document.getElementById(id);
 const card=by('present'),play=by('presentPlay');
 by('presentPrint').onclick=()=>window.print();
 play.onclick=()=>{
  play.disabled=true;
  const game=document.createElement('script'),source=by('presentEngine');
  game.textContent=source.textContent;
  card.remove();
  by('presentStyle').remove();
  source.replaceWith(game);
  by('go')?.focus({preventScroll:true});
 };
 function shortcut(e){
  if(e.target!==document.body||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.key!=='Enter')return;
  // The freshly mounted game listens on window. Do not spend this same Enter on Start.
  e.preventDefault();e.stopPropagation();
  play.click();
 }
 document.addEventListener('keydown',shortcut);
 play.addEventListener('click',()=>document.removeEventListener('keydown',shortcut),{once:true});
})();
</script>`;

// The print card always includes the full note. Only the optional gift file
// mounts this layer. It never pauses play or replaces a game instruction.
const letterStyle=`
#present #presentRead{margin-top:16px;background:#16394b;padding:12px 19px}
#present #presentRead:focus-visible{outline-color:#16394b;outline-offset:3px}
#presentLetter,#presentToast{position:absolute;background:#fff9e9;color:#142a39;border-radius:20px;overflow-wrap:anywhere;box-shadow:0 6px 24px #05152445}
#presentLetter{width:326px;right:30px;top:50%;transform:translateY(-50%);padding:24px;font:600 22px/1.26 DM,sans-serif;max-height:510px;overflow:auto}
#presentLetter p{margin:0;color:inherit;font:inherit}
#presentLetter button{color:#fff9e9;background:#16394b;font-size:21px}
#presentLetter #presentFrom{font-size:18px;margin-top:12px;color:#983b21}
#presentToast{pointer-events:none;top:87px;width:42%;left:29%;font:700 19px/1.24 DM,sans-serif;text-align:center;padding:11px 16px}
#presentToast span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
body.tall #presentToast{top:68px;width:92%;left:4%;font-size:15px}
@media print{#present #presentRead{display:none}#present #presentMessage[hidden]{display:block!important}}
`;
const letterBoot=`<script>
(()=>{
 const by=id=>document.getElementById(id);
 const read=by('presentRead'),note=by('presentMessage'),from=by('presentFrom');
 function reveal(){note.hidden=false;read.hidden=true}
 read.onclick=reveal;
 by('presentPlay').addEventListener('click',()=>{
  const letter=document.createElement('aside');
  letter.id='presentLetter';
  letter.lang=by('present').lang;
  letter.append(read,note,from);
  by('modal').append(letter);
  if(!note.hidden)return;
  read.addEventListener('milestone',()=>{
   if(!note.hidden)return;
   reveal();
   const toast=document.createElement('div');
   toast.id='presentToast';
   toast.lang=letter.lang;
   toast.dir='auto';
   toast.setAttribute('role','status');
   by('hud').append(toast);
   const excerpt=document.createElement('span');
   excerpt.textContent=note.textContent;
   toast.append(excerpt);
   setTimeout(()=>toast.remove(),6000);
  },{once:true});
 },{once:true});
})();
</script>`;

export function wrapGift(html,{to,from='',message='',lang='fr',reveal='start'},{title,kind,color}){
 const who=field(to,32),name=field(title,64),note=field(message,180),sign=field(from,32);
 const delayed=reveal==='first_goal'&&!!note;
 if(!who||!name||!['start','first_goal'].includes(reveal)||!['fr','en'].includes(lang))throw Error(lang==='en'?'Incomplete gift card.':'Carte incomplète.');
 const start='</script><script>/* ',at=html.indexOf(start),end=html.lastIndexOf('</body>');
 if(at<0||end<=at||!html.includes('<body><main id="screen">')||!html.includes('id="project" data-key="')||html.includes('id="presentEngine"'))throw Error('Jeu incompatible avec la carte.');
 const en=lang==='en',long=to.length>11,dense=to.length+from.length+message.length+title.length>148;
 const card=`<article id="present" lang="${lang}" aria-labelledby="presentGreeting" class="${long?'post-long':''} ${dense?'post-dense':''}">
 <div class="post-paper">
  <div class="post-art">${coast(kind,color)}</div>
  <div class="post-copy">
   <div class="post-mark"><svg viewBox="0 0 34 34" aria-hidden="true"><path fill-rule="evenodd" d="M2 1H24L31 8V16L24 23H13V29L4 33H2ZM8 7H12V10.5H15.5V14.5H12V18H8V14.5H4.5V10.5H8ZM18 15a2.3 2.3 0 1 0 4.6 0 2.3 2.3 0 0 0-4.6 0M23 10a2.3 2.3 0 1 0 4.6 0 2.3 2.3 0 0 0-4.6 0"/></svg>Pocket Studio</div>
   <div class="post-word">
    <h1 id="presentGreeting">${en?'For':'Pour'} <bdi id="presentTo">${who}</bdi></h1>
    ${delayed?`<button id="presentRead" aria-controls="presentMessage">${en?'Read your note now':'Lire le message maintenant'}</button>`:''}
    <p id="presentMessage" dir="auto"${note&&!delayed?'':' hidden'}>${note}</p>
    <p id="presentFrom" dir="auto"${sign?'':' hidden'}>${sign}</p>
   </div>
   <div class="post-title">
    <svg viewBox="0 0 36 40" aria-hidden="true"><path fill="#18384b" d="M2 1h26l6 6v31H2Z"/><path fill="#ecb654" d="M6 4h19l5 5v15H6Z"/><path fill="#254959" d="m6 22 7-11 5 7 3-3 9 9H6Z"/><circle fill="#fff2c2" cx="23" cy="10" r="3"/><path stroke="#fff4d9" stroke-width="1.5" d="M7 32h22M7 28h22"/></svg>
    <div><small>${en?'Your game':'Ta cartouche'}</small><bdi id="presentName">${name}</bdi></div>
   </div>
  </div>
 </div>
 <div class="post-tools">
 <button id="presentPlay"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4L20 12 6 20Z" fill="currentColor"/></svg>${en?'Open game':'Ouvrir le jeu'}</button>
 <button id="presentPrint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6Zm11-3h1"/></svg>${en?'Print card':'Imprimer'}</button>
 </div></article>`;
 return (html.slice(0,at)+'</script><script id="presentEngine" type="text/plain">/* '+html.slice(at+start.length,end)+(delayed?letterBoot:'')+boot+html.slice(end))
  .replace('</head>',()=>(delayed?'<style>'+letterStyle+'</style>':'')+'<style id="presentStyle">#screen,#touch{display:none!important}'+style+'</style></head>')
  .replace('<body>',()=>'<body>'+card);
}
