export function view({scene,hero,camera,THREE:T,c}){
  const {PI,sin,cos,min,max,abs}=Math,tau=2*PI;
  let seed=c.seed>>>0;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const gold=0xffbd4d,ink=0x251930,red=0xe03c41,mint=0x52ffdf;
  function group(parent=scene){
    const g=new T.Group();parent.add(g);return g;
  }
  const mats=new Map(),cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,16,12),
    drum=new T.CylinderGeometry(1,1,1,20);
  function put(g,geo,col,x,y,z,w,h,d,lit=true){
    const key=col+'-'+lit;
    if(!mats.has(key))mats.set(key,lit?new T.MeshStandardMaterial({color:col}):new T.MeshBasicMaterial({color:col}));
    const m=new T.Mesh(geo,mats.get(key));g.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);return m;
  }
  const box=(g,...args)=>put(g,cube,...args),orb=(g,...args)=>put(g,ball,...args);
  function ring(g,r,w,col){
    const m=put(g,new T.RingGeometry(r-w,r,56),col,0,.035,0,1,1,1,false);
    m.rotation.x=-PI/2;return m;
  }
  function shadow(g,r){
    const m=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:0x100b23,opacity:.57,transparent:true,depthWrite:false}));
    m.rotation.x=-PI/2;m.position.y=.018;m.scale.set(r,r*.68,1);g.add(m);return m;
  }
  function panel(w,h,x,y,z,floor,draw){
    const canvas=document.createElement('canvas');canvas.width=w*64;canvas.height=h*64;
    draw(canvas.getContext('2d'),canvas.width,canvas.height);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
    if(floor)m.rotation.x=-PI/2;
    m.position.set(x,y,z);scene.add(m);
    for(let i=1;i<=2;i++){
      const tile=m.clone();tile.position.x+=i*w;
      tile.material=m.material.clone();
      tile.material.color.setHex(i===1?0xabdeff:0xffcab9);
      scene.add(tile);
    }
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
      for(let j=0;j<6;j++){
        const a=x+12+j*49;
        rect('#bc5441',a,710,44,154);rect('#ffbb66',a+3,723,38,120);
        rect('#fa8043',a+3,792,38,51);rect('#6f3242',a+20,712,4,146);
        for(let k=0;k<4;k++)rect('#783344',a,727+k*33,44,4);
        rect(cloth,a,641,47,83);dot(cloth,a+23,724,23);dot('#ffd693',a+23,706,11);dot(cloth,a+23,706,6);
      }
      rect('#17132c',x-5,619,330,31);rect('#ff9061',x-5,635,330,4);
      rect('#572c40',x+9,863,300,155);
      for(let j=0;j<10;j++)rect('#392037',x+15+j*30,878,24,120);
      rect('#db7150',x+3,862,312,8);
      for(let j=0;j<24;j++)dot(['#ed7136','#ffb538','#85ab65'][i%3],x+27+j*11,852-rand()*12,8);
      rect('#18162b',x+92,562,136,68);rect('#ed985e',x+95,565,130,62);rect('#422038',x+98,568,124,56);
      p.font='bold 30px serif';p.textAlign='center';p.fillStyle='#ffdc96';
      p.fillText(['THÉ','SOIE','RIZ','MIEL'][i%4],x+160,607);
    }
  });
  panel(64,16,16,0,2,true,(p,w,h)=>{
    p.fillStyle='#221d38';p.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=47)for(let x=y%2?-60:0;x<w;x+=120){
      p.fillStyle=['#49405f','#423957','#463d5d','#3f3958'][Math.floor(rand()*4)];
      p.fillRect(x,y,118,45);
      p.fillStyle='#76617a';p.fillRect(x,y,118,1);
    }
    for(let x=32;x<w;x+=192){
      const light=p.createRadialGradient(x,160,1,x,160,190);
      light.addColorStop(0,'#ff815e60');light.addColorStop(1,'#ff815e00');p.fillStyle=light;p.fillRect(x-190,0,380,360);
      for(let j=0;j<36;j++){
        p.fillStyle=j%3?'#ff9b642b':'#ffba743d';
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
      p.fillStyle=j%3?'#d78576':'#fabe78';p.beginPath();p.ellipse(rand()*w,rand()*730,5,2,rand()*PI,0,tau);p.fill();
    }
  });
  const lamps=[];
  for(let i=0;i<54;i++){
    const x=-14+i*3,y=4.4+.55*cos(i*PI/3);
    const h=4.4+.55*cos((i+1)*PI/3);
    box(scene,ink,x+1.5,(y+h)/2,-4.95,3.1,.045,.045).rotation.z=Math.atan2(h-y,3);
    const g=group();lamps.push(g);g.position.set(x,y,-4.95);
    orb(g,i%3?0xff6542:gold,0,-.72,0,.39,.56,.39,false);
    for(const a of [-1,1])put(g,drum,ink,0,-.72+a*.52,0,.21,.11,.21);
    for(let j=-1;j<=1;j++)put(g,drum,0xffdb82,0,-.72+j*.19,0,j?.374:.396,.035,j?.374:.396,false);
    box(g,gold,0,-1.47,0,.078,.42,.078);box(g,ink,0,-.1,0,.04,.22,.04);
  }
  const gong=group();gong.position.set(131,0,-5);
  for(const a of [-1,1])box(gong,red,a*1.73,1.8,0,.28,3.6,.33);
  box(gong,ink,0,3.67,0,4.6,.34,.56);
  for(const [r,z,col] of [[1.46,0,gold],[1.3,.14,0x964324],[1.12,.23,0xe39332],[.52,.38,gold]])
    put(gong,drum,col,0,1.9,z,r,.2,r).rotation.x=PI/2;
  const bell=group(),goal=ring(scene,1.52,.11,mint);
  goal.position.set(131,.05,-3);
  orb(bell,red,0,.68,0,.18,.22,.18);
  put(bell,new T.CylinderGeometry(.28,.55,.77,24),gold,0,.18,0,1,1,1);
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
  // Veilleurs de laiton, jambes à ressort et gants articulés.
  const bots=Array.from({length:5},(_,i)=>{
    const g=group(),body=group(g),arms=[],legs=[],coat=[red,0x904aca,0xe85430,0x8946c2,0xbd2848][i];
    shadow(g,.93);
    orb(body,coat,0,.83,0,.58,.57,.45);
    put(body,drum,ink,0,.58,0,.51,.15,.51);
    box(body,gold,0,.62,.48,.26,.18,.09);
    orb(body,ink,0,1.48,0,.63,.54,.54);
    put(body,drum,gold,0,1.76,0,.68,.09,.68);
    put(body,new T.CylinderGeometry(.24,.69,.32,16),coat,0,1.95,0,1,1,1);
    orb(body,gold,0,2.14,0,.12,.13,.12);
    for(const a of [-1,1]){
      const arm=group(body),leg=group(body);arms.push(arm);legs.push(leg);
      leg.position.set(a*.28,.51,0);arm.position.set(a*.55,1.08,0);
      put(leg,drum,gold,0,-.17,0,.12,.37,.12);orb(leg,ink,0,-.37,.07,.224,.16,.29);
      orb(arm,gold,0,0,0,.19,.19,.19);put(arm,drum,ink,0,-.23,0,.135,.48,.135);
      orb(arm,coat,0,-.52,.04,.32,.32,.35);put(arm,drum,gold,0,-.32,0,.27,.12,.27);
      orb(body,gold,a*.6,1.5,0,.12,.17,.15);
      orb(body,0xffcb61,a*.216,1.5,.51,.12,.075,.05,false).rotation.z=a*.34;
    }
    const bar=group(g);bar.position.y=2.53;
    box(bar,ink,0,0,0,1.4,.17,.08,false);
    const fill=box(bar,0xff9358,0,0,.06,1.28,.083,.05,false);
    const zone=group(g);
    for(let j=0;j<9;j++)box(zone,0xff8944,-.23+j*.319,.036,0,.135,.02,2.32,false);
    for(const a of [-1,1])box(zone,0xffe2a6,1.05,.036,a*1.16,2.9,.024,.05,false);
    const warn=group(g);box(warn,gold,0,.33,0,.14,.45,.08,false);orb(warn,gold,0,0,0,.09,.09,.09,false);
    const shield=group(body);
    for(const [r,z,col] of [[.68,.64,gold],[.58,.72,ink],[.39,.8,red],[.23,.86,gold]])
      put(shield,drum,col,0,.93,z,r,.1,r).rotation.x=PI/2;
    const crown=group(body);
    for(let j=-1;j<2;j++)put(crown,new T.ConeGeometry(.16,j?.45:.76,5),gold,j*.25,2.25,0,1,1,1);
    return {g,body,arms,legs,zone,bar,fill,warn,shield,crown};
  });
  // Tao, fennec du marché. Les pieds et les gants ont chacun leur cible locale.
  hero.visible=false;
  const tao=group(),waist=group(tao),head=group(waist),tail=group(waist);
  const fur=0xf0752f,cream=0xffe6bc,plum=0x451c36,jade=0x064c56,silk=c.color;
  const joint=(g,x,y,z)=>{const a=group(g);a.position.set(x,y,z);return a};
  const cone=(g,col,x,y,z,w,h,d)=>put(g,new T.ConeGeometry(1,1,18),col,x,y,z,w,h,d);
  const band=(g,col,y,r,h)=>put(g,drum,col,0,y,0,r,h,r*.83);
  const shade=shadow(tao,.93);
  waist.position.y=.66;
  orb(waist,jade,0,.33,0,.42,.49,.33);
  put(waist,new T.CylinderGeometry(.32,.54,.48,18),silk,0,.14,0,1,1,.76);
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
  function pose(s,t,cover,swing){
    const run=!cover&&s.walk?1:0,dash=!cover&&s.dash?1:0,hit=!cover&&s.hurt>38?1:0;
    const focus=cover?0:s.charge/27,turn=cover?-1:s.face;
    const blow=cover?0:swing,spin=!cover&&s.power&&s.attack?s.attack*tau/22:0;
    const breath=sin(t*3.4),stride=sin(t*12),jump=dash*.28*sin(s.dash*PI/13);
    const glad=!cover&&(s.mode==='choice'||s.mode==='chime');
    tao.scale.setScalar(cover?2.45:.98);
    tao.position.set(cover?2.34:s.x,0,cover?3.13:s.z);
    tao.rotation.y=turn*((cover?.39:1.04)+spin);
    shade.scale.set(.93-jump*.5,.59-jump*.3,1);
    waist.position.set(0,.69+.024*breath+.061*run*abs(stride)+jump-.116*focus-.1*dash,blow*.12);
    waist.rotation.set(.16*run+.46*dash+.16*blow-.22*hit,!cover&&s.chain===2?-.23*blow:.23*blow,0);
    if(!cover&&s.retry)waist.rotation.x=1.04;
    head.rotation.set(-.1-.16*run-.18*dash+.08*focus,turn*(cover?-.12:-.24)+.082*sin(t*1.73),.035*breath+.113*hit);
    drop.rotation.z=.24*sin(t*4.8)+.53*blow+.39*dash;
    smile.scale.y=glad?.045:.018;
    tail.rotation.set(.28+.17*sin(t*4)+.19*run,.47*sin(t*2.7)+.4*turn,0);
    const blink=min(1,.058+abs((t+.54)%3.21-1.6)*13);
    for(const {a,ear,eye,pupil,brow,shoe,thigh,sleeve,cuff,glove} of sides){
      eye.scale.y=hit?.14:blink;pupil.position.x=-a*.012+.023*turn+.009*sin(2*t);
      brow.rotation.z=a*(glad?-.16:.244+.18*focus);
      ear.rotation.z=-a*(.38+.044*sin(t*3+a)+.13*hit);
      ear.rotation.x=-.14-.35*dash-.21*run+.055*sin(t*5+a);
      shoe.position.set(a*(.272+.1*focus),.142+.17*run*max(0,a*cos(t*12))+jump,
        a*(.218*(1-run)+.434*run*stride+.11*dash));
      shoe.rotation.y=a*.2;
      hip.set(a*.201,waist.position.y+.017,0);ankle.copy(shoe.position);ankle.y+=.154;
      limb(thigh,hip,ankle);
      const punch=blow*(spin||a===(s.chain===2?-1:1)?1:0);
      const guard=.49+.038*breath+a*.051;
      glove.position.set(a*(.475-.237*punch+.265*(spin?blow:0)),
        guard+.14*focus+.16*punch-.16*dash+.075*run*a*stride+(glad?.47:0),
        .56+a*.102+1.05*punch-.21*focus-.11*run*a*stride);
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
  const slash=put(base,new T.RingGeometry(1.95,2.15,32,1,-1.06,2.12),0xffe19a,0,1,0,1,1,1,false);
  slash.rotation.x=-PI/2;
  const arrow=group();
  for(const a of [-1,1])box(arrow,gold,0,a*.26,0,.88,.2,.16,false).rotation.z=-a*.72;
  const pieces=Array.from({length:8},()=>Array.from({length:9},(_,j)=>
    box(scene,j%3?0xe18b42:gold,0,0,0,1,1,1)));
  function debris(s){
    pieces.forEach((pool,i)=>{
      const f=s.fx[i];
      pool.forEach((m,j)=>{
        m.visible=!!f;if(!f)return;
        const wood=f.type==='wood',a=j*2.4+i,t=f.age/(wood?47:23);
        const r=(.5+t*1.7)*(j%2?.83:1);
        const y=wood?max(.08,(1-t)*(.87+6*t)-2*t*t)+.34*max(0,sin((t-.75)*13))*(t>.75?1:0):
          .95+sin(a)*t+2.6*t*(1-t);
        m.position.set(f.x+r*cos(a),y,f.z+r*sin(a));
        const size=min(1,(1-t)*5);
        m.scale.set((wood?.86:.33)*size,(wood?.16:.085)*size,(wood?.23:.09)*size);
        m.rotation.set(t*PI*3,a+t*4,wood?PI*2*min(1,t/.75):a);
        m.material=mats.get(wood?(j%3?0xe18b42:gold)+'-true':(f.type==='ouch'?0xff8944:gold)+'-false');
      });
    });
  }
  return function paint(s,clock,dt,mode){
    const cover=mode==='cover',t=cover?clock:s.time;
    const cx=cover?-3:max(s.left+2,min(s.mode==='go'?s.right+6:s.right-2,s.x+1.6));
    camera.zoom=cover?1.07:1.24;camera.updateProjectionMatrix();
    camera.position.set(cx,cover?7:11.5,20);camera.lookAt(cx,1.37,0);
    lamps.forEach((g,i)=>{g.rotation.z=.079*sin(t*1.7+i*.43);g.visible=abs(g.position.x-cx)<13});
    crates.forEach((g,i)=>{
      const p=s.boxes[i];g.visible=!!p.hp&&!cover;g.position.set(p.x,0,p.z);
    });
    bots.forEach(({g,body,arms,legs,zone,bar,fill,warn,shield,crown},i)=>{
      const p=s.foes[i];g.visible=cover?i<2:!!p?.hp;if(!g.visible)return;
      const k=cover?1.35:p.boss?1.37:p.big?1.2:1,face=cover?-1:p.face;
      shield.visible=p.big&&!p.open;crown.visible=p.boss;
      g.position.set(cover?-1.12+i*7.1:p.x,0,cover?-2.4+i*.7:p.z);
      body.scale.setScalar(k);body.rotation.y=face*(cover?.53:.91);
      body.rotation.z=p.hurt?.22*face:p.wind?-.14*face:0;
      body.position.y=p.hurt?.3*sin(PI*p.hurt/24):.042*abs(sin(t*8+i));
      arms.forEach((arm,j)=>{
        arm.rotation.x=p.wind&&j?-2.64:p.arm&&j?-1.55:-.76+.18*sin(t*4+j+i);
        arm.scale.y=p.arm&&j?2.54:1;
        legs[j].rotation.x=p.walk?.62*sin(t*11+j*PI):0;
      });
      zone.visible=warn.visible=!cover&&!!p.wind;zone.scale.x=face;
      if(zone.visible){
        const now=p.big&&p.wind<=20;
        for(const m of zone.children.slice(0,9)){
          m.material=mats.get((now?0xffe2a6:0xff8944)+'-false');
          m.scale.x=now?.23:.135;
        }
      }
      warn.position.y=(p.boss?3.19:2.8)*k+.19*sin(t*12);warn.scale.setScalar(p.big&&p.wind<=20?2:1.4);
      bar.visible=!cover;bar.position.y=(p.boss?2.91:2.49)*k;
      fill.scale.x=1.28*p.hp/p.max;fill.position.x=(fill.scale.x-1.28)*.5;
    });
    base.visible=!cover;
    const swing=sin(PI*s.attack/(s.power?22:14));
    pose(s,t,cover,swing);
    base.position.set(s.x,0,s.z);track.scale.setScalar(1+s.charge/40);
    charge.visible=s.charge===27||(s.attack>0&&s.power);
    charge.scale.setScalar(s.attack&&s.power?1-s.attack/22:1);
    slash.visible=s.attack>1&&!s.power;slash.rotation.z=s.face>0?0:PI;
    slash.scale.setScalar(.6+.58*swing);
    arrow.visible=s.mode==='go'&&!cover;arrow.position.set(cx+7+.24*sin(t*6),2,0);
    const end=s.mode==='chime',alt=s.fin==='alt',phase=end?s.chime/65:0;
    bell.visible=!cover&&(s.mode==='bell'||s.mode==='choice'||end);
    goal.visible=!cover&&s.mode==='bell';
    bell.position.set(131+phase*(alt?-2:0),1.2+.15*sin(t*4)+sin(PI*phase)*1.6,-3-phase*1.6);
    bell.rotation.z=.16*sin(t*4)+phase*sin(t*16);
    gong.rotation.x=end&&!alt?.1*sin(phase*PI*5)*(1-phase):0;
    echoes.forEach((m,i)=>{
      const u=phase-i*.17;
      m.visible=end&&u>0&&u<.7;m.position.set(131,.06,-3);
      m.scale.setScalar(max(.01,u*(alt?6:15)));
    });
    debris(s);
  };
}
