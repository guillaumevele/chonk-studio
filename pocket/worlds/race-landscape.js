// Fixed scenery is baked into the same instanced draws as the kerbs.
export function landscape(id,{road,place,local,rnd,lap,pine,rootShade}){
 const {sin,cos,PI}=Math, ice=id===2;
 const hatch=ice?0xf96130:0xff5694;
 const birch=0xefe9ce;
 const at=(d,x,y,w,h,z,col,lit=false,spin=0)=>{
   const p=road(d,x);place('box',col,p.x,p.y+y,p.z,w,h,z,p.yaw,0,spin,lit);
 };
 const rock=(p,y,w,h,z,col,kind='ball')=>place(kind,col,p.x,y,p.z,w,h,z,p.yaw);
 function fir(p,h){
   local(p,0x423e4d,h*.25,.41,h*.55,.41,'disc');
   for(let j=0;j<3;j++){
    const width=h*(.51-.1*j);
    local(p,j?0x135e68:0x193e51,h*(.45+.2*j),width,.51*h,width,'cone');
    local(p,0xe5f6ff,h*(.51+.2*j),width*.85,.48*h,width*.85,'cone');
   }
 }
 function chalet(d,x){
   const p=road(d,x),col=rnd()>.5?0x923e2c:0x6f3d37;
   local(p,col,1.3,6,6.6,7);
   for(const side of [-1,1]){
    local(road(d,x+side*1.72),0x554857,5,4.35,.61,8.2,'box',-.42*side);
    local(road(d,x+side*1.72),0xf4f8ff,5.43,4.48,.46,8.34,'box',-.42*side);
   }
   for(let j=-1;j<2;j++){
    const p=road(d,x-Math.sign(x)*3.1);
    place('box',0xffc260,p.x+sin(p.yaw)*j*2, p.y+2.85,p.z+cos(p.yaw)*j*2,.24,1.44,.95,p.yaw,0,0,true);
   }
   at(d,x,3.98,6.34,.32,7.36,birch);
   at(d,x+1.6,5.65,.85,2.4,.85,0x693936);
 }
 function tower(d,x){
   const side=Math.sign(x),p=road(d,x),w=5+3*rnd(),height=9+30*rnd();
   const body=rnd()<.48?0x1d1b40:0x232e5d,neon=[0xff839c,0x7d7bfc,0x43f8f6,0xffbb76][Math.floor(rnd()*4)];
   local(p,body,height*.5-5,w,height+10,7.1);
   at(d,x,height,w+.19,.21,7.31,neon,true);
   if(rnd()<.5){
    at(d,x,height+.45,w*.6,1,4,0x323d64);
    at(d,x,height+1,.18,4,.18,0x60689c);
    at(d,x,height+3,.3,.28,.3,0xff465f,true);
   }
   const edge=x-side*(w*.5+.02);
   for(let j=1;j<height-1;j+=2.05){
     if(rnd()>.27)at(d,edge,j,.1,.38+rnd()*.29,2.4+3.46*rnd(),rnd()>.63?neon:0x505589,true);
     place('box',rnd()>.78?neon:0x403f70,p.x-3.57*sin(p.yaw),p.y+j,p.z-3.57*cos(p.yaw),w*.75,.52,.14,p.yaw,0,0,true);
   }
 }
 for(let i=0;i<lap;i+=3){
   for(const side of [-1,1]){
    if(ice){
     const edge=road(i,side*13.7);
     // Keep the solid embankment below the continuous snow lip on steep grades.
     local(edge,0x69899d,-9.6,10,14,9);
     const x=side*(11.7+rnd()*3);
     if((i%96)<69&&i%6===0){
       const h=3+rnd()*8;
       fir(road(i,x),h);rootShade(i,x,h);
     }
     else if(i%96===78)chalet(i,side*15.3);
     if(i%9===0){
       const bank=road(i,side*(23+rnd()*8));
       local(bank,0x637b98,-3,14,16+rnd()*12,17,'ball');
       local(bank,0xdbefff,2,15,12+rnd()*10,18,'ball');
     }
     if(i%18===0){
       const q=road(i,side*(56+50*rnd())),h=43+42*rnd();
       rock(q,0,65,h*2,67,0x697595,'cone');rock(q,h*.7,21,h*.66,22,0xfffaff,'cone');
     }
    }else{
     local(road(i,side*8.87),0x293147,-4.2,1.52,8.2,6.5);
     at(i,side*8.55,.96,.16,.09,4.64,side>0?0x35eddc:0xff477d,true);
     if(i%9===0){
      const onQuay=(i>102&&i<259)||(i>412&&i<636);
      if(side<0||onQuay)tower(i,side*(17+rnd()*8));
      else if(i%18===0)pine(road(i,10.4),5+rnd()*4);
     }
     if(i%12===0){
      const hue=side>0?0x3ce9dc:0xf673e1;
      const p=road(i,side*(36+rnd()*14));
      rock(p,6,7,23+rnd()*32,8,0x252955,'box');
      const q=road(i,side*(58+rnd()*30));
      rock(q,9,13,28+rnd()*45,12,0x342d61,'box');
      const r=road(i,side*(12+rnd()*20));
      place('box',hue,r.x,-.94,r.z,1+rnd()*6,.02,.14,r.yaw,0,0,true);
     }
    }
   }
 }
 // Repeating gates mark the station or the illuminated tunnel.
 for(const d of [135,360,608]){
  const count=ice?1:6;
  for(let j=0;j<count;j++){
    const along=d+j*6,neon=ice?0xf4ede1:(j%2?0xa786fd:0x35f0f3);
    for(const side of [-1,1]){
      at(along,side*8.67,4.1,.56,8.4,.71,ice?0x993e32:0x1a244b);
      at(along,side*8.31,4,.14,7,.42,neon,true);
      at(along,side*7.61,7,.29,3.26,.45,neon,true,-side*.78);
    }
    at(along,0,8.47,17.92,1.1,.66,ice?hatch:0x262a51);
    at(along,0,7.87,17.21,.17,.58,neon,true);
    if(ice){
      at(along,0,9.12,18.3,.41,.98,0xe6faff);
      for(const x of [-6,-5,5,6])at(along,x,8.5,.51,1.08,.72,0xffefd7,true,.35);
    }
  }
 }
 if(!ice){
   for(let j=0;j<245;j++){
     const a=rnd()*PI*2,r=107+rnd()*60;
     place('ball',0xffeeec,r*cos(a),28+rnd()*85,r*sin(a),.28,.28,.28,0,0,0,true);
   }
 }
}
