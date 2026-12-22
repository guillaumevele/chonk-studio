// People at the roadside. They turn to the kart, clap, jump and wave as it goes by.
// The view reads the race and never writes to it, so replays stay identical.
import {modeller} from './kit.js';
const {sin,PI,floor,abs,min,max,atan2}=Math;
const chance=(a,b=0)=>{const n=sin(a*27.613+b*61.27)*15731.743;return n-floor(n)};
const white=0xffffff,ink=0x1d2233,both=[-1,1],bend=(a,b,f)=>a+(b-a)*f;
// A person is a handful of layers, each drawn once for the whole circuit. White
// pieces take the tint of the layer and greys shade it. The origin of a piece is
// the joint it turns on: feet, neck, shoulder or elbow.
const parts={
 root:{
  shoes(k){for(const x of both){k.box(0x3b2a2f,[x*.135,.1,.05],[.21,.17,.36],undefined,{cut:.07});k.box(0xeadfce,[x*.135,.025,.055],[.225,.05,.385],undefined,{cut:.02});k.rod(0x3b2a2f,[x*.135,.2,-.01],[.115,.14],undefined,{seg:10})}},
  legs(k){for(const x of both)k.rod(white,[x*.13,.44,0],[.112,.46,.14],undefined,{seg:12})},
  jacket(k){
   k.lathe(white,[0,0,0],[[0,.57],[.29,.57],[.335,.62],[.342,.78],[.31,1.02],[.24,1.22],[.15,1.33],[0,1.36]],undefined,{seg:20});
   k.box(0xc4c2cc,[0,.86,.331],[.03,.46,.03],[-.09,0,0],{cut:.01});
   for(const x of both)k.box(0xb9b7c4,[x*.17,.76,.29],[.13,.035,.045],[0,x*.52,x*.16],{cut:.012});
  },
  long(k){
   k.lathe(white,[0,0,0],[[0,.34],[.36,.34],[.395,.39],[.37,.55],[.3,.86],[.285,1.02],[.23,1.22],[.15,1.33],[0,1.36]],undefined,{seg:20});
   for(const y of [.72,.9,1.08])k.ball(0x8d8794,[0,y,[.338,.3,.272][[.72,.9,1.08].indexOf(y)]],.05,undefined,{seg:8,rows:6});
   k.lathe(0xaaa6b4,[0,0,0],[[.31,.84],[.318,.88],[.306,.92]],undefined,{seg:20});
  },
  scarf(k){k.ring(white,[0,1.35,.01],[.17,.075],[PI/2-.12,0,0]);k.box(white,[.12,1.13,.275],[.14,.36,.06],[-.27,.2,-.1],{cut:.02});for(const x of [-.04,0,.04])k.box(white,[.14+x,.93,.335],[.025,.07,.025],undefined,{cut:0})},
  stripes(k){k.lathe(white,[0,0,0],[[.342,.7],[.35,.72],[.346,.8],[.336,.82]],undefined,{seg:20});k.lathe(white,[0,0,0],[[.32,.93],[.326,.95],[.313,1.03],[.302,1.05]],undefined,{seg:20});k.lathe(white,[0,0,0],[[.15,1.32],[.165,1.34],[.14,1.375]],undefined,{seg:16})},
 },
 head:{
  skin(k){
   k.ball(white,[0,.29,0],[.6,.57,.55],undefined,{seg:20,rows:15});k.ball(0xfff0ea,[0,.265,.283],[.09,.08,.075],undefined,{seg:10,rows:8});k.rod(0xeedfe0,[0,0,0],[.095,.12],undefined,{seg:10});
   for(const x of both){k.ball(0xfff0ea,[x*.3,.28,-.01],[.09,.14,.11],undefined,{seg:9,rows:7});k.ball(0xffb3a6,[x*.18,.225,.2],[.115,.075,.07],undefined,{seg:9,rows:7})}
  },
  eyes(k){for(const x of both){k.ball(ink,[x*.115,.315,.248],[.078,.115,.05],undefined,{seg:10,rows:8});k.ball(0xffffff,[x*.115+.014,.342,.272],.028,undefined,{seg:6,rows:5});k.box(0x4a2f2b,[x*.12,.412,.25],[.1,.02,.03],[-.2,x*.35,-x*.03],{cut:.008})}},
  smile(k){k.ring(0x7b2f36,[0,.205,.257],[.055,.012],[-.12,0,PI],{arc:PI})},
  cheer(k){k.ball(0x6d2230,[0,.172,.238],[.145,.12,.06],undefined,{seg:12,rows:8});k.ball(0xf08a86,[0,.143,.256],[.085,.045,.035],undefined,{seg:8,rows:6});k.box(0xfffaf0,[0,.212,.262],[.1,.022,.02],undefined,{cut:.006})},
  crop(k){k.ball(white,[0,.36,-.055],[.63,.52,.56],undefined,{seg:18,rows:13});k.ball(white,[.09,.53,.13],[.42,.17,.3],[0,.2,-.22]);k.ball(white,[-.16,.5,.14],[.24,.15,.24],[0,-.3,.35]);for(const x of both)k.ball(white,[x*.285,.32,.04],[.07,.17,.12])},
  bun(k){k.ball(white,[0,.36,-.055],[.63,.52,.56],undefined,{seg:18,rows:13});k.ball(white,[0,.69,-.1],[.29,.26,.28]);k.ring(0xffa6a6,[0,.595,-.09],[.1,.028],[PI/2-.1,0,0]);for(const x of both){k.ball(white,[x*.13,.51,.15],[.3,.16,.26],[0,x*.4,-x*.42]);k.ball(white,[x*.29,.24,.06],[.055,.22,.07],[0,0,x*.1])}},
  long(k){k.ball(white,[0,.36,-.055],[.64,.53,.57],undefined,{seg:18,rows:13});k.ball(white,[0,.08,-.17],[.58,.62,.3]);for(const x of both){k.ball(white,[x*.27,.13,-.04],[.15,.5,.22],[0,0,x*.06]);k.ball(white,[x*.14,.51,.14],[.33,.16,.28],[0,x*.4,-x*.35])}},
  curls(k){k.ball(white,[0,.37,-.07],[.62,.52,.54]);for(let i=0;i<15;i++){const a=i*2.4,y=1-i/15*1.05,r=Math.sqrt(max(0,1-y*y)),z=Math.cos(a)*r;if(z>.35&&y<.55)continue;k.ball(white,[sin(a)*r*.3,.36+y*.25,z*.26-.06],.23,undefined,{seg:9,rows:7})}for(const x of both)k.ball(white,[x*.13,.53,.14],.2)},
  tails(k){k.ball(white,[0,.36,-.055],[.63,.52,.56],undefined,{seg:18,rows:13});for(const x of both){k.ring(0xffd98a,[x*.335,.36,-.08],[.055,.024],[0,PI/2,0]);k.ball(white,[x*.42,.23,-.09],[.18,.36,.18],[0,0,x*.28]);k.ball(white,[x*.13,.51,.15],[.3,.15,.26],[0,x*.4,-x*.4])}},
  nape(k){k.ball(white,[0,.27,-.085],[.61,.42,.46],undefined,{seg:16,rows:11});for(const x of both)k.ball(white,[x*.285,.27,.05],[.06,.2,.1])},
  moustache(k){for(const x of both)k.ball(white,[x*.062,.225,.285],[.13,.06,.05],[0,x*.3,-x*.3],{seg:9,rows:6})},
  beanie(k){k.lathe(white,[0,.385,-.02],[[.29,.09],[.305,.16],[.24,.29],[.11,.355],[0,.365]],undefined,{seg:20});k.lathe(0xd8d5de,[0,.385,-.02],[[.3,-.01],[.33,.01],[.335,.09],[.3,.115]],undefined,{seg:20});k.stone(0xfff6e4,[0,.78,-.02],[.19,.18,.19],undefined,{seg:.6})},
  cap(k){k.lathe(white,[0,.4,-.02],[[.308,-.01],[.313,.06],[.27,.19],[.15,.265],[0,.285]],undefined,{seg:20});k.ball(0xd8d5de,[0,.425,.27],[.44,.05,.4],[.16,0,0],{seg:16,rows:7});k.ball(0xd8d5de,[0,.69,-.02],.05,undefined,{seg:8,rows:6})},
  straw(k){k.lathe(0xf2d492,[0,.41,-.02],[[.27,.02],[.5,.01],[.52,.03],[.5,.05],[.275,.06],[.265,.19],[.2,.25],[0,.26]],undefined,{seg:24});k.lathe(white,[0,.41,-.02],[[.278,.055],[.285,.07],[.28,.115],[.27,.12]],undefined,{seg:24})},
  phones(k){k.ring(white,[0,.3,-.02],[.335,.032],undefined,{arc:PI});for(const x of both){k.rod(0x2b2f45,[x*.325,.29,-.02],[.125,.09],[0,0,PI/2],{seg:14});k.rod(white,[x*.375,.29,-.02],[.085,.03],[0,0,PI/2],{seg:12})}},
  glasses(k){for(const x of both){k.ring(0x2a2f42,[x*.12,.312,.285],[.082,.016],[0,x*.16,0]);k.rod(0x2a2f42,[x*.245,.325,.17],[.012,.24],[PI/2,x*.32,0],{seg:6})}k.rod(0x2a2f42,[0,.325,.3],[.012,.07],[0,0,PI/2],{seg:6})},
  shades(k){for(const x of both){k.ball(ink,[x*.12,.312,.27],[.2,.145,.07],[0,x*.2,0],{seg:12,rows:8});k.ball(0x8fd5e8,[x*.12+.03,.342,.3],[.05,.03,.02],[0,0,.5],{seg:6,rows:4});k.rod(ink,[x*.25,.325,.16],[.014,.24],[PI/2,x*.32,0],{seg:6})}k.rod(ink,[0,.33,.295],[.016,.08],[0,0,PI/2],{seg:6})},
 },
 upper:{sleeve(k){k.ball(white,[0,-.01,0],[.2,.2,.21],undefined,{seg:12,rows:9});k.rod(white,[0,-.13,0],[.082,.24,.096],undefined,{seg:12});k.ball(white,[0,-.255,0],.165,undefined,{seg:10,rows:8})}},
 fore:{
  cuff(k){k.rod(white,[0,-.1,0],[.07,.21,.08],undefined,{seg:12});k.rod(0xd8d5de,[0,-.195,0],[.082,.05],undefined,{seg:12})},
  hand(k){k.ball(white,[0,-.275,0],[.14,.17,.12],undefined,{seg:12,rows:9});k.ball(white,[.065,-.25,.03],[.06,.1,.06],[0,0,.5],{seg:8,rows:6})},
  flag(k){k.rod(0xf3e2bb,[0,-.74,0],[.021,1.08],undefined,{seg:8});k.ball(0xffd05a,[0,-1.29,0],.07,undefined,{seg:8,rows:6});
   // One cloth in the wind: two opposite curves, two tones.
   for(const [x,z,from] of [[.165,-.122,-.9],[.478,.122,PI-.9]])for(const s of both)k.lathe((s>0)===(x<.3)?white:0xe3dce8,[x,-1.12+s*.1,z],[[.2,-.1],[.2,.1]],undefined,{seg:6,from,arc:1.8})},
 },
};
// The same tailoring with fewer stitches, for anyone past the next bend.
const plain=draw=>k=>draw({...k,
 ball:(c,at,size,rot)=>{const big=max(...[].concat(size));return big<.1?k:k.ball(c,at,size,rot,big>.4?{seg:10,rows:7}:{seg:6,rows:5})},
 rod:(c,at,size,rot)=>k.rod(c,at,size,rot,{seg:6}),ring:(c,at,size,rot,o)=>size[1]>.03?k.ring(c,at,size,rot,o):k,
 lathe:(c,at,rows,rot,o)=>k.lathe(c,at,rows,rot,o?.arc?{...o,seg:3}:{seg:9}),box:(c,at,size,rot)=>max(...size)<.12?k:k.box(c,at,size,rot,{cut:0}),stone:(c,at,size)=>k.ball(c,at,size,undefined,{seg:6,rows:5})});
const outline=/^(legs|jacket|long|skin)$/,whole=/^(shoes|legs|jacket|long|skin|sleeve|cuff|flag|crop|bun|curls|tails|beanie|cap|straw)$/;
const wear={
 1:[0xe5533d,0x138b86,0xf5b335,0xf7efe0,0x3b7fc4,0xef7f9d],
 2:[0xd9402f,0x2d7f86,0xf0b23e,0x5b5f96,0x3a6ea5,0xf1e7d8],
 3:[0xff5c9a,0x33d6cc,0xffc93f,0x8d6bff,0xf4f0ff,0xff8a4c],
};
const tones=[0xffd9b8,0xf0bf96,0xd79b6c,0xa86a45,0x74452d],hairs=[0x2b1d1b,0x5c3524,0x9a5a2b,0xd9a441,0x3a3142,0xb8482a],greys=[0xd9d4cf,0xb7b4ba];
const trousers={1:[0x3b5b8c,0xe9d9b8,0x2f3b57,0xc9694a],2:[0x2f3b57,0x5a4034,0x44506e,0x3f5a4c],3:[0x2b2a4a,0x3d3368,0x27405e,0x54407a]};
const pick=(list,f)=>list[floor(f*list.length)];
// One draw of the dice per trait. The weather decides what is in the wardrobe.
function person(seed,course){
 const r=n=>chance(seed,n),child=r(2)<.24,old=!child&&r(20)<.16,colors=wear[course],coat=pick(colors,r(6)),rest=colors.filter(c=>c!==coat),trim=pick(rest,r(21)),snow=course===2,sun=course===1;
 const skin=pick(tones,r(7)),hair=old?pick(greys,r(9)):pick(hairs,r(9)),long=!child&&r(22)<.34,bare=r(8)>(snow?.76:.4),hat=pick(snow?['beanie']:sun?['straw','cap']:['phones','cap'],r(23)),flag=r(11)<.2;
 const cut=pick(child?['crop','tails','curls']:long?['bun','long','curls','long']:['crop','curls','crop'],r(24)),short=sun&&r(25)<.75;
 const layers=[['root','shoes',white],['root','legs',pick(trousers[course],r(26))],['root',long?'long':'jacket',coat],['head','skin',skin],['head','eyes',white],['head',r(27)<.55?'cheer':'smile',white],
  ['upper','sleeve',coat],['fore','cuff',short?skin:coat],['fore','hand',snow?trim:skin]];
 if(snow?r(28)<.8:r(28)<.12)layers.push(['root','scarf',trim]);else if(!long&&r(28)<.6)layers.push(['root','stripes',trim]);
 if(bare)layers.push(['head',cut,hair]);else{layers.push(['head',hat,trim]);layers.push(['head',hat==='phones'?cut==='bun'||cut==='tails'?'crop':cut:'nape',hair])}
 if(!child&&!long&&r(29)<.24)layers.push(['head','moustache',hair]);
 if(r(30)<(sun?.3:.2))layers.push(['head',sun?'shades':'glasses',white]);
 if(flag)layers.push(['fore','flag',trim]);
 return {size:child?.66+r(3)*.1:.93+r(3)*.17,girth:.9+r(31)*.22,skull:child?1.2:1,phase:r(4)*6.3,pace:6.4+r(5)*2.4,mood:.55+r(12)*.45,flag,act:flag?'wave':pick(['wave','clap','both','clap'],r(32)),layers};
}
export function raceCrowd(T,scene,{road,course,lap,busy}){
 const spots=[],people=[],model=modeller(T);
 // Both sides of the start line, then small groups in the gaps left by the scenery.
 for(const side of both)for(let d=7;d<lap-6;d+=10)
  if(!busy(d,side,9.4)&&(d<38||chance(d,side)<.62))spots.push([d,side,d<38?6:3+floor(chance(d,side+4)*3)]);
 for(const [d,side,n] of spots)for(let j=0;j<n;j++){
  const seed=d*7+side*3+j*11,row=j%2,along=d+(j-(n-1)/2)*.86+chance(seed)*.26,x=side*(10+row*.98+chance(seed,1)*.3),p=road(along,x);
  people.push({...person(seed,course),d:along,x:p.x,y:p.y-.02,z:p.z,yaw:p.yaw-side*.95});
 }
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),tint=new T.Color(),layers={},total={};
 for(const p of people)for(const [on,name] of p.layers){const key=on+'.'+name;total[key]=(total[key]||0)+(on==='upper'||on==='fore'&&name!=='flag'?2:1)}
 for(const [key,n] of Object.entries(total)){
  const [on,name]=key.split('.');
  for(const [far,draw] of [parts[on][name],plain(parts[on][name])].entries()){
   const shape=model(draw).solid;if(!shape)continue;
   const mesh=new T.InstancedMesh(shape,material,n);mesh.setColorAt(0,tint.setHex(white));
   mesh.receiveShadow=true;mesh.castShadow=(far?outline:whole).test(name);mesh.frustumCulled=false;scene.add(mesh);layers[key+far]=mesh;
  }
 }
 for(const p of people)p.wears=p.layers.map(([on,name,color])=>({on,color,meshes:[0,1].map(far=>layers[on+'.'+name+far]),one:name==='flag'}));
 const body=new T.Object3D(),part=new T.Object3D(),root=new T.Matrix4(),head=new T.Matrix4(),upper=[new T.Matrix4(),new T.Matrix4()],fore=[new T.Matrix4(),new T.Matrix4()];
 part.rotation.order='YXZ';
 const hang=(out,from,x,y,z,rx,ry,rz,scale=1)=>{part.position.set(x,y,z);part.rotation.set(rx,ry,rz);part.scale.setScalar(scale);part.updateMatrix();return out.multiplyMatrices(from,part.matrix)};
 // `near` goes from 0, chatting, to 1, the kart is right here.
 function pose(p,near,yaw,glance,clock){
  const beat=clock*p.pace+p.phase,leap=near*p.mood*max(0,sin(beat)),dip=near*max(0,-sin(beat));
  body.position.set(p.x,p.y+leap*.34,p.z);body.rotation.set(0,yaw,sin(beat*.5)*.05*(.3+near));
  body.scale.set(p.size*p.girth,p.size*(1+leap*.06-dip*.05),p.size*p.girth);body.updateMatrix();root.copy(body.matrix);
  hang(head,root,0,1.4,0,-.06-near*.1*p.mood+sin(clock*.9+p.phase)*.03,glance,sin(beat*.5+1)*.07,p.skull);head.scale(part.scale.set(1/p.girth,1,1/p.girth));
  for(const [j,side] of both.entries()){
   const holds=p.flag&&side>0,lift=holds?bend(.75,1,near):p.act==='clap'?0:p.act==='both'||side>0?near:0,wag=sin(beat*(holds?.8:1.2)+j*1.4);
   const clap=p.act==='clap'?near:0,close=.12*sin(beat*2);
   // At rest the hands hang a little forward. Raised arms bend at the elbow.
   const rx=bend(bend(.1,-.12,lift),-1.02,clap),rz=side*bend(bend(.2+.03*wag,2.05+.14*wag,lift),.12,clap);
   hang(upper[j],root,side*.27,1.2,0,rx,0,rz);
   hang(fore[j],upper[j],0,-.25,0,bend(bend(-.42,-.1,lift),-.35,clap),0,side*bend(bend(0,.55+.36*wag,lift),-1.02-close,clap));
  }
 }
 let last=-1,crew='';
 const here=[];
 function show(s,car,clock,ahead,behind){
  const slot=new Map(),far=[];here.length=0;
  for(const [i,p] of people.entries()){const gap=((p.d-s.d%lap)*(s.rear?-1:1)+lap*1.5)%lap-lap/2;if(gap<ahead&&gap>-behind){here.push(i);far[i]=+(gap>22||gap<-9)}}
  // Only the people around the kart are drawn: they close ranks in every layer.
  const moved=crew!==(crew=here.map(i=>i*2+far[i]).join());
  for(const i of here){
   const p=people[i],gap=abs((p.d-s.d%lap+lap*1.5)%lap-lap/2),near=max(0,min(1,1.25-gap/34)),look=atan2(car.position.x-p.x,car.position.z-p.z);
   const swing=atan2(sin(look-p.yaw),Math.cos(look-p.yaw)),turn=max(-.8,min(.8,swing))*near;
   pose(p,near,p.yaw+turn,max(-.7,min(.7,swing-turn))*min(1,near*1.4)+sin(clock*.4+p.phase)*.3*(1-near),clock);
   for(const {on,color,meshes,one} of p.wears){
    const mesh=meshes[far[i]];if(!mesh)continue;
    let k=slot.get(mesh)||0;
    for(const m of on==='root'?[root]:on==='head'?[head]:one?[fore[1]]:on==='upper'?upper:fore){mesh.setMatrixAt(k,m);if(moved)mesh.setColorAt(k,tint.setHex(color));k++}
    slot.set(mesh,k);
   }
  }
  for(const mesh of Object.values(layers)){mesh.count=slot.get(mesh)||0;mesh.instanceMatrix.needsUpdate=true;if(moved)mesh.instanceColor.needsUpdate=true}
 }
 return {busy:(d,side)=>spots.some(q=>q[1]===side&&abs(q[0]-d)<4),
  update(s,car,clock){if(clock===last)return;last=clock;show(s,car,clock,110,24)}};
}
