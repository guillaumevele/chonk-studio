import {softBox,softRod} from './soft.js';
import {alleyDen} from './brawl-den.js';
import {lantern,street,greatGong} from './brawl-street.js';
export function view({scene,hero,camera,THREE:T,c,lane}){
  const {PI,sin,cos,min,max,abs}=Math,tau=2*PI;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
  let seed=c.seed>>>0;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const gold=0xffbd4d,ink=0x251930,red=0xe03c41,mint=0x52ffdf;
  function group(parent=scene){
    const g=new T.Group();parent.add(g);return g;
  }
  const mats=new Map(),cube=softBox(T),ball=new T.SphereGeometry(1,18,12),
    drum=softRod(T,1,1,1,20),brim=softRod(T,1,1,1,34);
  function pigment(col,lit=false){
    const key=col+'-'+lit;
    if(!mats.has(key))mats.set(key,lit?new T.MeshStandardMaterial({color:col}):new T.MeshBasicMaterial({color:col}));
    return mats.get(key);
  }
  function put(g,geo,col,x,y,z,w,h,d,lit=true){
    const m=new T.Mesh(geo,pigment(col,lit));g.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m;
  }
  // Eyelids, studs and toes stay round with far fewer facets.
  const bead=new T.SphereGeometry(1,12,8);
  const box=(g,...args)=>put(g,cube,...args),orb=(g,...args)=>put(g,Math.max(...args.slice(4,7))<.13?bead:ball,...args);
  function ring(g,r,w,col){
    const m=put(g,new T.RingGeometry(r-w,r,96),col,0,.035,0,1,1,1,false);
    m.rotation.x=-PI/2;return m;
  }
  function shadow(g,r){
    const m=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:0x100b23,opacity:.57,transparent:true,depthWrite:false}));
    m.rotation.x=-PI/2;m.position.y=.018;m.scale.set(r,r*.68,1);g.add(m);return m;
  }
  const panels=[],twilight=new T.Color(0xacc6ff),crimson=new T.Color(0xffb0a8);
  // The night deepens along the street, in one continuous wash.
  const tintAt=x=>new T.Color().lerp(twilight,smooth(((x-80)/64+.72)/.44)).lerp(crimson,smooth(((x-80)/64-.29)/.42));
  function panel(w,h,x,y,z,floor,draw){
    const canvas=document.createElement('canvas');canvas.width=w*64;canvas.height=h*64;
    draw(canvas.getContext('2d',{willReadFrequently:true}),canvas.width,canvas.height);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    // One continuous wash, even where the printed scenery repeats.
    map.wrapS=T.RepeatWrapping;map.repeat.x=3;
    const surface=new T.PlaneGeometry(w*3,h,96,1),tints=[];
    for(let i=0;i<surface.attributes.position.count;i++){
      const tint=tintAt(surface.attributes.position.getX(i)+80);
      tints.push(tint.r,tint.g,tint.b);
    }
    surface.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    const m=new T.Mesh(surface,new T.MeshBasicMaterial({map,vertexColors:true}));
    if(floor)m.rotation.x=-PI/2;
    m.position.set(x+w,y,z);scene.add(m);panels.push(m);
  }
  // Façades peintes, volets ajourés et enseignes en émail.
  panel(64,16,16,8,-6,false,(p,w,h)=>{
    const rect=(color,...args)=>{p.fillStyle=color;p.fillRect(...args)};
    const dot=(color,x,y,r)=>{p.fillStyle=color;p.beginPath();p.arc(x,y,r,0,tau);p.fill()};
    const sky=p.createLinearGradient(0,0,0,h);sky.addColorStop(0,c.sky);sky.addColorStop(1,'#975074');rect(sky,0,0,w,h);
    for(let i=0;i<380;i++)dot('#ffdca9',rand()*w,rand()*h,rand()*2);
    for(let x=0;x<w;x+=96){
      const y=230+rand()*200;rect('#372949',x,y,93,730);
      for(let j=0;j<20;j++)rect(rand()<.4?'#b06669':'#524167',x+8+j%4*21,y+12+Math.floor(j/4)*34,11,22);
    }
    for(let x=0,i=0;x<w;x+=320,i++){
      const y=395+rand()*75,cloth=['#af3449','#117c82','#c95439','#4e4084'][i%4];
      rect('#352039',x,y,319,h-y);rect('#15172f',x+14,674,292,350);
      for(let j=0;j<8;j++){
        rect(j%3?'#da6846':'#ffaf56',x+20+j*35,y+23,28,95);
        rect('#50243c',x+32+j*35,y+23,4,99);
      }
      for(let j=0;j<3;j++)rect('#341c36',x,y+40+j*32,320,5);
      rect('#151930',x-11,y-14,342,36);rect('#815078',x-16,y+11,352,5);
      for(let j=0;j<14;j++)rect('#343156',x+j*23,y-13,5,21);
      rect('#733745',x,594,320,31);
      // Lit paper, brighter behind the lamp. The stalls in front are modelled.
      const paper=p.createLinearGradient(0,690,0,870);paper.addColorStop(0,'#e9803f');paper.addColorStop(.55,'#ffb45c');paper.addColorStop(1,'#ffcf83');
      rect(cloth,x,641,320,60);p.fillStyle=paper;p.fillRect(x,690,320,190);rect('#331d38',x,874,320,150);
      for(let j=0;j<13;j++){p.fillStyle=j%3?'#ff8f4a1c':'#fff0b426';p.fillRect(x+20+j*23.4,690,22,190)}
      rect('#18162b',x+92,562,136,68);rect('#ed985e',x+95,565,130,62);rect('#422038',x+98,568,124,56);
      p.font='bold 30px serif';p.textAlign='center';p.fillStyle='#ffdc96';
      p.fillText((c.lang==='en'?['TEA','SILK','RICE','HONEY']:['THÉ','SOIE','RIZ','MIEL'])[i%4],x+160,607);
    }
  });
  panel(64,16,16,0,2,true,(p,w,h)=>{
    p.fillStyle='#221d38';p.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=47)for(let x=y%2?-60:0;x<w;x+=120){
      p.fillStyle=['#43375b','#392c4e','#403259','#352d51'][Math.floor(rand()*4)];
      p.fillRect(x,y,118,45);
      p.fillStyle='#76617a';p.fillRect(x,y,118,1);
    }
    for(let x=160;x<w;x+=320){
      p.save();p.translate(x,54);p.scale(1,2.4);
      const reflection=p.createRadialGradient(0,0,4,0,0,160);
      reflection.addColorStop(0,'#ffbc6296');reflection.addColorStop(.32,'#ff745756');reflection.addColorStop(1,'#ee383300');
      p.fillStyle=reflection;p.fillRect(-160,-30,320,195);p.restore();
    }
    const shadow=p.createLinearGradient(0,0,0,h);
    for(const [a,tint] of [[0,'#1c1028cc'],[.065,'#47152200'],[.5,'#20204205'],[.76,'#19153696'],[1,'#100e27']])shadow.addColorStop(a,tint);
    p.fillStyle=shadow;p.fillRect(0,0,w,h);
    for(let x=32;x<w;x+=192){
      const light=p.createRadialGradient(x,160,1,x,160,190);
      light.addColorStop(0,'#ff815e60');light.addColorStop(1,'#ff815e00');p.fillStyle=light;p.fillRect(x-190,0,380,360);
      for(let j=0;j<36;j++){
        p.fillStyle=j%3?'#ff9b6438':'#ffba7466';
        p.fillRect(x+rand()*70-35,40+rand()*580,6+rand()*36,1+rand()*4);
      }
    }
    for(const y of [83,679]){
      p.fillStyle='#e59060';p.fillRect(0,y,w,3);p.fillRect(0,y+8,w,1);
      for(let x=0;x<w;x+=64){
        p.save();p.translate(x,y+5);p.rotate(PI/4);p.fillRect(-6,-6,12,12);p.restore();
      }
    }
    for(let j=0;j<340;j++){
      p.fillStyle=j%3?'#d7857682':'#fabe78ba';p.beginPath();p.ellipse(rand()*w,rand()*730,5,2,rand()*PI,0,tau);p.fill();
    }
  });
  const stalls=street(T,scene,{tintAt,panels});
  // Soft lens and floor lights share one additive pass.
  const mask=document.createElement('canvas');mask.width=mask.height=96;
  const brush=mask.getContext('2d',{willReadFrequently:true}),glow=brush.createRadialGradient(48,48,0,48,48,48);
  glow.addColorStop(0,'#fff');glow.addColorStop(.28,'#ffffff8e');glow.addColorStop(1,'#ffffff00');
  brush.fillStyle=glow;brush.fillRect(0,0,96,96);
  const halos=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(mask),transparent:true,blending:T.AdditiveBlending,depthWrite:false}),20);
  halos.frustumCulled=false;scene.add(halos);
  const lightPose=new T.Object3D(),tintLight=new T.Color();
  function pool(x,y,z,width,height,col,angle=-PI/2){
    lightPose.position.set(x,y,z);lightPose.scale.set(width,height,1);
    lightPose.rotation.x=angle;lightPose.updateMatrix();
    halos.setMatrixAt(halos.count,lightPose.matrix);halos.setColorAt(halos.count++,tintLight.setHex(col));
  }
  const lamps=[],cords=[],papers=[{core:0xff7a4a,edge:0xb3222c},{core:0xffc35c,edge:0xc9662a}].map(q=>lantern(T,q)),paperMat=new T.MeshBasicMaterial({vertexColors:true});
  for(let i=0;i<54;i++){
    const x=-14+i*3,y=4.75+.55*cos(i*PI/3);
    const h=4.75+.55*cos((i+1)*PI/3);
    const cord=box(scene,ink,x+1.5,(y+h)/2,-4.2,3.1,.045,.045);
    cord.rotation.z=Math.atan2(h-y,3);cords.push(cord);
    const g=group();lamps.push(g);g.position.set(x,y,-4.2);
    g.add(new T.Mesh(papers[i%3?0:1],paperMat));
  }
  const gong=greatGong(T,scene);
  const bell=group(),goal=ring(scene,1.52,.11,mint);
  goal.position.set(131,.05,-3);
  orb(bell,red,0,.68,0,.18,.22,.18);
  put(bell,softRod(T,.28,.55,.77,24),gold,0,.18,0,1,1,1);
  put(bell,drum,0xffed91,0,-.17,0,.6,.1,.6);
  orb(bell,ink,0,-.3,0,.15,.17,.15);
  const echoes=Array.from({length:3},()=>ring(scene,1,.04,gold));
  const crates=Array.from({length:2},()=>{
    const g=group();shadow(g,1);
    box(g,0x803945,0,.62,0,1.32,1.24,1.26);
    for(let i=0;i<4;i++){
      box(g,0xc66a32,0,.16+i*.3,.64,1.36,.27,.08);
      box(g,0xe69449,0,1.26,i*.32-.48,1.38,.08,.28);
    }
    for(const a of [-1,1]){
      box(g,0xffbd66,a*.6,.62,.72,.16,1.28,.12);
      for(const b of [-1,1])orb(g,ink,a*.6,.62+b*.49,.79,.048,.048,.025);
    }
    box(g,0xffb051,0,.61,.74,1.52,.16,.12).rotation.z=.76;
    box(g,0x006a61,0,.61,.84,.59,.59,.08).rotation.z=PI/4;
    for(const a of [0,1])box(g,mint,0,.61,.9,a?.13:.43,a?.43:.13,.05,false);
    return g;
  });
  // The footprint never expands. A second chevron travels towards the
  // leading edge while the fist is drawn back.
  const length=lane.front-lane.back;
  const vermilion=0xff4c37,ivory=0xfff3c9;
  const telegraph=new T.PlaneGeometry(length,2*lane.half);
  const badge=new T.CircleGeometry(.65,32);
  const fist=new T.Shape();
  fist.moveTo(-.17,.23);fist.quadraticCurveTo(-.04,.36,.25,.29);
  fist.bezierCurveTo(.47,.26,.45,-.08,.32,-.13);
  fist.lineTo(.12,-.14);fist.quadraticCurveTo(.24,-.24,.08,-.28);
  fist.lineTo(-.17,-.21);fist.closePath();
  const gloveIcon=new T.ShapeGeometry(fist);
  const marker=(parent,x,y,z,a,w,h,col)=>{
    const m=box(parent,col,x,y,z,w,.03,h,false);
    m.rotation.y=a;
    return m;
  };
  function arrowHead(parent,x,y,col){
    const g=group(parent);g.position.set(x,y,0);
    for(const a of [-1,1])marker(g,-.225,0,a*.33,a*.598,.16,.91,col);
    return g;
  }
  // Veilleurs de laiton, jambes à ressort et gants articulés.
  const spike=softRod(T,.16,1,1,12),horn=softRod(T,.3,1,1,12);
  const bots=Array.from({length:5},(_,i)=>{
    const g=group(),body=group(g),arms=[],legs=[],eyes=[],joints=[],coat=[red,0x904aca,0xe85430,0x8946c2,0xbd2848][i];
    const ground=shadow(g,.93);
    const scout=i%2===1;
    const accent=scout?0xd4b2ff:0xffcb61;
    const visor=group(body);
    const crest=group(body);
    orb(body,coat,0,.83,0,.58,.57,.45);
    put(body,drum,ink,0,.58,0,.51,.15,.51);
    box(body,gold,0,.62,.48,.26,.18,.09);
    orb(body,ink,0,1.48,0,.63,.54,.54);
    put(body,brim,gold,0,1.76,0,.68,.09,.68);
    if(scout){
      orb(body,coat,0,1.82,0,.59,.32,.54);
      for(const a of [-1,1]){put(crest,horn,accent,a*.42,2.05,-.08,.12,.6,.12).rotation.z=-a*.42;orb(crest,0xfff3c9,a*.55,2.35,-.08,.065,.065,.065)}
    }else{
      put(body,softRod(T,.26,.69,.32,34),coat,0,1.95,0,1,1,1);
      orb(crest,gold,0,2.14,0,.12,.13,.12);
    }
    box(visor,accent,0,1.78,.57,.16,.16,.08,false).rotation.z=PI/4;
    // Each automaton has its own mouth: whiskers, a grille, a chin strap.
    if(i%3===0)for(const a of [-1,1])orb(visor,accent,a*.13,1.31,.53,.15,.045,.05).rotation.z=a*.3;
    else if(i%3===1)for(let j=-1;j<2;j++)box(visor,accent,j*.09,1.3,.52,.045,.12,.05);
    else{orb(visor,accent,0,1.27,.51,.13,.04,.05);orb(visor,coat,0,1.12,.4,.2,.1,.16)}
    for(const a of [-1,1]){
      const arm=group(body),leg=group(body);arms.push(arm);legs.push(leg);
      leg.position.set(a*.28,.51,0);arm.position.set(a*.55,1.08,0);
      put(leg,drum,gold,0,-.17,0,.12,.37,.12);orb(leg,ink,0,-.37,.07,.224,.16,.29);
      orb(arm,gold,0,0,0,.19,.19,.19);
      const shaft=put(arm,drum,ink,0,-.23,0,.135,.48,.135);
      const glove=group(arm);glove.position.y=-.52;
      orb(glove,coat,0,0,.04,.33,.32,.35);
      const cuff=put(glove,drum,gold,0,.2,0,.285,.12,.285,false);
      joints.push({glove,cuff,shaft});
      orb(body,gold,a*.6,1.5,0,.12,.17,.15);
      const eye=orb(visor,accent,a*.216,1.5,.51,scout?.088:.118,.082,.054,false);
      eye.rotation.z=a*.25;eyes.push(eye);
    }
    const bar=group(g);bar.position.y=2.53;
    box(bar,ink,0,0,0,1.4,.17,.08,false);
    const fill=box(bar,0xff9358,0,0,.06,1.28,.083,.05,false);
    const zone=group(g),tip=arrowHead(zone,lane.front-.12,.063,ivory);
    const arrow=arrowHead(zone,.58,.065,ivory);
    const tint=new T.MeshBasicMaterial({color:vermilion,transparent:true,opacity:.37,depthWrite:false});
    const paint=new T.Mesh(telegraph,tint);
    paint.rotation.x=-PI/2;paint.position.set((lane.front+lane.back)/2,.038,0);
    paint.renderOrder=1;zone.add(paint);
    const rails=[-1,1].map(a=>marker(zone,(lane.front+lane.back)/2,.053,a*(lane.half-.053),0,length,.106,vermilion));
    const warn=group(g);
    // A glove identifies the source. Floor arrows show where it will hit.
    put(warn,badge,ink,0,0,-.02,1.1,1.1,1,false);
    const flag=put(warn,badge,vermilion,0,0,0,1,1,1,false);
    const glyph=group(warn);
    put(glyph,gloveIcon,ivory,.015,0,.03,1.15,1.15,1,false);
    box(glyph,ivory,-.327,.01,.03,.16,.46,.032,false);
    const shield=group(body);
    for(const [r,z,col] of [[.68,.64,gold],[.58,.72,ink],[.39,.8,red],[.23,.86,gold]])
      put(shield,brim,col,0,.93,z,r,.1,r).rotation.x=PI/2;
    const crown=group(body);
    put(crown,drum,gold,0,2.22,0,.37,.24,.37);
    for(let j=0;j<5;j++){const a=(j-2)*.62;put(crown,spike,gold,.32*sin(a),2.46,.32*cos(a)-.03,.1,j%2?.34:.5,.1);orb(crown,j%2?mint:red,.32*sin(a),j%2?2.65:2.74,.32*cos(a)-.03,.06,.06,.06)}
    // Each robot owns its fade materials. Shared palette entries remain opaque.
    const dim=new Map(),parts=[];
    body.traverse(m=>{
      if(!m.isMesh)return;
      const normal=m.material;
      if(!dim.has(normal)){
        const soft=normal.clone();soft.transparent=true;soft.depthWrite=false;dim.set(normal,soft);
      }
      parts.push({m,normal,soft:dim.get(normal)});
    });
    return {g,body,ground,arms,joints,legs,zone,bar,fill,warn,shield,crown,
      crest,eyes,tip,arrow,tint,rails,glyph,flag,parts};
  });
  // Tao, fennec du marché. Les pieds et les gants ont chacun leur cible locale.
  hero.visible=false;
  const tao=group(),waist=group(tao),head=group(waist),tail=group(waist);
  const fur=0xf0752f,cream=0xffe6bc,plum=0x451c36,jade=0x064c56,silk=c.color;
  const joint=(g,x,y,z)=>{const a=group(g);a.position.set(x,y,z);return a};
  const point=new T.ConeGeometry(1,1,18);
  const cone=(g,col,x,y,z,w,h,d)=>put(g,point,col,x,y,z,w,h,d);
  const band=(g,col,y,r,h)=>put(g,drum,col,0,y,0,r,h,r*.83);
  const shade=shadow(tao,.93);
  waist.position.y=.66;
  orb(waist,jade,0,.33,0,.42,.49,.33);
  put(waist,softRod(T,.32,.54,.48,20),silk,0,.14,0,1,1,.76);
  band(waist,jade,-.095,.54,.06);
  band(waist,plum,.24,.455,.14);
  band(waist,gold,.29,.465,.025);
  for(const a of [-1,1]){
    const lapel=orb(waist,silk,a*.15,.54,.125,.23,.33,.2);lapel.rotation.z=a*.47;
    orb(waist,cream,a*.136,.543,.306,.046,.255,.033).rotation.z=a*.71;
    orb(waist,gold,a*.24,.025,.366,.046,.049,.025);
  }
  orb(waist,gold,0,.227,.39,.117,.117,.045);
  orb(waist,red,0,.227,.426,.068,.068,.033);
  band(waist,red,.765,.426,.16);
  band(waist,gold,.726,.43,.031);
  head.position.set(0,1.2,.045);
  orb(head,fur,0,.02,0,.626,.55,.523);
  orb(head,cream,0,-.203,.118,.584,.325,.428);
  orb(head,cream,0,-.196,.455,.276,.163,.189);
  orb(head,ink,0,-.132,.625,.102,.069,.061);
  const smile=orb(head,plum,0,-.289,.608,.096,.018,.02);
  const sides=[-1,1].map(a=>{
    const ear=joint(head,a*.38,.302,-.09);
    cone(ear,plum,0,.292,0,.304,.983,.194);
    cone(ear,fur,0,.207,.007,.313,.803,.197);
    cone(ear,0xffac89,0,.238,.082,.231,.632,.149);
    cone(ear,cream,0,.117,.13,.177,.38,.119);
    const eye=joint(head,a*.245,.003,.48);
    eye.rotation.y=a*.37;
    orb(eye,plum,0,.026,0,.14,.192,.063);
    orb(eye,cream,0,.005,.009,.134,.168,.063);
    const pupil=joint(eye,-a*.012,0,.037);
    orb(pupil,jade,0,0,.022,.097,.147,.05);
    orb(pupil,0x21c7ad,0,-.066,.045,.086,.07,.031);
    orb(pupil,ink,0,.013,.046,.069,.11,.041);
    orb(pupil,0xfffbef,-.036,.068,.088,.038,.042,.016,false);
    orb(pupil,cream,.041,-.047,.082,.017,.021,.012,false);
    const brow=orb(head,plum,a*.256,.216,.443,.155,.037,.046);
    brow.rotation.y=a*.42;
    orb(head,0xf29069,a*.383,-.157,.454,.083,.039,.037);
    for(let i=0;i<2;i++)cone(head,i?fur:cream,a*.55,-.195+i*.091,.086,.111,.331,.164).rotation.z=-a*(1.9-i*.56);
    const shoe=joint(tao,a*.26,.142,a*.19);
    orb(shoe,plum,0,-.045,.066,.213,.096,.326);
    orb(shoe,jade,0,.021,.073,.207,.148,.291);
    orb(shoe,gold,0,.035,.28,.173,.077,.088);
    band(shoe,silk,.149,.174,.094);
    const thigh=orb(tao,plum,0,0,0,.212,.31,.215);
    const sleeve=orb(waist,silk,0,0,0,.206,.28,.203);
    const cuff=orb(waist,jade,0,0,0,.156,.23,.155);
    const glove=group(waist);
    orb(glove,plum,0,0,-.028,.273,.284,.272);
    orb(glove,red,0,.038,.034,.261,.266,.271);
    orb(glove,0xff7649,0,.085,.224,.182,.13,.098);
    orb(glove,red,-a*.202,-.037,.091,.111,.139,.148);
    const trim=put(glove,drum,gold,0,-.077,-.2,.221,.095,.221);trim.rotation.x=PI/2;
    return {a,ear,eye,pupil,brow,shoe,thigh,sleeve,cuff,glove};
  });
  // Peigne en fleur de mandarinier, chaînette et grain d'or.
  const pin=joint(head,.468,.321,.281);
  for(let i=0;i<5;i++){
    const u=i*tau/5;
    orb(pin,red,.123*sin(u),.123*cos(u),0,.085,.112,.063).rotation.z=-u;
  }
  orb(pin,gold,0,0,.063,.078,.078,.053);
  const drop=joint(pin,.127,-.048,0);
  put(drop,drum,gold,0,-.151,0,.015,.29,.015);
  orb(drop,gold,0,-.319,0,.047,.061,.046);
  orb(drop,silk,0,-.41,0,.051,.089,.05);
  tail.position.set(0,.098,-.28);
  orb(tail,fur,0,.1,-.53,.252,.269,.61);
  orb(tail,cream,0,.219,-.946,.22,.231,.378).rotation.x=.39;
  const scarves=[-1,1].map(a=>{
    const joints=[];let parent=joint(waist,a*.187,.775,-.286);
    for(let i=0;i<5;i++){
      const seg=joint(parent,0,0,i?-.233:0);
      box(seg,i===4?gold:a<0?red:jade,0,0,-.119,.174,.046,.255);
      parent=seg;joints.push(seg);
    }
    return joints;
  });
  const up=new T.Vector3(0,1,0),dir=new T.Vector3(),shoulder=new T.Vector3(),
    elbow=new T.Vector3(),hip=new T.Vector3(),ankle=new T.Vector3();
  function limb(m,from,to){
    m.position.copy(from).lerp(to,.5);dir.subVectors(to,from);
    m.scale.y=dir.length()*.5+.106;m.quaternion.setFromUnitVectors(up,dir.normalize());
  }
  function pose(s,t,cover,swing,age){
    const still=reduced?.matches,ouch=s.fx.find(f=>f.type==='ouch');
    const run=!cover&&s.walk?1:0,dash=!cover&&s.dash?1:0,hit=!cover&&ouch?1-smooth(ouch.age/14):0;
    const focus=cover?0:s.charge/27,turn=cover?-1:s.face;
    const pull=cover||s.attack?0:smooth(s.charge/5),lead=s.chain===1?-1:1;
    const blow=cover?0:swing,spin=!still&&!cover&&s.power&&s.attack?tau*smooth(age/19):0;
    // Les pieds restent plantés. Seul le buste présente l'épaule du gant actif.
    const hand=s.chain===2?-1:1,direct=s.power?0:blow;
    const settle=!still&&!cover&&!s.power&&age>9&&age<14?.08*sin(PI*(age-9)/5):0;
    const breath=sin(t*3.4),stride=sin(t*12),jump=still?0:dash*.28*sin(s.dash*PI/13);
    const glad=!cover&&(s.mode==='choice'||s.mode==='chime');
    tao.scale.setScalar(cover?2.45:.98);
    tao.position.set(cover?2.34:s.x,0,cover?3.13:s.z);
    tao.rotation.y=turn*((cover?.39:1.04)+spin);
    shade.scale.set(.93-jump*.5,.59-jump*.3,1);
    waist.position.set(0,.69+.024*breath+.061*run*abs(stride)+jump-.116*focus-.1*dash-.054*pull,.17*blow-.12*pull);
    waist.rotation.set(.16*run+.46*dash+.19*blow-.26*hit-.09*pull,lead*.29*pull+turn*.28*blow+(turn*.25-hand*.23)*direct,0);
    if(!cover&&s.retry)waist.rotation.x=1.04;
    head.rotation.set(-.1-.16*run-.18*dash+.08*focus,turn*(cover?-.12:-.24)+.082*sin(t*1.73)+(hand*.18-turn*.25)*direct,.035*breath+.113*hit);
    drop.rotation.z=.24*sin(t*4.8)+.53*blow+.39*dash;
    smile.scale.y=glad?.045:.018+.04*blow;
    tail.rotation.set(.28+.17*sin(t*4)+.19*run,.47*sin(t*2.7)+.4*turn,0);
    const blink=min(1,.058+abs((t+.54)%3.21-1.6)*13);
    for(const {a,ear,eye,pupil,brow,shoe,thigh,sleeve,cuff,glove} of sides){
      eye.scale.y=hit?.14:blink;pupil.position.x=-a*.012+.023*turn+.009*sin(2*t);
      brow.rotation.z=a*(glad?-.16:.244+.18*focus+.2*blow);
      ear.rotation.z=-a*(.38+.044*sin(t*3+a)+.13*hit);
      ear.rotation.x=-.14-.35*dash-.21*run+.055*sin(t*5+a);
      shoe.position.set(a*(.272+.1*focus),.142+.17*run*max(0,a*cos(t*12))+jump,
        a*(.218*(1-run)+.434*run*stride+.11*dash));
      shoe.rotation.y=a*.2;
      hip.set(a*.201,waist.position.y+.017,0);ankle.copy(shoe.position);ankle.y+=.154;
      limb(thigh,hip,ankle);
      const punch=blow*(s.power||a===hand?1:0);
      const guard=.49+.038*breath+a*.051;
      glove.position.set(a*(.475-.237*punch+.265*(spin?blow:0)),
        guard+.14*focus+.16*punch-.16*dash+.075*run*a*stride+(glad?.47:0),
        .56+a*.102+(1.12-.10*a)*punch-.21*focus-.11*run*a*stride-(a===lead?.31:-.1)*pull-(a===hand?settle:0));
      glove.rotation.x=-.39+.32*punch;
      shoulder.set(a*.321,.562,0);elbow.set(a*(.536-.167*punch),.232+.313*punch,.175+.619*punch);
      limb(sleeve,shoulder,elbow);limb(cuff,elbow,glove.position);
    }
    scarves.forEach((chain,j)=>chain.forEach((seg,i)=>{
      seg.rotation.x=(i===0?-.29+.51*run+.6*dash:0)+.14*sin(6*t-i+j)+.11*blow;
      seg.rotation.y=(i===0?(j?-.64:.64):0)+.119*sin(4*t-i+j);
      seg.rotation.z=.25*cos(t*5-i);
    }));
  }
  const base=group(),track=ring(base,1.02,.08,mint),charge=ring(base,3.35,.055,gold);
  // Tapered silk strokes in the plane of the gloves. A second edge follows the sweep.
  function ribbon(span,col){
    const pos=[],indices=[];
    for(let i=0;i<=24;i++){
      const k=i/24,a=(k-.72)*span;
      for(const r of [1,1-.115*sin(PI*k)*k*1.6])pos.push(r*cos(a),0,r*sin(a));
      const j=2*i;
      if(i)indices.push(j-2,j-1,j,j,j-1,j+1);
    }
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3));mesh.setIndex(indices);
    const stroke=new T.Mesh(mesh,new T.MeshBasicMaterial({color:col,side:T.DoubleSide}));
    base.add(stroke);return stroke;
  }
  const streaks=[ribbon(1.42,0xffedb5),ribbon(2.3,gold),ribbon(2.44,mint)];
  const dust=Array.from({length:6},()=>orb(base,0xb5988b,0,0,0,.1,.1,.1,false));
  const arrow=group();
  for(const a of [-1,1])box(arrow,gold,0,a*.26,0,.88,.2,.16,false).rotation.z=-a*.72;
  const pieces=Array.from({length:8},()=>Array.from({length:9},(_,j)=>
    box(scene,j%3?0xe18b42:gold,0,0,0,1,1,1)));
  function debris(s){
    pieces.forEach((pool,i)=>{
      const f=s.fx[i];
      pool.forEach((m,j)=>{
        m.visible=!!f;if(!f)return;
        const wood=f.type==='wood',a=j*2.4+f.x,t=f.age/(wood?47:23);
        if(!wood){
          const hit=f.type==='hit'||f.type==='out',heavy=f.type==='out';
          const u=smooth(f.age/(heavy?18:13)),distance=.29+(heavy?1.05:.77)*u;
          m.visible=u<1&&(!reduced?.matches||j%2===0);
          const spread=reduced?.matches?.57:distance*(j%2?.74:1);
          m.position.set(f.x+spread*cos(a),1.42+spread*sin(a),f.z+.72);
          m.scale.set((heavy?.62:.39)*(1-u),.09*(1-u),.08);
          m.rotation.set(0,0,a);
          m.material=pigment(hit?(j%2?gold:0xffe2a6):f.type==='shield'?mint:0xff8944);
          return;
        }
        const r=(.5+t*1.7)*(j%2?.83:1);
        const y=max(.08,(1-t)*(.87+6*t)-2*t*t)+.34*max(0,sin((t-.75)*13))*(t>.75?1:0);
        m.position.set(f.x+r*cos(a),y,f.z+r*sin(a));
        const size=min(1,(1-t)*5);
        m.scale.set(.86*size,.16*size,.23*size);
        m.rotation.set(t*PI*3,a+t*4,PI*2*min(1,t/.75));
        m.material=pigment(j%3?0xe18b42:gold,true);
      });
    });
  }
  // Keep the original articulated hierarchy for posing. Submit opaque
  // repeated pieces as instances, leaving alpha-sorted rivals untouched.
  const batches=new Map(),rigs=[tao,...crates,...lamps,...cords];
  for(const rig of rigs)rig.traverse(part=>{
    if(!part.isMesh||part.material.transparent)return;
    const id=part.geometry.uuid+part.material.type;
    if(!batches.has(id))batches.set(id,{parts:[]});
    batches.get(id).parts.push({part,rig});
    part.layers.disable(0);
  });
  for(const batch of batches.values()){
    const {parts}=batch,first=parts[0].part;
    const mesh=new T.InstancedMesh(first.geometry,first.material.vertexColors?first.material:pigment(0xffffff,!!first.material.isMeshStandardMaterial),parts.length);
    mesh.frustumCulled=false;batch.mesh=mesh;scene.add(mesh);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  function submit(){
    for(const rig of rigs)if(rig.visible)rig.updateMatrixWorld(true);
    for(const {mesh,parts} of batches.values()){
      mesh.count=0;
      for(const {part,rig} of parts)if(rig.visible){
        mesh.setMatrixAt(mesh.count,part.matrixWorld);
        mesh.setColorAt(mesh.count++,part.material.color);
      }
      if(mesh.count)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true;
    }
    halos.instanceMatrix.needsUpdate=halos.instanceColor.needsUpdate=true;
  }
  const secret=c.rules?.secret==='on'?alleyDen(T,scene,c):null;
  const leather=[];if(secret)for(const {glove} of sides)glove.traverse(m=>{if(m.isMesh&&m.material!==pigment(gold,true))leather.push({m,plain:m.material,gilt:pigment({[red]:0xffc02e,[0xff7649]:0xfff0a8}[m.material.color.getHex()]??0xa8621c,true)})});
  const gild=on=>{for(const q of leather)q.m.material=on?q.gilt:q.plain};
  return function paint(s,clock,dt,mode){
    const cover=mode==='cover',still=reduced?.matches,t=still?0:cover?clock:s.time;
    const cx=cover?-3:s.mode==='den'?33:max(s.left+2,min(s.mode==='go'?s.right+6:s.right-2,s.x+1.6));
    const den=!cover&&s.mode==='den';
    camera.zoom=cover?1.07:den?1.13:1.24;camera.updateProjectionMatrix();
    camera.position.set(cx,cover?7:den?10:11.5,20);camera.lookAt(cx,den?2.15:1.37,0);
    halos.count=0;stalls(cx,cover?11.3:9.8);
    const hidden=secret?secret(s,t,cx,{cover,still,panels,gloves:sides.map(q=>q.glove),gild}):{inside:false,dark:0};
    lamps.forEach((g,i)=>{
      const {x,y,z}=g.position;
      g.rotation.z=.079*sin(t*1.7+i*.43);g.visible=abs(x-cx)<(cover?11.8:10.3)&&abs(x-131)>3&&!hidden.inside&&!(hidden.dark>.3&&(i*7)%5<3);
      cords[i].visible=abs(cords[i].position.x-cx)<14&&!hidden.inside;
      if(g.visible)pool(x+.72*sin(g.rotation.z),y-.72+.32,z+.68,2.95,3.2,i%3?0x7a2b18:0x6e3f1c,-.4);
    });
    crates.forEach((g,i)=>{
      const p=s.boxes[i];g.visible=!!p.hp&&!cover&&!hidden.inside;g.position.set(p.x,0,p.z);
    });
    bots.forEach(({g,body,ground,arms,joints,legs,zone,bar,fill,warn,shield,crown,
      crest,eyes,tip,arrow,tint,rails,glyph,flag,parts},i)=>{
      const p=s.foes[i];
      const out=p&&!p.hp&&!still&&s.fx.find(f=>f.type==='out'&&f.age<15&&p.x===f.x&&p.z===f.z);
      g.visible=cover?i<2:!!(p?.hp||out);if(!g.visible)return;
      const k=cover?1.35:p.boss?1.37:p.big?1.2:1,face=cover?-1:p.face;
      shield.visible=p.big&&!p.open;crown.visible=p.boss;
      g.position.set(cover?-1.12+i*7.1:p.x,0,cover?-2.4+i*.7:p.z);
      crest.visible=!p.boss;
      let fade=0;
      if(!cover&&!out&&!p.wind&&(!p.arm||p.open)){
        const near=q=>smooth((1.58-abs(q.x-p.x))/1.18)*smooth((3.45-abs(q.z-p.z))/1.76);
        if(p.z>=s.z)fade=near(s);
        for(const q of s.foes)if(q.hp&&q.wind&&q.z<p.z)fade=max(fade,near(q));
      }
      for(const {m,normal,soft} of parts){
        soft.opacity=1-.77*fade;
        m.material=fade>.015?soft:normal;
      }
      const fall=out?out.age/15:0,side=Math.sign(p.v)||-face;
      const wind=p.wind?smooth(1-p.wind/p.total):0;
      const strike=p.arm&&!p.open?smooth(p.arm/12):0,recoil=p.hurt?smooth(p.hurt/12):0;
      const opening=p.big&&p.wind&&p.wind<=lane.opening&&Math.hypot(s.x-p.x,s.z-p.z)<6;
      if(!cover&&!out&&!s.retry){
        // A tightening pool under the attacking robot, separate from the
        // fixed hit lane. Mint identifies the exposed guard after a dodge.
        if(p.wind){
          const r=still?3.5:5.1-1.85*wind;
          pool(p.x,.012,p.z,r,r,opening?0xfff0cc:0xf63d20);
        }else if(p.open)pool(p.x,.012,p.z,3.8,3.8,0x33d5c6);
      }
      const signal=opening?0xffffff:vermilion;
      body.rotation.y=face*(cover?.53:.91-.22*wind+.39*strike);
      for(let j=0;j<eyes.length;j++){
        const eye=eyes[j];
        eye.rotation.z=(j?1:-1)*(.25+.35*wind);
        eye.scale.y=.082-.039*recoil+.032*wind;
        if(p.wind)eye.material=pigment(opening?0xffffff:0xff8a35);
      }
      const squash=still?0:.12*recoil,size=k*(1-smooth((fall-.43)/.57));
      body.scale.set(size*(1+squash*.5),size*(1-squash),size*(1+squash*.5));
      body.position.x=side*(1.3*fall+.17*recoil)+face*(.31*strike-.16*wind);
      body.rotation.z=face*(.14*wind-.18*strike)-side*(.21*recoil+1.17*fall);
      body.position.y=.69*sin(PI*fall)+.042*abs(sin(t*8+i))*(1-wind)*(1-recoil);
      ground.position.x=body.position.x;
      ground.scale.set(.93*body.scale.x,.93*.68*body.scale.z,1);
      arms.forEach((arm,j)=>{
        const active=j===(face>0?1:0);
        const {glove,shaft,cuff}=joints[j];
        // Extend just the telescoping piston. The glove keeps its volume.
        const extension=active?.81*strike:0;
        arm.rotation.x=active&&p.wind?-1.26-1.44*wind:active&&p.arm&&!p.open?
          -.76-.81*strike:-.76+.18*sin(t*4+j+i)-.54*recoil-.55*(p.open>0);
        arm.rotation.z=active?face*(.22*wind-.16*strike):0;
        shaft.scale.y=.48+extension;shaft.position.y=-.23-extension*.5;
        glove.position.y=-.52-extension;
        glove.scale.setScalar(1+(active?.22*wind+.07*strike:0));
        if(active&&p.wind)cuff.material=pigment(signal);
        legs[j].rotation.x=p.walk?.62*sin(t*11+j*PI):0;
      });
      zone.visible=warn.visible=!cover&&!out&&!s.retry&&!!p.wind;
      if(zone.visible){
        // A threatened lane reads distinctly even over the previous shadow.
        zone.scale.x=glyph.scale.x=face;
        glyph.rotation.z=face*.31;
        tint.color.setHex(signal);
        tint.opacity=opening?.48:.31+.19*wind;
        for(const rail of rails)rail.material=pigment(opening?0xffffff:0xff8050);
        for(const m of tip.children)m.material=pigment(opening?0xffffff:ivory);
        arrow.position.x=still?.91:.58+1.01*wind;
        flag.material=pigment(opening?0xffffff:0xd33027);
        for(const m of glyph.children)m.material=pigment(opening?ink:ivory);
        warn.quaternion.copy(camera.quaternion);
        warn.position.y=(p.boss?3.7:3.28)*k;
        warn.scale.setScalar(opening?1.16:1);
      }
      bar.visible=!cover&&!out&&!p.wind&&fade<.24&&(p.hp<p.max||p.big);
      bar.position.y=(p.boss?2.99:2.7)*k;
      fill.scale.x=1.28*p.hp/p.max;fill.position.x=(fill.scale.x-1.28)*.5;
    });
    base.visible=!cover;
    // Damage is applied on release, so the first attack frame is full extension.
    const age=(s.power?22:14)-s.attack,swing=1-smooth((age-(s.power?7:4))/(s.power?15:10));
    pose(s,t,cover,swing,age);
    base.position.set(s.x,0,s.z);track.scale.setScalar(1+s.charge/40);
    charge.visible=s.charge===27||(s.attack>0&&s.power);
    charge.scale.setScalar(s.attack&&s.power?1-smooth(age/15):1);
    streaks.forEach((m,i)=>{
      m.visible=!still&&s.attack>0&&(s.power?i>0:i===0)&&age<(s.power?15:8);
      m.rotation.y=(s.face>0?0:PI)+(s.chain===2?-1:1)*(.6-age*.14)+(s.power?i*PI-s.face*age*.31:0);
      m.position.y=1.26+i*.13-age*.019;
      m.scale.setScalar((s.power?2.85:2.04)*(.72+.28*swing));
    });
    dust.forEach((m,i)=>{
      const u=(13-s.dash+i)/18;
      m.visible=!still&&s.dash>0;
      m.position.set(-s.dx*(.33+i*.29)+s.dz*.25*cos(i*4),.12+u*.36,-s.dz*(.33+i*.29)-s.dx*.25*cos(i*4));
      m.scale.setScalar(.19*(1-u));
    });
    arrow.visible=s.mode==='go'&&!cover;arrow.position.set(cx+7+.24*sin(t*6),2,0);
    const end=s.mode==='chime',alt=s.fin==='alt',phase=end?s.chime/65:0;
    bell.visible=!cover&&(s.mode==='bell'||s.mode==='choice'||end);
    goal.visible=!cover&&s.mode==='bell';
    bell.position.set(131+phase*(alt?-2:0),1.2+.15*sin(t*4)+sin(PI*phase)*1.6,-3-phase*1.6);
    bell.rotation.z=.16*sin(t*4)+phase*sin(t*16);
    gong.disc.rotation.x=end&&!alt?.1*sin(phase*PI*5)*(1-phase):0;
    echoes.forEach((m,i)=>{
      const u=phase-i*.17;
      m.visible=end&&u>0&&u<.7;m.position.set(131,.06,-3);
      m.scale.setScalar(max(.01,u*(alt?6:15)));
    });
    debris(s);
    pool(tao.position.x,.012,tao.position.z,6.6,6.6,0x8c6881);
    submit();
  };
}
