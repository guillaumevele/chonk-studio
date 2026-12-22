import {softRod} from './soft.js';
import {layout,spans,ring,cue,hauling} from './crossing.js';
import {port} from './port.js';
import {calves} from './calves.js';
import {animate} from './actor.js';
export function view(ctx){
  const {THREE:T,scene,camera,hero,actor,c}=ctx;
  const p=layout(c),city=port(ctx,p),animals=calves(ctx);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mesh=(g,col,opacity=1)=>{
    const x=new T.Mesh(g,new T.MeshBasicMaterial({color:col,opacity,transparent:opacity<1,depthWrite:opacity===1}));
    scene.add(x);return x;
  };
  const cylinder=softRod(T,.048,.048,1,20);
  const line=(color)=>mesh(cylinder,color);
  const connect=(o,a,b)=>{
    const d=b.clone().sub(a);
    o.position.copy(a).lerp(b,.5);o.scale.y=d.length();
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  };
  const rings=spans.map(i=>{
    const {x,y}=ring(i,p);
    const core=mesh(new T.TorusGeometry(.44,.108,10,42),0xffbd3d);
    const rim=mesh(new T.TorusGeometry(.45,.17,12,42),0x652f46);
    const glint=mesh(new T.TorusGeometry(.46,.036,10,28,2.4),0xfffbc3);
    const pulse=mesh(new T.TorusGeometry(.61,.034,8,36),0xfff5ac,.54);
    const chain=line(0x483a53);
    connect(chain,new T.Vector3(x,12,-.1),new T.Vector3(x,y+.46,-.1));
    core.position.set(x,y,0);rim.position.set(x,y,-.15);glint.position.set(x,y,.103);pulse.position.set(x,y,0);
    return {core,pulse,i};
  });
  const rope=line(0xffed91),shadow=mesh(new T.CircleGeometry(1,32),0x17122b,.44);
  shadow.rotation.x=-Math.PI*.5;shadow.scale.set(.76,.52,1);
  const dust=Array.from({length:11},(_,i)=>mesh(new T.OctahedronGeometry(.093),i%2?0xffeaae:0xc2fffb,.83));
  const pia=actor('diver','#46b5be');pia.position.set(35.9,p[3].y,-.53);pia.rotation.y=-.67;scene.add(pia);
  const bell=actor('pilot','#e55940');bell.position.set(95.6,p[8].y,-.36);bell.rotation.y=-.97;scene.add(bell);
  const sister=actor('keeper','#e3403e');sister.scale.setScalar(.91);scene.add(sister);
  const mitten=mesh(new T.SphereGeometry(.158,18,12),0xef2235);
  const thumb=mesh(new T.SphereGeometry(.072,18,12),0xd22d3d);
  const wrap=document.createElement('div');
  // The player sets the cartridge language before it opens any world.
  const english=document.documentElement.lang==='en';
  const say=(fr,en)=>english?en:fr;
  wrap.id='crossingPanel';wrap.hidden=true;
  wrap.innerHTML=`<style>
    #crossingPanel{position:absolute;inset:0;pointer-events:none;color:#fff4d9;font-size:26px;line-height:1.15;font-weight:720}
    #crossingPanel section{position:absolute;left:50%;transform:translateX(-50%);background:linear-gradient(125deg,#14203cf7,#1b2038f5);border:2px solid #fff2cc5e;border-radius:26px;box-shadow:0 12px 30px #1d103324}
    #crossingPanel .choice{top:84px;width:832px;padding:20px 26px}
    #crossingPanel strong{display:block;color:#ffce73;font-weight:850;font-size:23px;margin-bottom:7px}
    #crossingPanel .ways{display:flex;gap:14px;margin-top:18px}
    #crossingPanel button{pointer-events:all;font-size:25px;padding:10px 24px;flex:1}
    #crossingPanel b{color:#12223c;font-size:24px;line-height:37px;width:37px;display:inline-block;background:#ffca66;text-align:center;border-radius:50%}
    #crossingPanel button+button b,#crossingPanel .low b{background:#87ede1}
    #crossingPanel .beat{top:77px;min-width:510px;display:flex;gap:25px;align-items:center;padding:15px 32px 15px 17px}
    #crossingPanel .beat button{padding:0;flex:none;width:123px;height:123px;border-radius:50%;border:0;background:#0b1528;position:relative}
    #crossingPanel .beat b{width:63px;font-size:38px;line-height:63px}
    #crossingPanel .beat i{position:absolute;border-radius:50%;inset:17px;border:3px solid #fff4d878}
    #crossingPanel .beat i+ i{border:3px solid #ffdb86}
    #crossingPanel .beat .hit{box-shadow:inset 0 0 28px #5affa0,0 0 12px #71ffcf8c}
    #crossingPanel .beat .hit i{border-color:#9cffe0}
    #crossingPanel .score{display:flex;gap:9px;margin-top:9px;justify-content:center}
    #crossingPanel .score b{opacity:.42}
    #crossingPanel .score .done{opacity:1;background:#9de2b5;color:#134038}
    #crossingPanel .score .now{opacity:1;outline:2px solid white;outline-offset:2px}
    #crossingPanel .tune{flex:1;text-align:center}
    #crossingPanel .guide{position:absolute;background:#152039e8;padding:8px 18px 8px 10px;border-radius:28px;display:flex;align-items:center;gap:10px;transform:translate(-50%,-100%);box-shadow:0 4px 12px #20152a33;font-size:23px;white-space:nowrap}
    #crossingPanel .guide b{line-height:33px;width:33px;font-size:22px}
    #crossingPanel .winch{top:73px;width:590px;padding:24px;text-align:center}
    #crossingPanel .tension{border:3px solid #fff4;border-radius:20px;margin-top:18px;height:24px;position:relative;background:linear-gradient(to right,#72788e 37%,#7ae8c1 37% 80%,#ffc554 80% 91%,#ed595b 91%)}
    #crossingPanel .tension i{position:absolute;height:34px;width:9px;top:-8px;margin-left:-4px;background:white;border-radius:9px;box-shadow:0 2px 6px #02061b}
    #crossingPanel .winch .ways{margin-top:10px}
    #crossingPanel .winch .ways button{touch-action:none;padding:5px}
    #crossingPanel .winch strong{margin-bottom:3px}
    #crossingPanel .winch em{display:block;width:100%;height:5px;margin-top:10px;background:#ffffff20}
    #crossingPanel .winch em i{display:block;background:var(--gold);height:100%}
  </style>
  <section class="winch"><strong>${say('Le treuil de secours','Rescue winch')}</strong><span></span><div class="tension"><i></i></div><em><i></i></em>
  <div class="ways"><button data-hold="a"><b>A</b>${say('Tirer','Pull')}</button><button data-hold="b"><b>B</b>${say('Freiner','Brake')}</button></div></section>
  <div class="guide"><b></b><span></span></div>
  <section class="choice"><strong></strong><div>${say('Sa nageoire est prise dans le filet. Si on le libère, est-ce qu’on arrivera à temps pour ta sœur ?','Its fin is caught in the net. If we free the calf, will we reach your sister in time?')}</div>
  <div class="ways"><button><b>A</b>${say('Libérer le petit','Free the calf')}</button><button><b>B</b>${say('Foncer vers le bac','Race to the ferry')}</button></div></section>
  <section class="beat"><button aria-label="${say('Répondre au signal','Answer the call')}"><b></b><i></i><i></i></button><div class="tune"><strong></strong><span></span><div class="score"></div></div></section>`;
  document.getElementById('screen').append(wrap);
  const at=sel=>wrap.querySelector(sel),chooser=at('.choice'),band=at('.beat'),guide=at('.guide');
  at('.choice strong').textContent=c.companion+'  /  '+say('Plongeuse','Diver');
  const btn=at('.beat button');
  let action='',last='',camX=4;
  const held=new Set();
  let pulse='',ticks=0;
  for(const key of wrap.querySelectorAll('[data-hold]')){
    let keyboard=false;
    key.onkeydown=e=>{
      if(!['Space','Enter'].includes(e.code))return;
      e.preventDefault();keyboard=true;held.add(key.dataset.hold);
    };
    key.onkeyup=e=>{
      if(!['Space','Enter'].includes(e.code))return;
      e.preventDefault();held.delete(key.dataset.hold);keyboard=false;
    };
    key.onblur=()=>{if(keyboard)held.delete(key.dataset.hold);keyboard=false};
    key.onclick=e=>{if(e.detail===0&&!keyboard){pulse=key.dataset.hold;ticks=14}};
    key.onpointerdown=e=>{e.preventDefault();key.setPointerCapture(e.pointerId);held.add(key.dataset.hold)};
    key.onpointercancel=key.onlostpointercapture=key.onpointerup=()=>held.delete(key.dataset.hold);
  }
  for(const key of wrap.querySelectorAll('button:not([data-hold])'))key.onclick=()=>{action=key.querySelector('b').textContent.toLowerCase()};
  function overlay(s,mode){
    wrap.hidden=mode!=='play';
    if(wrap.hidden)return;
    chooser.hidden=s.mode!=='choice';band.hidden=hauling(s)||!['song','final'].includes(s.mode);
    at('.winch').hidden=!hauling(s);
    if(hauling(s)){
      at('.winch span').textContent=s.stall?say('Le câble a glissé !','The cable slipped!'):
        s.load>73?say('Freine avec B !','Press B to brake!'):
        s.load<37?say('Maintiens A pour tendre le câble','Hold A to tighten the cable'):
        say('Garde l’aiguille dans le vert','Keep the needle in the green');
      at('.tension i').style.left=s.load+'%';at('.winch em i').style.width=s.haul+'%';
    }else{held.clear();ticks=0}
    const l=s.platforms[s.safe],d=l.right-s.x,grap=spans.includes(s.safe);
    guide.hidden=s.mode!=='run'||s.hook||s.land<0||s.land===8||d>(grap?4.7:3.85);
    if(!guide.hidden){
      guide.style.left=Math.min(815,480+40*(l.right-camX)+75)+'px';
      guide.style.top=(300+40*(3.3-l.y)-106)+'px';
      at('.guide b').textContent=grap?'B':'A';guide.classList.toggle('low',grap);
      at('.guide span').textContent=grap?say('Maintenir','Hold'):say('Sauter','Jump');
    }
    if(!band.hidden){
      const {key,list,target,delta,inside}=cue(s,c);
      const song=s.mode==='song';
      at('.beat strong').textContent=song?say('Le chant du petit','The calf’s song'):say('L’appel de la mère','The mother’s call');
      at('.tune span').textContent=s.wait?say('Écoute…','Listen…'):inside?say('Maintenant !','Now!'):
        song?say('Réponds au petit','Answer the calf'):say('Guide le bac','Guide the ferry');
      btn.classList.toggle('hit',inside);btn.classList.toggle('low',key==='B');
      btn.firstChild.textContent=key;btn.setAttribute('aria-label','Note '+key);
      btn.lastChild.style.transform='scale('+(1+.53*delta/target)+')';
      const token=s.mode+s.beat;
      if(last!==token){
        last=token;
        const cells=[...list].map((k,i)=>{const b=document.createElement('b');b.textContent=k;b.className=i===s.beat?'now':i<s.beat?'done':'';return b});
        at('.score').replaceChildren(...cells);
      }
    }
  }
  function paint(s,time,dt,mode){
    const t=s.time,still=reduced.matches;
    const cover=mode==='cover';
    camX=cover?4:Math.min(89.75,Math.max(4,s.x+4.4));
    camera.position.set(camX,8.85,45);camera.lookAt(camX,3.3,0);
    city(s,cover?time:t,camX);animals(s,t,camX);
    hero.visible=true;hero.position.set(s.x,s.y,0);
    hero.rotation.y=s.dir*(s.mode==='run'?1.06:.58);
    hero.rotation.z=s.hook?-.27*Math.cos(s.hook.angle):s.land<0?-.11:0;
    hero.scale.setScalar(1.23);
    Object.assign(hero.userData,{speed:Math.min(1,Math.abs(s.vx)/7),pose:s.hook?'guard':s.land<0?'fly':'stand',
      reach:s.hook||s.flash>12?1:0,hand:1,mood:s.mode==='fall'?'hurt':s.freed?'glad':s.mode==='choice'?'doubt':'brave'});
    shadow.visible=hero.visible&&s.land>=0;shadow.position.set(s.x,s.y+.033,0);
    pia.visible=Math.abs(camX-36)<14;bell.visible=Math.abs(camX-95)<14;
    if(pia.visible)animate(pia,1,t);
    sister.visible=mitten.visible=thumb.visible=s.mode==='home'&&mode==='play';
    if(sister.visible){
      const n=1-Math.max(0,Math.min(1,(s.wait-52)/102));
      const x=still?s.x+1.15:99-(99-s.x-1.15)*n;
      const rise=n<1?.095*Math.abs(Math.sin(n*17)):0;
      sister.position.set(x,.55+rise,.56);sister.rotation.y=-.94;
      sister.userData.speed=n<1?1:0;sister.userData.mood='glad';sister.userData.reach=.8;
      animate(sister,0,t);
      hero.userData.mood='glad';hero.userData.reach=n*.61;bell.visible=false;
      mitten.position.set(x-.46,1.31+rise+.09*Math.sin(t*7),.79);
      thumb.position.copy(mitten.position);thumb.position.x-=.135;
    }
    if(bell.visible){bell.userData.mood=s.mode==='home'?'glad':'listen';animate(bell,0,t)}
    for(const {core,pulse,i} of rings){
      const active=i===s.safe;
      pulse.scale.setScalar(active&&!still?1.18+.23*Math.sin(t*5):1);
      core.material.color.setHex(active?0xffec8a:0xeb9941);
    }
    rope.visible=!!s.hook;if(s.hook)connect(rope,new T.Vector3(s.x+.42,s.y+1.4,.21),new T.Vector3(s.hook.x,s.hook.y,0));
    dust.forEach((v,i)=>{
      v.visible=!!s.flash&&!still;
      if(!v.visible)return;
      const n=s.flash/26,amp=(1-n)*1.75,theta=i*2.39;
      v.position.set(s.tx+Math.cos(theta)*amp,s.ty+.16+Math.abs(Math.sin(theta))*amp,.7);
      v.material.opacity=Math.min(1,n*2);v.rotation.z=theta+t*4;
    });
    overlay(s,mode);
  }
  paint.input=u=>{if(ticks>0){ticks--;u[pulse]=true}for(const key of held)u[key]=true;if(action){u[action]=true;action=''}};
  paint.hide=()=>{wrap.hidden=true;held.clear();ticks=0;action=''};
  paint.dispose=()=>wrap.remove();
  return paint;
}
