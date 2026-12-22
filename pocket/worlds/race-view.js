import {detail} from './race-detail.js';
import {softBox,softRod,softStone} from './soft.js';
import {snowSurface,powder} from './traces.js';
import {track,lap} from './circuits.js';
import {landscape,village,facade,timber} from './race-landscape.js';
import {heaven,clouds,starlight} from './race-sky.js';
import {rivalColors} from './race-hud.js';
import {raceCrates} from './race-crates.js';
import {kartEffects} from './race-effects.js';
import {roadMarks} from './race-marks.js';
import {raceLight,grounded,solid} from './race-light.js';
import {raceProps,landmarks} from './race-props.js';
import {raceCrowd} from './race-crowd.js';
import {raceHomes} from './race-homes.js';
import {foliage,alpine} from './race-foliage.js';
import {signs} from './race-signs.js';
import {raceHall,dip} from './race-hall.js';
import {raceMood,raceRollers} from './race-finale.js';
import {covered,route,mouth} from './race-secret.js';
import {cats} from './race-props.js';
import {motor} from './motors.js';
import {pitStage} from './pit-view.js';
import {pitting} from './pit.js';

// Paint one repeating section of asphalt, in road coordinates. The tyre lines,
// ice fringe and reflected rails stay attached to the bends in both cameras.
function tarmac(T,ice,night){
 const width=256,height=512,rgba=new Uint8Array(width*height*4);
 const base=night?[56,51,98]:ice?[118,140,166]:[172,166,170];
 let seed=903;
 for(let row=0;row<height;row++){
   const phase=row*2*Math.PI/height;
   const bend=.66*Math.sin(phase)+.27*Math.cos(2*phase);
   const wear=.6+.4*Math.cos(phase*3);
   const light=.56+.27*Math.cos(phase*4)+.17*Math.sin(phase*7);
   for(let i=0;i<width;i++){
     const x=(i+.5)/16-8,edge=Math.abs(x)/8;
     seed=Math.imul(seed,1664525)+1013904223>>>0;
     const grit=seed/4294967296-.5;
     const wheel=Math.max(0,1-Math.abs(Math.abs(x-bend)-.86)*3.2);
     const rubber=wear*(wheel*wheel*24+Math.max(0,1-Math.abs(x-bend)/2.3)*9);
     const verge=edge**3;
     const snow=ice?Math.max(0,edge-.48+grit*.08+.038*bend)**2*310:0;
     const sheen=night?verge*(.54+light+grit*.33):0;
     const grain=grit*(ice?16:10)-rubber+light*4-verge*15;
     const j=(row*width+i)*4;
     rgba[j]=base[0]+grain+snow+sheen*(x<0?104:8);
     rgba[j+1]=base[1]+grain+snow+sheen*(x<0?19:83);
     rgba[j+2]=base[2]+grain+snow+sheen*(x<0?71:99);
     rgba[j+3]=255;
   }
 }
 const tex=new T.DataTexture(rgba,width,height);
 tex.colorSpace=T.SRGBColorSpace;tex.wrapT=T.RepeatWrapping;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
 tex.needsUpdate=true;
 return tex;
}

export function view({scene,hero,THREE:T,c}){
 const {sin,cos,PI,abs}=Math;
 const eye=new T.PerspectiveCamera(55,1.6,.1,420);
 const course=c.rules?.circuit??1,ice=course===2,night=course===3;
 const sky=new T.Color(night?0x141331:ice?0x659cd3:0x36a9eb);
 const mist=night?0x6a468d:ice?0xffe6d1:0xffeed3;
 scene.background=sky;scene.fog=new T.FogExp2(mist,night?.0066:.0056);
 const dome=heaven(T,scene,{sky,mist,night});
 if(night)for(const l of scene.children)if(l.isLight){
   l.intensity*=.68;l.color.setHex(l.isHemisphereLight?0xbccaff:0xffc7ea);
 }
 const tmp=new T.Object3D(),v=new T.Vector3(),color=new T.Color();
 const geometry={box:softBox(T),slab:new T.BoxGeometry(1,1,1),tower:softBox(T),timber:softBox(T),cone:new T.ConeGeometry(.5,1,18),ball:softStone(T,new T.DodecahedronGeometry(.5)),disc:softRod(T,.5,.5,1,20),...landmarks(T),...foliage(T),...signs(T)};
 const plainer={ball:softStone(T,new T.DodecahedronGeometry(.5),7,9),disc:softRod(T,.5,.5,1,10),...foliage(T,true)},levels=detail();
 // Walls and summits carry their own drawing; everything else shares one paint.
 const drawn={tower:facade,timber,alp:alpine},paints={};
 for(const g of [...Object.values(geometry),...Object.values(plainer)])if(!g.attributes.color)grounded(T,g);
 let n=c.seed;const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
 const lambert=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),flat=new T.MeshBasicMaterial({side:T.DoubleSide});
 const bins={};
 let hush=false;
 function place(kind,tint,x,y,z,w,h,d,yaw=0,rx=0,rz=0,basic=false){
   if(hush)return;
   // Thin boards have no edge worth rounding.
   if(kind==='box'&&Math.min(w,h,d)<.17)kind='slab';
   tmp.position.set(x,y,z);tmp.rotation.set(rx,yaw,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();
   const bin=bins[kind+basic]??={kind,basic,list:[]};bin.list.push([tmp.matrix.clone(),tint]);
 }
 const base=(z,x=0)=>{const p=track(z,c.seed,course);p.x+=x*cos(p.yaw);p.z-=x*sin(p.yaw);return p};
 // The hidden cellar lies on the left of the road, a little below it.
 const den=c.rules?.secret==='on'?route(c.seed,course):null;
 const cleared=(d,side,room=0)=>!!den&&side<0&&d>den.a-room&&d<den.b+room;
 const road=(z,x=0)=>{const p=base(z,x);if(den&&x<-9)p.y-=dip(den,((z%lap)+lap)%lap);return p};
 // Hand-built scenes come first. Trees keep their random draws but step aside.
 const props=raceProps(T,scene,{road,course,lap,title:c.title||c.hero,blocked:d=>cleared(d,-1,14),verges:den?[[den.a+5,-1,3],[den.a+17,-1,7.6],[den.b-20,-1,7.6],[den.b-7,-1,3]]:[],open:(d,side)=>!cleared(d,side,12)&&(!ice||[-6,0,6].every(k=>village(d+k)===null))});
 const crowd=raceCrowd(T,scene,{road,course,lap,busy:(d,side,reach)=>cleared(d,side,8)||props.busy(d,side,reach)});
 if(course===1)raceHomes(T,scene,{road,lap,levels,open:(d,side)=>!cleared(d,side,9)});
 const aside=(d,side,draw)=>{const was=hush;hush=was||cleared(d,side,6)||props.busy(d,side)||crowd.busy(d,side);draw();hush=was};
 const palette=[0xff613e,0xffcf34,0x098887,0xff8054,0x177db3];
 const cream=0xfff0cc,terra=0xd14e30;
 function local(p,tint,y,w,h,d,shape='box',rot=0){
   place(shape,tint,p.x,p.y+y,p.z,w,h,d,p.yaw,0,rot);
 }
 function pine(p,h){
   place('pine',0xffffff,p.x,p.y-.05,p.z,h,h,h,p.x*3.1+p.z);
 }
 function citrus(p,h){
   local(p,0x82423b,h*.3,.42,h*.58,.42,'disc');
   place('tuft',0x4c8f3c,p.x,p.y+h*.72,p.z,h*.96,h*.84,h*.96,p.x+p.z);
   place('tuft',0x8fbb45,p.x,p.y+h*.9,p.z,h*.68,h*.54,h*.68,p.z);
   for(let i=0;i<7;i++){
     const ph=PI*2*i/7;
     // Half sunk in the leaves, on the curve of the crown.
     const up=.56+rnd()*.27,r=.455*Math.sqrt(1-((up-.72)/.42)**2);
     place('fruit',i%3?0xff8a15:0xffa32e,p.x+cos(ph)*r*h,p.y+h*up,p.z+sin(ph)*r*h,.42,.42,.42);
   }
 }
 // Join adjacent samples with shared corners to keep the verge flush through bends.
 const pts=[],cols=[],surface=[],uv=[],light=[];
 function pavement(i){
   const corners=[road(i,-7.65),road(i,7.65),road(i+1,7.65),road(i+1,-7.65)];
   for(const k of [0,1,2,0,2,3]){
     const p=corners[k],side=k===0||k===3?-1:1;
     const d=i+(k>1?1:0);
     surface.push(p.x,p.y,p.z);
     uv.push(side<0?0:1,d/36);
     // Directional shade from the uphill verge, or real light pools at neon gates.
     if(night){
       let gate=0;
       for(const entry of [135,360,608]){
         const delta=d-entry;
         if(delta>=-2&&delta<=32)gate=.5+.5*cos(delta*PI/3);
       }
       light.push(1+.26*gate,1+1.1*gate,1+.88*gate);
     }else{
       const across=.58*cos(p.yaw)+.81*sin(p.yaw);
       const rhythm=.53+.27*cos(d*PI/3)+.2*sin(d*PI/9);
       const shadow=Math.max(0,-side*across)*rhythm;
       // Lanterns warm the asphalt through each village on the pass.
       const town=ice?village(d):null;
       const glow=town===null?0:Math.min(1,(town+2)/3)*(.62+.38*cos(town*PI/4.5))*(.45+.55*Math.abs(side));
       light.push(1-.55*shadow+.44*glow,1-.42*shadow+.2*glow,1-.25*shadow-.12*glow);
     }
   }
 }
 function strip(i,l,r,y,col,rightColor=col,height=y,length=1){
   const b=[road(i,l),road(i,r),road(i+length,r),road(i+length,l)];
   color.setHex(col);
   const c1=color.clone().setHex(rightColor);
   for(const k of [0,1,2,0,2,3]){
     const p=b[k],isRight=k===1||k===2,tone=isRight?c1:color;
     pts.push(p.x,p.y+(isRight?height:y),p.z);cols.push(tone.r,tone.g,tone.b);
   }
 }
 // Joined rails follow the rise of the road. No overlapping boxes in the bends.
 function railing(i,side){
   const inside=side*8.39,outside=side*8.63;
   const face=night?0x494768:ice?0x476387:side>0?0xffdda2:0x14796b;
   const top=night?0x79779f:ice?0xb3d9ee:side>0?0xfff1cc:0x61b197;
   const trim=night?0x1d1b3e:ice?0x243b62:side>0?0xc38652:0x064844;
   strip(i,inside,inside,.46,trim,face,.68,2);
   strip(i,inside,outside,.68,top,face,.68,2);
   strip(i,outside,outside,.46,trim,face,.68,2);
 }
 // Bake a soft root shadow into the verge batch. Sample the track rise at
 // each fan vertex so the contact stays anchored on both sides of the pass.
 function rootShade(d,x,h){
   if(hush)return;
   const side=Math.sign(x),radius=Math.min(2.15,h*.32),center=road(d,x);
   const shade=ice?0x6888a9:side<0?0x365433:0x9c5d42;
   const inner=ice?0xeaf9ff:side<0?0x99b84d:0xf2c178;
   const outer=ice?0xadc4e7:side<0?0x416846:0xe2a971;
   const edge=ice||side<0?17:13.9;
   const rim=[];
   for(let j=0;j<8;j++){
     const a=j*PI/4,offset=Math.max(9.5,Math.min(edge-.05,abs(x)+radius*cos(a)));
     const p=road(d+sin(a)*radius*.76,side*offset);
     const tint=new T.Color(inner).lerp(new T.Color(outer),(offset-9.5)/(edge-9.5));
     rim.push({p,tint});
   }
   color.setHex(shade);
   for(let j=0;j<8;j++){
     pts.push(center.x,center.y+.037,center.z);
     cols.push(color.r,color.g,color.b);
     for(const {p,tint} of [rim[j],rim[(j+1)%8]]){
       pts.push(p.x,p.y+.027,p.z);
       cols.push(tint.r,tint.g,tint.b);
     }
   }
 }
 let nextKerb=0,coloured=false;
 for(let i=0;i<lap;i++){
   pavement(i);
   // Shorter dashes on the approach to a tight bend. Use the same turn
   // threshold as the roadside arrows and change length only on a join.
   if(i===nextKerb){
     coloured=!coloured;
     nextKerb+=abs(road(i+11).curve)>.016?2:3;
   }
   if(i%8<4)strip(i,-.08,.08,.019,0xf8eabc);
   for(const side of [-1,1]){
     strip(i,side*6.32,side*6.51,.019,0xfffbef);
     strip(i,side*6.51,side*7.65,.017,coloured?(night?0xff408a:ice?0x126397:0xff542b):(night?0x25cfdf:0xfff3d9));
     const verge=night?0x343150:ice?0xeaf9ff:side<0?0x99b84d:0xf2c178;
     const railShade=night?(side<0?0x80365d:0x235578):ice?0x94b9d1:side<0?0x627c39:0xbb8651;
     const flank=night?0x1b1937:ice?0xadc4e7:side<0?0x416846:0xe2a971;
     // The rail ends on a stake wherever the hidden passage interrupts it.
     if(den&&side<0)for(const end of [den.a-1,den.b+1,den.a+mouth,den.b-mouth])if(i===Math.floor(end))local(road(end,-8.5),0xffffff,0,1,1,1,'stake');
     if(cleared(i,side,.5)){
       if(i>=den.a+mouth&&i<den.b-mouth&&i%2===0)railing(i,side);
       continue;
     }
     strip(i,side*7.65,side*8.52,0,verge,railShade);
     strip(i,side*8.52,side*9.5,0,railShade,verge);
     strip(i,side*9.5,side*(ice||side<0?17:13.9),0,verge,flank);
     if(ice)strip(i,side*17,side*17,0,flank,0x69899d,-4);
     if(i%5===0){
       const p=road(i,side*9.34);
       if(p.curve*side>.016){
         // Outside kerb. Point toward the apex when approaching on the racing line.
         const [post,plate,rim,mark]=night?[0x293d53,0x1b2b41,0x7d3dd0,0xff64b1]:ice?[0x8a5a3c,0xfaf6ea,0xd9402f,0xd9402f]:[0x8a5a3c,0xe2512f,0xfff3d6,0xfff3d6];
         const sign=(kind,tint,z,w,h,d,turn=0,lit=false)=>place(kind,tint,p.x+sin(p.yaw)*z,p.y+1.7,p.z+cos(p.yaw)*z,w,h,d,p.yaw,0,turn,lit);
         local(p,post,.85,.15,1.7,.12);
         sign('plate',rim,.085,1.44,1.36,.05,0,!night);sign('plate',plate,.12,1.28,1.2,.05,0,!night);
         sign('arrow',mark,.15,.62,.8,.03,side>0?0:PI,true);
         // Steel back and one rail, visible when checking behind.
         sign('plate',0x90a7b3,-.085,1.4,1.32,.05);sign('box',0xc5d5d9,-.13,1.1,.11,.05);
       }
     }
     if(i%4===0){
       const p=road(i,side*8.46);
       local(p,cream,.49,.21,1.12,.21);
       local(p,0x203e52,.9,.29,.26,.29);
       if(i%12===0)local(p,0xffad39,1.17,.23,.22,.23,'ball');
     }
     if(i%2===0)railing(i,side);
     // One continuous tube of light: its corners are shared, so it follows the bend.
     if(night){const neon=side>0?0x35eddc:0xff477d;strip(i,side*8.47,side*8.47,.9,neon,neon,1.02);strip(i,side*8.47,side*8.59,1.02,neon)}
   }
   if(course!==1)continue;
   if(i%3===0){
    const p=road(i,-15);
    if(!cleared(i,-1,4)){local(p,0xc28355,-6.7,14,11.8,10,'box');local(p,0x94b74f,-.7,13,.22,8)}
    const q=road(i,10);
    local(q,0xdd9664,-6.8,5.3,11.8,8);
    if(i>145&&i<317||i>490&&i<625){
      local(q,0xeeba77,-.8,7,.28,8);
      if(i%9===0){
        const h=3+rnd()*2.9;
        aside(i,1,()=>{citrus(road(i,11.8),h);rootShade(i,11.8,h)});
      }
    }else if(i%27===0){
      aside(i,1,()=>local(q,0xd38756,-2,7,5,7,'ball'));
    }
    const hill=road(i,-35-rnd()*9);hill.yaw+=i*1.7;
    local(hill,0xc26840,-3,29,17+rnd()*10,23,'hill');
    local(hill,0x499250,2,31,8+rnd()*13,24,'hill');
    if(i%6===0){
      const x=-11.2-rnd()*2,orange=i%18===0,h=orange?3+rnd()*3:4+rnd()*5;
      aside(i,-1,()=>{(orange?citrus:pine)(road(i,x),h);rootShade(i,x,h)});
    }
    if(i%12===0)rnd();
    // Gardens climb behind the houses and hide the foot of the hill.
    const slope=abs(sin(i*12.99)*43.7)%1,garden=road(i,-23.5-slope*3);
    place('tuft',[0x4c8f3c,0x3d7d42,0x6da341][i/3%3],garden.x,garden.y+1.2+slope*2.4,garden.z,5+slope*2.5,4.4+slope*2,5+slope*2,i);
   }
   if(i%120===36){
     const p=road(i,48);p.y=-.3;
     local(p,0xe79162,-.3,25,5,23,'ball');
     place('beacon',0xffffff,p.x,p.y+.6,p.z,1,1,1,p.yaw);
   }
 }
 const stars=[],heaps=[];
 if(course!==1)landscape(course,{road,place,local,rnd,lap,pine,rootShade,aside,cleared,mute:on=>{hush=on},stars});
 if(course===1)for(let i=0;i<60;i++){
   // Hulls sit in the water, not on the air above it.
   const p=road(i*12,32+rnd()*61);p.y=-1.12;
   place('yacht',0xffffff,p.x,p.y,p.z,1,1,1,p.yaw+.3*sin(i*4));place('sail',[0xfff3df,palette[i%5],0xfff3df][i%3],p.x,p.y,p.z,1,1,1,p.yaw+.3*sin(i*4));
   const land=road(i*12,97+rnd()*28);land.yaw+=i*2.3;
   local(land,0x7299ae,-5,64,38+rnd()*49,64,'hill');
   place('hill',0x7196ad,land.x+17,0,land.z-9,43,18+rnd()*30,47);
 }
 if(!night)for(let i=0;i<35;i++){
   const p=road(18*i,41+rnd()*64);
   let y=0,h=0;for(let j=0;j<4;j++){y+=rnd()/4;h+=rnd()/4}
   heaps.push([p.x+10.5,42+y*4,p.z,40+10*h,14+8*h,i*1.7]);
 }
 const banks=heaps.length?clouds(T,scene,heaps,ice?{shade:0xc3c9ea}:{}):null;if(stars.length)starlight(T,scene,stars);
 const surfaceGeo=new T.BufferGeometry();
 surfaceGeo.setAttribute('position',new T.Float32BufferAttribute(surface,3));
 surfaceGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 surfaceGeo.setAttribute('color',new T.Float32BufferAttribute(light,3));
 const asphalt=new T.MeshBasicMaterial({map:tarmac(T,ice,night),vertexColors:true});
 const tracks=ice&&c.rules?.snow==='tracks';
 const imprint=tracks?snowSurface(T,asphalt):null;
 const spray=tracks?powder(T,scene,road,geometry):null;
 scene.add(new T.Mesh(surfaceGeo,asphalt));
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(pts,3));mesh.setAttribute('color',new T.Float32BufferAttribute(cols,3));
 const verge=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});scene.add(new T.Mesh(mesh,verge));
 const sea=new T.Mesh(new T.PlaneGeometry(800,800),new T.MeshBasicMaterial({color:night?0x191d3a:ice?0xb5cfe3:0x14b8cf}));sea.rotation.x=-PI/2;sea.position.y=-1;scene.add(sea);
 if(course===1)for(let i=0;i<900;i++){
   const p=road(rnd()*lap,14+rnd()*100);p.y=-.972;
   local(p,i%4?0x79e9e9:0xe4fdff,0,1+rnd()*4,.024,.18);
 }
 for(let i=0;i<2;i++){
   local(road(0,i?9.05:-9.05),0xffffff,0,1,1,1,'gantry');
   for(const y of [6.13,7.57])local(road(0,i?4.38:-4.38),0x183648,y,8.76,.14,.62);
   for(let j=0;j<22;j++){
     const p=road(0,(j-10.5)*.79),co=(i+j)%2?0x1c3455:0xfff7db;
     local(p,co,6.52+.66*i,.80,.67,.5);
     local(road(i*.68,(j-10.5)*.665),co,.033,.67,.035,.68);
   }
 }
 // One batch per square of land: the camera then skips everything behind it.
 for(const {list,kind,basic} of Object.values(bins)){
   const squares=new Map(),side=plainer[kind]?45:90;
   for(const item of list){
     const m=item[0].elements,key=Math.floor(m[12]/side)+','+Math.floor(m[14]/side);
     if(!squares.has(key))squares.set(key,[]);
     squares.get(key).push(item);
   }
   for(const square of squares.values()){
     const inst=new T.InstancedMesh(geometry[kind],drawn[kind]?paints[kind]??=drawn[kind](T):basic?flat:lambert,square.length);
     square.forEach(([m,col],i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,color.setHex(col))});
     inst.computeBoundingSphere();inst.castShadow=inst.receiveShadow=!basic;
     // Hills stand past the reach of the sun's shadow map, or cover it whole.
     if(kind==='hill'||kind==='alp')inst.castShadow=false;
     if(plainer[kind])levels.add(inst,geometry[kind],plainer[kind],{tuft:26,pine:22,fir:20,fruit:16,bulb:14,ball:18,disc:14,hill:42}[kind]??60);
     scene.add(inst);
   }
 }
 const fleet=[motor(T,c.color,true,hero),motor(T,c.color,false,null),...rivalColors.map((col,i)=>motor(T,col,i%2===1,null))];
 // A soft contact patch at each wheel and a broader falloff under the chassis.
 const decals=new Map();
 function tyreShadow(kart){
   if(decals.has(kart))return decals.get(kart);
   const texels=new Uint8Array(96*128*4);
   for(let j=0;j<128;j++)for(let i=0;i<96;i++){
     const x=abs((i+.5)/96-.5)*3.6,z=abs((j+.5)/128-.5)*(kart?4.8:5.7);
     const tyre=Math.exp(-(((x-(kart?.79:.836))/.255)**2+((z-(kart?.925:1.26))/.32)**2));
     const body=Math.exp(-((x/.98)**4+(z/(kart?1.38:1.84))**4));
     const o=4*(96*j+i);
     texels[o]=texels[o+1]=texels[o+2]=255;texels[o+3]=255*Math.min(.94,body*.66+.7*tyre);
   }
   const tex=new T.DataTexture(texels,96,128);tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
   const shade=new T.MeshBasicMaterial({map:tex,color:0x0b1326,transparent:true,depthWrite:false});
   decals.set(kart,shade);return shade;
 }
 for(const [i,car] of fleet.entries()){
   const kart=i===0||i>1&&i%2===1;
   const shadow=new T.Mesh(new T.PlaneGeometry(3.6,kart?4.8:5.7),tyreShadow(kart));
   shadow.rotation.x=-PI/2;shadow.position.y=.005;shadow.renderOrder=3;
   car.add(shadow);solid(car);scene.add(car);
 }
 const lamps=scene.children.filter(n=>n.isDirectionalLight).map(l=>({l,pos:l.position.clone(),power:l.intensity}));
 let garage=false;
 function portraitLight(visible,car){
   if(visible===garage)return;
   garage=visible;
   lamps.forEach(({l,pos,power},i)=>{
     if(visible)l.position.set(...(i?[-4,3,4]:[4,6,-5])).applyQuaternion(car.quaternion);
     else l.position.copy(pos);
     l.intensity=visible?(i?1.48:2.28):power;
   });
 }
 function drive(car,d,x,speed,turn,t){
   const p=road(d,x),front=road(d+1,x),back=road(d-1,x);
   car.position.set(p.x,p.y+.055,p.z);
   car.rotation.set(Math.atan2(front.y-back.y,Math.hypot(front.x-back.x,front.z-back.z)),p.yaw-turn*.145,-turn*Math.min(.062,speed*.002),'YXZ');
   car.userData.drive(speed,turn,t);
 }
 const hall=den?raceHall(T,scene,{base,road,r:den,course,en:c.lang==='en',cats}):null,roll=den?raceRollers(T,scene,{road,course}):null;
 const crates=raceCrates(T,scene,road);
 const effects=kartEffects(T,scene,road,geometry);
 const sun=raceLight(T,scene,{ice,night,grounds:[surfaceGeo,mesh]});
 const mood=raceMood(T,scene,{course,dome,banks,ground:[asphalt,verge]});
 const marks=roadMarks(T,scene,road,{ice,night,lap,geometry,fleet,tracks});
 const follow=new T.Vector3(),stages=c.rules?.pit==='crew'?[0,1].map(i=>pitStage(T,scene,fleet[i],road)):null;
 return function paint(s,clock,dt,mode){
  const cover=mode==='cover',kart=cover||s.kart,car=fleet[kart?0:1];
  fleet[0].visible=kart;fleet[1].visible=!kart;
  if(cover)drive(car,0,0,0,0,0);
  else drive(car,s.d,s.x,s.v,s.turn,clock);
  stages?.forEach((stage,i)=>stage.dress(s,!cover&&i===(kart?0:1),clock,dt));
   portraitLight(cover||!!stages&&pitting(s)&&!s.dialog,car);
  s.cars.forEach((op,i)=>{
    const m=fleet[i+2];m.visible=!cover;
    drive(m,op.d,op.x,op.speed,Math.max(-1,Math.min(1,op.dx/7)),clock);
  });
  const direction=s.rear?-1:1;
  crates(s,cover);
  effects(s,car,cover);
  marks(s,cover);
  crowd.update(s,car,clock);
  hall?.(s,clock,cover);roll?.(s,cover);
  sun(car,garage,s.rear?-26:34);
  imprint?.(s);spray?.(s,cover);
  if(cover){
   // Camera, aim and up share the whole local frame, including road pitch.
   eye.fov=36;eye.up.set(0,1,0).applyQuaternion(car.quaternion);
   eye.position.copy(car.position).add(v.set(4.38,2.68,-6.27).applyQuaternion(car.quaternion));
   eye.lookAt(follow.set(1.36,.91,1.12).applyQuaternion(car.quaternion).add(car.position));
  }else{
   eye.up.set(0,1,0);
   // The rear view has its own chase point. It never flips steering or changes the simulation.
   const rear=road(s.d-direction*(s.rear?6.95:6.35),s.x*.9);
   const ahead=road(s.d+direction*(s.rear?8.2:8.6),s.x*.9);
   eye.position.set(rear.x,rear.y+(s.rear?4.1:3.12),rear.z);
   eye.lookAt(follow.set(ahead.x,ahead.y+1.04,ahead.z));
   eye.fov=(s.rear?63:57)+s.v*.14+Math.min(s.boost,1)*1.12;
  }
  if(!cover&&stages){eye.updateMatrixWorld();stages[kart?0:1].frame(s,eye,dt,!dt);}
   mood(s,cover,clock,dt,eye.position,track(s.d,c.seed,course).yaw+(s.rear?PI:0),!cover&&covered(s,c));
   levels.update(eye.position);dome.position.copy(eye.position);eye.updateProjectionMatrix();return {camera:eye};
 };
}
