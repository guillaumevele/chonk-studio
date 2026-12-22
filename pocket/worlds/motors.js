// Origine au sol, proue vers -Z. Une géométrie peinte par ensemble mobile.
import {eased,softBox,softRod} from './soft.js';
export function motor(T,color,kart,hero){
  const car=new T.Group(),sides=[-1,1],pi=Math.PI,q=pi/2;
  const ink=0x17192b,tire=0x20202c,steel=0x68718b,milk=0xfff0cc,chrome=0xc6deec,
    glass=0x16384c,amber=0xffb12b,red=0xff3229,sky=0x83deea;
  const paint=new T.Color(color),low=paint.clone().lerp(new T.Color(ink),.58);
  const number=hero?7:2+paint.getHex()%5;
  const material=new T.MeshPhongMaterial({vertexColors:true,shininess:27,specular:0x28242b,side:T.DoubleSide});
  const box=softBox(T),oval=new T.SphereGeometry(.5,18,12),
    drum=softRod(T,.5,.5,1,20),loop=new T.TorusGeometry(.45,.05,10,32);
  const matrix=new T.Matrix4(),e=new T.Euler(),v=new T.Vector3(),rgb=new T.Color();
  const normal=new T.Matrix3();
  let points=[],normals=[],colors=[],indices=[];
  function part(geo,col,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    matrix.makeRotationFromEuler(e.set(rx,ry,rz,'YXZ')).scale(v.set(w,h,d)).setPosition(x,y,z);
    normal.getNormalMatrix(matrix);rgb.set(col);
    const offset=points.length/3,attr=geo.attributes;
    for(let i=0;i<attr.position.count;i++){
      eased(v.fromBufferAttribute(attr.position,i),geo,i,matrix).applyMatrix4(matrix);points.push(v.x,v.y,v.z);
      v.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normal);normals.push(v.x,v.y,v.z);
      colors.push(rgb.r,rgb.g,rgb.b);
    }
    for(const i of geo.index.array)indices.push(offset+i);
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);
    points=[];normals=[];colors=[];indices=[];
    return new T.Mesh(g,material);
  }
  const b=(...args)=>part(box,...args),o=(...args)=>part(oval,...args),d=(...args)=>part(drum,...args);
  // Couples transversaux chanfreinés. Chaque rangée donne z, demi-largeur, bas et haut.
  function shell(col,rows){
    const verts=[],faces=[];
    for(const [z,w,a,h] of rows){
      const f=verts.length/3;
      for(const [x,y] of [[-.85,a],[.85,a],[1,a+.055],[1,h-.082],[.86,h],[-.86,h],[-1,h-.082],[-1,a+.055]])
        verts.push(x*w,y,z);
      if(f)for(let j=0;j<8;j++){
        const i=f+j,k=f+(j+1)%8;
        faces.push(i-8,k-8,k,k,i,i-8);
      }
    }
    const last=verts.length/3-8;
    for(let i=1;i<7;i++)faces.push(0,i+1,i,last,last+i,last+i+1);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(faces);g.computeVertexNormals();
    part(g,col,0,0,0,1,1,1);g.dispose();
  }
  function roundel(x,y,z,r,ry,rx=0){
    const tr=new T.Matrix4().makeRotationFromEuler(e.set(rx,ry,0,'YXZ')).setPosition(x,y,z);
    d(milk,x,y,z,r,.016,r,rx+q,ry);
    const bars=[[0,.29],[-.17,.145],[.17,.145],[0,0],[-.17,-.145],[.17,-.145],[0,-.29]];
    const mask={2:'02346',3:'02356',4:'1235',5:'01356',6:'013456',7:'025'}[number];
    for(const i of mask){
      const [u,h]=bars[i],flat=u===0;
      v.set(u*r,h*r,.015).applyMatrix4(tr);
      b(ink,v.x,v.y,v.z,(flat?.42:.09)*r,(flat?.09:.29)*r,.01,rx,ry);
    }
  }
  const radius=kart?.31:.354,axle=kart?.79:.836,width=kart?.34:.32,wheelbase=kart?.925:1.26;
  // Roue droite, duplicable sur les deux essieux par rotation du porte-moyeu.
  const span=width*.5;
  const rubber=new T.LatheGeometry([
    [.62,-1],[.89,-1],[.987,-.83],[1,-.62],[1,.62],[.987,.83],[.89,1],[.62,1]
  ].map(([x,y])=>new T.Vector2(radius*x,span*y)),24);
  part(rubber,tire,0,0,0,1,1,1,0,0,-q);rubber.dispose();
  d(steel,0,0,0,radius*1.32,width*.96,radius*1.32,0,0,q);
  d(ink,span*.96,0,0,radius*1.12,.012,radius*1.12,0,0,q);
  for(let i=0;i<6;i++){
    const a=pi*i/3;
    b(chrome,span,.11*Math.cos(a),.11*Math.sin(a),.012,.154,.043,a);
  }
  // Polished lip and locked centre. One batched mesh shared by all four wheels.
  part(loop,steel,span+.006,0,0,radius*1.44,radius*1.44,.37,0,q);
  d(amber,span+.007,0,0,.13,.015,.13,0,0,q);
  d(ink,span+.018,0,0,.064,.018,.064,0,0,q);
  const wheel=finish(),wheels=[];
  for(const k of sides)for(const j of sides){
    const pivot=new T.Group(),rim=wheel.clone();
    pivot.position.set(k*axle,radius,j*wheelbase);pivot.rotation.y=k<0?pi:0;
    pivot.add(rim);car.add(pivot);wheels.push({pivot,rim,k,j});
  }
  if(kart){
    shell(low,[[-1.45,.42,.13,.31],[-1.1,.55,.13,.35],[.86,.55,.13,.39],[1.29,.5,.16,.35]]);
    shell(paint,[[-1.48,.37,.22,.41],[-1.15,.42,.23,.49],[-.55,.29,.26,.81],[-.43,.28,.24,.77]]);
    b(ink,0,.18,-1.37,1.77,.16,.25);
    b(paint,0,.284,-1.37,1.76,.088,.24);
    b(low,0,.135,-1.474,1.75,.041,.087);
    b(ink,0,.305,-1.486,.52,.085,.037);
    for(const k of sides){
      b(milk,k*.46,.282,-1.497,.258,.022,.018);
      b(paint,k*.867,.263,-1.354,.061,.2,.29,-.09);
      b(steel,k*.85,.235,-1.519,.025,.039,.018);
      b(milk,k*.216,.552,-1.036,.044,.015,.762,-.505);
    }
    roundel(0,.649,-.875,.405,pi,-1.081);
    b(ink,0,.61,.489,.72,.69,.19,-.2);
    b(ink,0,.36,.15,.78,.2,.79);
    d(steel,0,.56,-.39,.075,.53,.075,.37);
    part(loop,ink,0,.78,-.31,.69,.69,.72,-.34);
    b(chrome,0,.78,-.31,.61,.059,.052);
    b(ink,0,.31,1.32,1.67,.17,.19);
    b(paint,0,.51,1.27,1.09,.38,.16);
    roundel(0,.51,1.36,.34,0);
    for(const k of sides){
      b(paint,k*.702,.366,0,.46,.39,1.06);
      b(milk,k*.704,.517,0,.467,.05,1.08);
      b(low,k*.697,.31,.53,.411,.21,.04);
      for(let j=0;j<3;j++)b(ink,k*.936,.331,.25+j*.084,.02,.146,.039,-.24);
      b(low,k*.709,.179,0,.47,.055,1.07);
      b(steel,k*.401,.293,-.92,.17,.04,.025);
      b(chrome,k*.37,.299,-.93,.07,.07,.02);
      roundel(k*.937,.36,0,.29,k*q);
      b(steel,k*.517,.31,-.92,.47,.088,.098);
      b(amber,k*.684,.31,-1.431,.22,.077,.11);
      b(red,k*.395,.51,1.36,.22,.101,.027);
      b(ink,k*.39,.72,.955,.064,.55,.084);
      b(paint,k*.79,.99,.97,.072,.235,.47);
    }
    b(paint,0,.99,.97,1.56,.087,.41,-.14);
    b(milk,0,.97,1.166,1.53,.044,.026);
    for(let j=0;j<5;j++)b(steel,0,.53+j*.068,.865,.61,.039,.41);
    if(hero){
      hero.visible=true;hero.userData.pose='sit';hero.rotation.y=pi;hero.scale.setScalar(.81);
      hero.position.set(0,.13,.124);car.add(hero);
    }else{
      o(low,0,.734,.11,.73,.75,.61);
      o(milk,0,1.227,.079,.827,.81,.808);
      o(ink,0,1.251,-.152,.794,.395,.5);
      o(glass,0,1.286,-.2,.743,.27,.468);
      o(sky,-.137,1.348,-.397,.229,.05,.058);
      o(paint,0,1.23,.08,.173,.832,.835);
      for(const k of sides){
        o(paint,k*.342,.805,-.082,.194,.23,.531);
        o(ink,k*.315,.798,-.304,.189,.193,.18);
      }
    }
  }else{
    if(hero)hero.visible=false;
    shell(low,[[-2.045,.76,.145,.32],[-1.79,.925,.145,.37],[1.84,.92,.16,.37],[2.025,.79,.18,.39]]);
    shell(paint,[[-2.012,.745,.265,.561],[-1.73,.918,.245,.705],[-1.18,.932,.239,.764],
      [-.68,.884,.225,.795],[.78,.899,.225,.835],[1.34,.944,.25,.848],[1.99,.84,.29,.754]]);
    shell(glass,[[-.865,.777,.636,.822],[-.275,.678,.737,1.31],[-.108,.665,.74,1.387],
      [.598,.675,.73,1.364],[1.367,.79,.666,.847]]);
    shell(paint,[[-.281,.65,1.164,1.336],[-.133,.682,1.199,1.4],[.59,.671,1.19,1.389],[.711,.634,1.152,1.318]]);
    for(const k of sides){
      b(paint,k*.721,1.053,-.578,.076,.073,.82,-.679,-k*.162);
      b(paint,k*.73,1.053,.991,.105,.106,.976,.6,k*.144);
      b(ink,k*.692,1.06,.308,.094,.556,.071);
      b(milk,k*.914,.385,.012,.034,.117,1.73);
      b(amber,k*.912,.475,.012,.033,.031,1.72);
      b(chrome,k*.903,.714,.464,.036,.047,.18);
      b(ink,k*.859,.857,-.493,.19,.05,.058);
      o(paint,k*.923,.916,-.494,.154,.139,.259);
      roundel(k*.924,.57,-.189,.383,k*q);
      for(let j=0;j<3;j++)b(low,k*.925,.62,.666+.081*j,.041,.231,.042,.28);
      b(ink,k*.559,.477,-1.996,.421,.227,.072);
      for(let j=0;j<2;j++){
        const x=k*(.465+j*.19);
        d(chrome,x,.476,-2.034,.178,.025,.178,q);
        d(j?milk:0xffdd85,x,.476,-2.049,.135,.009,.135,q);
      }
      b(amber,k*.643,.291,-2.015,.207,.061,.041);
      b(ink,k*.555,.55,1.99,.497,.211,.052);
      for(let j=0;j<2;j++)d(j?red:amber,k*(.445+j*.208),.55,2.025,.16,.037,.16,q);
      b(low,k*.56,.916,1.712,.082,.326,.168,.26);
      b(paint,k*.883,1.075,1.717,.055,.16,.345);
      b(milk,k*.143,.742,-1.423,.129,.019,1.122,-.106);
      b(milk,k*.143,1.396,.208,.129,.015,.71,.016);
    }
    b(paint,0,1.079,1.71,1.76,.08,.314,-.094);
    b(ink,0,.409,-2.012,.637,.213,.053);
    for(let i=0;i<3;i++)b(steel,0,.345+.06*i,-2.04,.619,.017,.013);
    roundel(0,.765,-1.371,.529,pi,-1.465);
    b(ink,0,.483,1.994,.55,.213,.045);
    b(milk,0,.48,2.021,.441,.139,.016);
    for(let i=-2;i<=2;i++)b(ink,i*.069,.48,2.031,.031,.083,.01);
    for(let i=-2;i<=2;i++)b(ink,i*.16,.23,1.91,.039,.159,.265);
  }
  for(const k of sides){
    const x=k*(kart?.375:.618),y=kart?.31:.243,z=kart?1.39:1.946;
    d(chrome,x,y,z,.149,.209,.149,q);
    d(ink,x,y,z+.106,.107,.005,.107,q);
  }
  car.add(finish());
  for(const g of [box,oval,drum,loop])g.dispose();
  let spin=0,last;
  car.userData.drive=(speed,steer,time)=>{
    if(last!==undefined)spin=(spin-speed*Math.max(0,Math.min(.1,time-last))/radius)%(2*pi);
    last=time;
    for(const {pivot,rim,k,j} of wheels){
      pivot.rotation.y=(k<0?pi:0)-(j<0?steer*.36:0);
      rim.rotation.x=spin*k;
    }
  };
  car.userData.wheels=wheels;
  return car;
}
