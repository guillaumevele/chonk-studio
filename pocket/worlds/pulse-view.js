import {softBox} from './soft.js';
import {floorY,coverY} from './pulse.js';
import {riftUniforms,riftHead,riftSky,riftArt} from './pulse-rift.js';

export function view({scene,hero,THREE:T,c}){
  const {sin,cos,PI,hypot}=Math;
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const ink=0x181236,plum=0x512467,ice=0x49ffeb,milk=0xfff9d5,
    gold=0xffbd3d,red=0xe94344,pink=0xff4284,blue=0x2362c9;
  const clock={value:0},planet={value:new T.Vector3()},twilight={value:0};
  const hidden=c.rules?.secret==='on',depths=hidden?riftUniforms():{};
  const sky=new T.Mesh(new T.PlaneGeometry(24.2,15.2),new T.ShaderMaterial({
    uniforms:{clock,planet,twilight,...depths,offset:{value:(c.seed%70)*.1}},
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float clock,offset,twilight;uniform vec3 planet;${hidden?riftHead:''}
      float curtain(float y,float u,float t){
        float b=y-.55-.134*sin(u+t)-.045*cos(u*2.7-t);
        float folds=u*7.+2.*sin(u*3.1+t)+t;
        float ray=.56+.2*cos(folds*5.)+.13*cos(folds*11.)+.11*sin(folds*23.);
        return ray*(exp(-abs(b)*(b>0.?8.:67.))+.3*exp(-abs(b)*160.));
      }
      // How much of a pixel lies inside the outline d<0: no stair on any crest.
      float cov(float d){return clamp(.5-d/max(fwidth(d),1e-5),0.,1.);}
      void main(){
        float u=v.x*7.+offset,t=clock*.24;
        float a=curtain(v.y,u,t),b=curtain(v.y-.13,u*1.28+1.,t*.74);
        vec3 col=mix(vec3(.055,.014,.15),vec3(.001,.003,.028),smoothstep(.24,.91,v.y));
        col+=mix(vec3(.006,.51,.46),vec3(.18,.018,.5),.5+.5*cos(u+t))*a;
        col+=mix(vec3(.03,.12,.43),vec3(.51,.037,.27),twilight)*b*.61;
        col+=vec3(.63,.077,.096)*exp(-abs(v.y-.242)*21.);
        // The tilted rings cross in front of the sphere only on the near side.
        vec2 p=((v-.5)*vec2(24.2,15.2)-planet.xy)/planet.z;
        float radius=length(p);
        col+=vec3(.24,.105,.36)*exp(-abs(radius-1.)*7.);
        vec2 q=mat2(.932,-.362,.362,.932)*p;
        float body=cov(radius-1.);
        if(body>0.){
          float z=sqrt(max(0.,1.-radius*radius));
          float lat=q.y+.11*z+.017*sin(9.*q.x+t);
          float lit=smoothstep(-.1,.89,dot(vec3(p,z),vec3(-.6,.7,.21)));
          float cloud=.61+.23*sin(lat*21.)+.1*cos(lat*57.)+.06*sin(lat*99.);
          vec3 globe=mix(vec3(.023,.011,.104),vec3(.63,.223,.43),lit*cloud);
          globe+=vec3(.64,.42,.29)*exp(min(0.,radius-1.)*29.)*(.25+lit);
          col=mix(col,globe,body);
        }
        float ring=length(q*vec2(1.,4.7));
        float band=min(cov(1.12-ring),cov(ring-1.58));
        if(band>0.){
          float density=mix(mix(mix(.24,.03,cov(1.29-ring)),.6,cov(1.32-ring)),.18,cov(1.49-ring));
          float seen=q.y<0.?1.:1.-body;
          col=mix(col,vec3(.75,.36,.46),band*seen*density*(.9+.1*sin(ring*173.)));
        }
        float far=.284+.04*sin(4.6*u)+.033*cos(15.*u)+.007*sin(66.*u);
        col=mix(col,mix(vec3(.28,.074,.19),vec3(.106,.025,.166),smoothstep(.18,.32,v.y)),cov(v.y-far));
        float tooth=abs(fract(u*1.72)-.5);
        float ridge=.255-.142*tooth+.017*sin(13.*u)+.023*cos(7.*u);
        float snow=.019+.011*sin(59.*u)+.007*cos(123.*u);
        float slope=u*1.72+.35*(ridge-v.y),face=cov(abs(fract(slope)-.75)-.25);
        vec3 rock=mix(vec3(.036,.015,.104),vec3(.086,.042,.154),face);
        rock+=vec3(.087,.054,.129)*(.46+face)*cov(ridge-snow-v.y);
        col=mix(col,rock,cov(v.y-ridge));
        float shore=.124+.024*sin(9.*u)+.017*sin(24.*u)+.004*cos(121.*u);
        col=mix(col,vec3(.012,.008,.057),cov(v.y-shore));
        float city=fract(u*9.);
        float height=.119+.064*fract(sin(floor(u*9.))*68.73);
        float tower=v.y<height+.004?cov(v.y-height)*cov(abs(city-.41)-.41):0.;
        if(tower>0.){
          float pane=cov(abs(fract(city*4.)-.3)-.2)*cov(abs(fract(v.y*92.)-.3)-.2);
          col=mix(col,vec3(.029,.013,.087)+vec3(.17,.064,.047)*pane*step(v.y,height-.006),tower);
        }
        if(v.y<.088){
          float ripple=sin(v.y*732.+3.*sin(u*8.+t)+t*3.);
          float gleam=pow(max(0.,ripple),6.)*(.54+.46*cos(9.*u+t));
          col=vec3(.015,.018,.083)+(vec3(.032,.119,.205)+vec3(.29,.048,.045)*pow(.5+.5*cos(u*9.),8.))*gleam;
        }
        ${hidden?riftSky:''}
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.position.z=-10;scene.add(sky);
  // Les décors, ailes et éclats réutilisent les mêmes quatre lots à chaque image.
  const tmp=new T.Object3D(),tint=new T.Color(),material=new T.MeshBasicMaterial();
  // One light from the upper left, read from the facets: flat cards become cut
  // stone and beads, for no extra triangle.
  material.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
    vec2 lit=normalize(instanceMatrix[0].xy)*normal.x+normalize(instanceMatrix[1].xy)*normal.y;
    vColor.rgb*=.98+.24*dot(lit,vec2(-.5,.8));`)};
  function pool(geo,n){
    const m=new T.InstancedMesh(geo,material,n);
    m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(m);return m;
  }
  const box=pool(softBox(T),700),gem=pool(new T.OctahedronGeometry(.5),850),
    ball=pool(new T.SphereGeometry(.5,20,8),390),ring=pool(new T.TorusGeometry(.47,.023,6,56),90);
  const batches=[box,gem,ball,ring];
  // Thin layers: painted order decides what is in front, pieces never cut each other.
  function put(m,k,x,y,z,w,h,r=0,d=m===box?.05:.012){
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(0,0,r);
    tmp.updateMatrix();m.setMatrixAt(m.count,tmp.matrix);m.setColorAt(m.count++,tint.set(k));
  }
  function line(k,x,y,X,Y,z,w){
    put(box,k,(x+X)/2,(y+Y)/2,z,hypot(X-x,Y-y),w,Math.atan2(Y-y,X-x));
  }
  let seed=c.seed;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const stars=Array.from({length:122},()=>[random()*24-12,random()*10-3,random()*.059+.019]);
  const village=Array.from({length:32},(_,i)=>[i*.76-11.75,.16+random()*.26,.25+random()*.32]);
  function harbor(t){
    for(let i=0;i<village.length;i++){
      const [x,h,w]=village[i],y=-6.13;
      put(box,ink,x,y+h*.5,-4,w,h);
      put(gem,plum,x,y+h,-3.9,w*1.3,.28);
      put(box,0xb67e71,x-w*.18,y+.09,-3.8,.07,.095);
      if(i%3)put(box,0xe29d6e,x+w*.19,y+.088,-3.8,.065,.09);
      if(i%5===0){
        put(box,ink,x,y+.48,-4.2,.19,.95);
        put(box,0xffbc82,x,y+.86,-4,.14,.12);
        put(gem,plum,x,y+.99,-4,.32,.18);
        for(let j=0;j<4;j++)put(box,0x855283,x+.045*sin(t+j),y-.16-j*.088,-4,.18-.03*j,.025);
      }
    }
  }
  function insect(x,y,size,queen,hit,t,variant,phase=1){
    const body=hit?milk:queen?gold:variant?pink:0xff7137;
    const draw=(m,k,u,v,z,w,h,a=0)=>put(m,k,x+size*u,y+size*v,z,size*w,size*h,a);
    if(queen){
      // Three rings of the astrolabe turn behind the hinge of each wing.
      draw(ring,0x74365d,0,0,-1.59,2.38,2.38);
      draw(ring,0xf6a157,0,0,-1.47,2.27,2.27);
      draw(ring,0xf6a157,0,0,-1.42,1.94,1.94);
      for(let j=0;j<20;j++){
        const a=t*.22+j*PI/10;
        draw(gem,j%5?gold:milk,cos(a)*1.12,sin(a)*1.12,-1.26,j%5?.15:.37,.065,a);
      }
    }
    for(const dir of [-1,1]){
      const count=queen?6:2;
      for(let i=0;i<count;i++){
        const a=(queen?.58-i*.227:variant?.82-i*1.1:.42-i*.74)+sin(t*(queen?3:9)+i*.5)*.11;
        const w=queen?2.36-i*.187+.045*phase:variant?.97-i*.23:.84-i*.14;
        if(queen){
          const plate=(m,k,r,z,l,h,offset=0)=>draw(m,k,dir*(.28+cos(a)*r-sin(a)*offset),sin(a)*r+cos(a)*offset,z+i*.17,l,h,a*dir);
          plate(gem,ink,w*.5,-1.11,w+.15,.68);
          plate(gem,0xb83a36,w*.51,-1.06,w,.58);
          plate(gem,i%2?0xef6431:gold,w*.53,-1.01,w*.95,.46,.057);
          plate(gem,milk,w*.68,-.96,w*.57,.135,.077);
          plate(gem,ink,w*.36,-.9,w*.58,.236);
          plate(gem,phase===1?ice:phase===2?gold:pink,w*.39,-.85,w*.42,.095);
          plate(ball,gold,w*.23,-.8,.086,.086);
          continue;
        }
        const u=(.34+w*.45)*cos(a)*dir,v=(.34+w*.45)*sin(a);
        draw(gem,ink,u,v,-.8+i*.12,w+.16,queen?.68:.59,a*dir);
        draw(gem,body,u,v,-.74+i*.12,w,.47,a*dir);
        draw(gem,milk,u*1.21,v*1.21,-.68+i*.12,w*.48,.18,a*dir);
        draw(ball,ink,dir*.51,v*.51,-.47,.24,.24);
        draw(ball,gold,dir*.51,v*.51,-.4,.15,.15);
      }
      if(queen){
        draw(ball,ink,dir*.61,0,.03,.44,.44);
        draw(ring,gold,dir*.61,0,.08,.36,.36);
        draw(gem,milk,dir*.61,0,.15,.21,.21,t*dir);
        draw(gem,ink,dir*.36,.76,.01,.28,.97,-dir*.41);
        draw(gem,gold,dir*.31,.75,.05,.22,.85,-dir*.41);
        draw(ball,ice,dir*.5,1.16,.11,.14,.14);
      }
    }
    draw(ball,ink,0,0,.1,1.2,1.32);
    draw(ball,body,0,.04,.2,1.04,1.14);
    draw(ball,ink,0,-.04,.3,.93,.62);
    for(const dir of [-1,1]){
      draw(ball,ice,dir*.19,-.03,.4,.11,.28,-dir*.21);
      if(!queen){
        draw(gem,variant?gold:milk,.19*dir,.365,.36,.15,variant?.65:.37,-dir*.45);
        draw(gem,ink,dir*.22,-.33,.36,.22,.11,dir*.37);
        draw(gem,gold,dir*.22,-.33,.42,.16,.065,dir*.37);
      }
      draw(ball,milk,dir*.19,.035,.49,.055,.092);
      if(queen){
        draw(gem,red,dir*.37,-.29,.43,.22,.11,dir*.37);
        draw(gem,body,dir*.25,.24,.45,.32,.09,dir*.32);
      }
    }
    if(queen){
      draw(ball,body,0,.33,.43,.4,.2);
      draw(gem,milk,0,.63,.46,.36,.83);
      draw(gem,gold,0,-.44,.45,.46,.58);
      draw(gem,milk,0,-.44,.55,.19,.32);
    }
  }
  // La pilote et son siège sont sculptés ensemble dans le repère du fuselage.
  hero.visible=false;
  let lastX=0,lean=0;
  function cockpit(draw,t,bank){
    const brass=0xbe6031,leather=0x491e32,skin=0xc36a49,light=0xf49c65,teal=0x087a86;
    const dx=.038*bank,dy=.009*sin(t*3),blink=cos(t*1.95+.8)>.995;
    const head=(m,col,x,y,z,w,h,r=0)=>draw(m,col,x+dx,y+dy,z,w,h,r);
    draw(ball,ink,0,.052,.36,.78,.9);
    draw(ball,teal,0,.083,.4,.684,.758);
    draw(ball,ink,0,.039,.44,.614,.67);
    draw(ball,blue,0,-.074,.48,.456,.385);
    for(const dir of [-1,1]){
      draw(box,gold,.102*dir,-.092,.53,.047,.246,-dir*.41);
      draw(ball,c.color,.184*dir,-.101,.56,.117,.235,dir*.31);
      // Oreillettes à ailettes en laiton et émail.
      head(gem,ink,dir*.284,.297,.48,.147,.352,-dir*.59);
      head(gem,gold,dir*.284,.297,.52,.109,.32,-dir*.59);
      head(gem,ice,dir*.308,.258,.56,.065,.222,-dir*.97);
      head(ball,ink,dir*.239,.142,.61,.143,.223);
      head(ball,brass,dir*.239,.147,.65,.115,.18);
      head(ball,gold,dir*.247,.169,.69,.096,.116);
      head(gem,teal,dir*.254,.174,.73,.053,.08);
    }
    draw(ball,ice,0,-.032,.62,.345,.098);
    head(ball,ink,0,.186,.65,.516,.504);
    head(ball,leather,0,.182,.69,.476,.46);
    head(ball,skin,0,.124,.73,.386,.333);
    head(ball,light,.006,.136,.77,.352,.297);
    head(ball,leather,-.074,.272,.81,.301,.119,.45);
    head(ball,leather,.128,.281,.81,.156,.102,-.64);
    // Le casque porte une crête décentrée et un croissant d’or.
    head(ball,teal,0,.349,.85,.39,.166);
    head(gem,ice,-.085,.414,.89,.123,.209,.92+.09*sin(t*4));
    head(ball,gold,0,.358,.93,.092,.092);
    head(ball,teal,.021,.371,.97,.072,.072);
    head(box,brass,0,.171,.85,.116,.039);
    for(const dir of [-1,1]){
      const u=dir*.103;
      head(ball,leather,u,.174,.85,.212,.186);
      head(ball,gold,u,.179,.89,.192,.164);
      head(ball,ink,u,.178,.93,.162,.135);
      head(ball,teal,u,.19,.97,.14,.088);
      head(ball,milk,u+.019*bank,.175,1.01,.058,blink?.009:.084);
      head(ball,ink,u+.021*bank,.169,1.05,.029,blink?.004:.059);
      head(gem,ice,u-.044,.211,1.05,.039,.028,.52);
      head(ball,skin,u,.079,.85,.064,.023);
    }
    head(ball,leather,.008,.047,.86,.103,.057,.12);
    head(ball,milk,.008,.059,.9,.085,.023,.12);
    // Les deux poignées et les gants suivent le même angle de braquage.
    const steer=-bank*.25;
    draw(box,ink,0,-.206,.91,.061,.16);
    draw(box,milk,0,-.148,.96,.366,.036,steer);
    for(const dir of [-1,1]){
      const u=.159*dir*cos(steer),v=-.148+.159*dir*sin(steer);
      draw(box,ink,u,v,1.01,.065,.163,steer);
      draw(ball,brass,u,v,1.06,.116,.11,steer);
      draw(ball,gold,u,v+.014,1.11,.107,.079,steer);
      draw(ball,milk,u-.033*dir,v+.016,1.16,.031,.047,steer);
    }
    draw(ball,ink,0,-.31,1.18,.696,.208);
    draw(ball,c.color,0,-.344,1.22,.647,.214);
    draw(gem,milk,0,-.406,1.26,.444,.261);
    draw(gem,teal,0,-.377,1.3,.194,.125);
  }
  function craft(x,y,k,t,cover){
    const turn=Math.max(-1,Math.min(1,(x-lastX)*6));
    lean=cover?.52*sin(t*1.3):lean+(turn-lean)*.24;
    lastX=cover?0:x;
    const bank=still?.matches?0:lean,theta=-bank*.13,co=cos(theta),si=sin(theta);
    const draw=(m,col,u,v,z,w,h,r=0)=>put(m,col,x+k*(co*u-si*v),y+k*(si*u+co*v),z,w*k,h*k,r+theta);
    for(const dir of [-1,1]){
      const jet=.195*sin(t*16+dir*.27);
      draw(gem,blue,.46*dir,-.79,-.32,.34,1.25+jet);
      draw(gem,ice,.46*dir,-.72,-.29,.19,1.07+jet);
      if(!still?.matches)for(let j=0;j<4;j++){
        const u=(t*2.7+j*.25)%1;
        draw(gem,ice,dir*(.46+.085*sin(6*u+j)),-.71-u,-.39,.047*(1-u),.25*(1-u));
      }
      draw(gem,ink,.56*dir,-.108,-.18,.52,1.19,-dir*.84);
      draw(gem,c.color,.68*dir,.019,-.16,.22,.82,-dir*.84);
      draw(gem,gold,.78*dir,.093,-.14,.056,.61,-dir*.84);
      draw(gem,ink,.56*dir,.29,.03,.23,.55);
      draw(gem,milk,.56*dir,.31,.06,.12,.42);
      draw(gem,ice,.46*dir,-.57,-.2,.22,.63+.15*sin(t*24));
      draw(gem,blue,.51*dir,-.18,-.1,.5,1.08,-dir*.86);
      draw(gem,milk,.43*dir,-.12,0,.35,.92,-dir*.86);
      draw(box,red,.56*dir,.02,.1,.18,.52);
      draw(box,gold,.56*dir,.25,.2,.19,.1);
      draw(box,ink,.56*dir,-.095,.22,.13,.048);
      draw(ball,milk,.56*dir,.045,.24,.076,.076);
      draw(gem,milk,.46*dir,-.49,-.13,.09,.33+.08*sin(t*24));
    }
    draw(ball,ink,0,0,.18,.91,1.25);
    draw(ball,c.color,0,0,.29,.8,1.14);
    cockpit(draw,t,bank);
  }
  const art=hidden?riftArt({put,line,box,gem,ball,ring,c,depths}):null;
  return (s,time,dt,mode)=>{
    const cover=mode==='cover',t=still?.matches?0:time;
    clock.value=t;
    for(const m of batches)m.count=0;
    planet.value.set(cover?5.7:8.2,cover?1.25:3.85,cover?4.65:2.55);
    twilight.value=cover?.27:Math.min(s.stage,2)*.44;
    const run=!cover&&s.secret?.run||0;
    if(hidden){
      depths.rift.value=run?Math.min(1,(run/46)**1.6,((600-run)/40)**1.4+.02):0;
      depths.sway.value=1.1*sin(t*.35);
      depths.storm.value=cover||s.stage<2||s.choice&&s.queenPhase<2?0:Math.min(1,s.tick/90)*(.3+.35*(s.queenPhase-1));
    }
    if(!run)stars.forEach(([x,y,r],i)=>{
      if(hypot(x-planet.value.x,y-planet.value.y)<planet.value.z)return;
      put(gem,i%4?0x958dcf:milk,x,y,-7,r,r*(1.9+.6*sin(i+t)));
      if(i%11===0)put(gem,milk,x,y,-6.8,r*3,r*.6);
    });
    if(!run)harbor(t);
    if(cover){
      insect(6.17,2.31+.18*sin(t),2.03,true,false,t,false);
      craft(4.5,-1.68+.13*sin(t*2),3.48,t,true);
    }else{
      if(art)art(s,t,still?.matches);
      if(s.choice)insect(0,2,2.1,true,false,t,false);
      for(const f of s.foes){
        insect(f.x,f.y,s.stage===2?1.54:.82,s.stage===2,f.flash,t+f.i,f.i>=5,s.queenPhase);
        if(s.stage===2){
          put(box,ink,0,5.57,1,10.4,.28);
          put(box,gold,-5+5*f.hp/f.maxHp,5.57,1.1,10*f.hp/f.maxHp,.14);
          for(const d of [-1,1]){
            put(box,ink,d*5/3,5.57,1.19,.07,.17);
            put(gem,gold,d*5.2,5.57,1.19,.35,.35);
          }
        }
      }
      if(s.warn)for(const p of s.warn.rays){
        const x=p.x+(p.y-floorY)*p.slope;
        const ready=1-s.warn.left/(s.warn.duration||60);
        line(0x81285e,p.x,p.y,x,floorY,-2,.078);
        line(pink,p.x,p.y,x,floorY,-1.92,.025+.04*ready);
        put(gem,milk,x,floorY+.38,.87,.13,.21);
        put(ring,pink,x,floorY,.86,1.06-.56*ready,1.06-.56*ready);
        put(ring,pink,x,floorY,.9,.5,.5);
      }
      for(const q of s.shields)if(q.hp&&!run){
        put(box,ink,q.x,coverY,-.15,2.44,.44);
        put(box,blue,q.x,coverY,0,2.34,.32);
        for(let i=0;i<5;i++)put(box,i<q.hp?ice:ink,q.x+(i-2)*.44,coverY,.2,.38,.14);
        for(const dir of [-1,1])put(gem,ice,q.x+dir*1.17,coverY,.28,.14,.43);
      }
      craft(s.x,floorY,1,t,false);
      if(s.guarding||s.inv)put(ring,s.guarding?ice:gold,s.x,floorY,1.4,2.15,2.15);
      if(s.guarding){
        put(ring,blue,s.x,floorY,1.35,2.24,2.24);
        for(let j=0;j<3;j++){
          const a=PI*.5+(j-1)*.54,x=s.x+cos(a)*.99,y=floorY+sin(a)*.99;
          put(gem,ink,x,y,1.56,.54,.39,a);
          put(gem,j<s.charge?gold:blue,x,y,1.67,.43,.29,a);
          if(j<s.charge)put(gem,milk,x,y,1.72,.28,.14,a);
        }
      }
      if(s.flare&&!still?.matches){
        const u=s.flare/22;
        for(let i=-5;i<=5;i++){
          const a=PI*.5+i*.26,r=.91+(1-u)*1.51;
          put(gem,i%2?gold:milk,s.x+cos(a)*r,floorY+sin(a)*r,1.16,.65*u,.13*u,a);
        }
      }
      for(const p of s.shots){
        if(p.prism){
          const a=-Math.atan2(p.vx,p.vy),dx=Math.sin(a),dy=-Math.cos(a);
          put(gem,0xf9702c,p.x+dx*.54,p.y+dy*.54,1.38,.35,1.71,a);
          put(gem,gold,p.x+dx*.21,p.y+dy*.21,1.49,.33,1.17,a);
          put(gem,milk,p.x,p.y,1.61,.2,.66,a);
          continue;
        }
        put(gem,ice,p.x,p.y-.25,1.5,.23,1.02);
        put(ball,milk,p.x,p.y+.02,1.6,.1,.56);
      }
      for(const p of s.hits){
        line(0xae2462,p.x,p.y,p.x-5*p.vx,p.y-5*p.vy,1.52,.122);
        line(pink,p.x,p.y,p.x-3*p.vx,p.y-3*p.vy,1.54,.075);
        put(ball,ink,p.x,p.y,1.65,.53,.53);
        put(ball,pink,p.x,p.y,1.76,.42,.42);
        put(ball,milk,p.x,p.y,1.88,.18,.18);
      }
      if(!still?.matches)for(const p of s.sparks){
        const r=p.age/23;
        const broken=p.tone==='gold'&&p.y>0;
        const absorbed=p.tone==='ice'&&p.y<0;
        if(broken){
          // Ailes de cuivre, rivets et morceaux de carlingue suivent des arcs distincts.
          const queen=s.choice,k=queen?1.55:1;
          if(r<.55)put(ring,gold,p.x,p.y,1.18,.28+r*3,.28+r*3);
          for(let j=0;j<(queen?14:8);j++){
            const dir=j%2?1:-1,a=j*2.39+p.x;
            const x=p.x+dir*k*(.19+r*(.9+.75*cos(a)));
            const y=p.y+k*(r*(1.15+1.6*sin(a))-2.3*r*r);
            const scale=k*(1-r*r),spin=dir*(2.1+j*.53)*r;
            put(j%3?gem:box,j%3?j%4?gold:red:plum,x,y,1.2,.44*scale,.18*scale,spin);
            put(gem,milk,x-.075*scale*cos(spin),y-.075*scale*sin(spin),1.31,.1*scale,.07*scale,spin);
          }
          continue;
        }
        if(absorbed){
          const shelter=Math.abs(p.y-coverY)<.23;
          put(ring,ice,p.x,p.y,1.7,.15+r*1.12,.15+r*(shelter?.42:1.12));
          for(const dir of [-1,1]){
            const a=dir*r*1.65;
            put(gem,milk,p.x+sin(a)*.9,p.y+(shelter?0:cos(a)-1)*.62,1.82,.33*(1-r),.11,a);
          }
          if(!shelter||s.shields.some(q=>q.hp&&Math.abs(q.x-p.x)<1.17))continue;
          for(let i=0;i<5;i++){
            put(box,i%2?ice:blue,p.x+(i-2)*(.17+r*.41),p.y+.3*sin(i)*r-r*r,1.4,.31*(1-r),.12,(i-2)*r*3);
          }
          continue;
        }
        for(let i=0;i<6;i++){
          const a=i*PI/3+r;
          put(gem,p.tone==='ice'?ice:gold,p.x+r*cos(a),p.y+r*sin(a),2,.33*(1-r),.095,a);
        }
      }
    }
    for(const m of batches){
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
  };
}
