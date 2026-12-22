import {night,guardian} from './sky.js';
// All geometry is in the same 800 x 600 space as the simulation.
const {sin,cos,PI,abs}=Math;
export function drawRay(c,s,t,quiet,top,cue){
  c.save();
  c.lineCap=c.lineJoin='round';
  const sea=260,k=quiet?0:t,d=s.travel;
  function paint(color){c.fillStyle=color;c.fill()}
  function line(color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
  function path(a){c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1])}
  function dot(x,y,r,f,ry=r){c.beginPath();c.ellipse(x,y,r,ry,0,0,PI*2);paint(f)}
  function box(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
  function grad(y,b,...cols){const g=c.createLinearGradient(0,y,0,b);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g}
  function glow(x,y,r,color){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#ffee9500');box(x-r,y-r,2*r,2*r,g)}
  function star(x,y,r,color){
    c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x,y,x+r*.78,y);c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-r*.78,y);c.quadraticCurveTo(x,y,x,y-r);paint(color);
  }
  const z=s.sunlight;
  const blend=(a,b,t=z)=>'rgb('+a.map((u,i)=>Math.round(u*(1-t)+b[i]*t)).join(',')+')';
  const fog=blend([255,208,129],[116,98,216]),ridge=blend([206,96,124],[52,60,142]),coast=blend([91,56,116],[25,32,93]);
  box(0,0,800,sea,grad(0,sea,blend([89,75,165],[9,16,63]),blend([239,116,134],[22,54,125]),fog));
  const sx=550+23*cos(d*.00063),sy=145+Math.min(1,z*1.94)*222;
  glow(sx,sy,183,'#ffb96abb');dot(sx,sy,78,'#fff4ba');
  if(z>.42){
    const my=302-224*Math.sqrt((z-.42)/.58);
    glow(649,my,117,'#b4deff80');dot(649,my,43,'#e1f8ff');
    for(const [x,y,r] of [[636,-13,7],[669,16,9],[647,21,6],[668,1,3]])dot(x,my+y,r,'#c7e4f2')
  }
  for(let i=0;i<50;i++) {
    const x=(i*1297.7+1000-d*.033%1000)%1000,y=14+(i*61)%142;
    if(abs(x-sx)>85||z>.45)star(x,y,(i%7===1?4:1.55)*(1+.22*sin(k*2+i)),'#fff8dfc7');
  }
  c.save();c.globalAlpha=1-z*.87;
  for(let i=0;i<9;i++){
    const x=(i*387+1350-d*.052%1250-k%300*.3)%1250-245,y=54+(i*45)%149;
    c.save();c.translate(x,y);c.scale(1.05-.12*(i%4),.84);
    c.beginPath();c.moveTo(-92,9);c.bezierCurveTo(-78,6,-34,3,-23,2);
    c.bezierCurveTo(-11,-17,9,-12,16,-10);c.bezierCurveTo(45,-51,87,-42,104,-13);
    c.bezierCurveTo(126,-12,137,-9,143,0);c.lineTo(228,9);paint('#fff2c43b');
    box(-60,14,140,1.9,'#ffedcd54');box(130,20,50,1.5,'#ffedcd54');c.restore();
  }
  c.restore();
  night(c,s,k,quiet,{dot,path,line,star,glow});
  for(let j=0;j<2;j++){
    c.beginPath();c.moveTo(-6,sea);
    for(let i=-1;i<110;i++){
      const u=i*8+(d*(.09+.062*j)%8)*-1;
      const l=u+d*(.09+.062*j);
      const h=32+21*sin(.016*l+4*j)+15*sin(.028*l)+6*sin(.07*l)+2*sin(l*.16);
      c.lineTo(u,Math.min(259,sea-h*(j?.65:1.35)+j*12));
    }
    c.lineTo(824,sea);paint(j?coast:ridge);
  }
  const cliff=76+(900-d*.218%900)%900;
  function tower(x,y,scale){
    c.save();c.translate(x,y);c.scale(scale,scale);
    path([-155,0,-103,-14,-65,-18,-46,-26,-9,-30,18,-28,31,-16,75,-6,82,0]);paint('#312551');
    path([-12,-26,-7,-96,7,-96,12,-26]);paint('#ffe2bb');
    path([-10,-54,9,-67,8,-79,-9,-66]);paint('#d44a5a');
    path([6,-26,4,-94,8,-94,12,-26]);paint('#7b456c');
    box(-12,-99,24,5,'#311945');box(-8,-112,16,13,'#ffda7c');
    for(let i=-8;i<=8;i+=8)box(i-1,-112,2,13,'#49244f');
    path([-13,-112,0,-124,13,-112]);paint('#301947');box(-1,-130,2,12,'#351c4a');
    box(-4,-39,6,12,'#301d42');box(-45,-42,29,17,'#e28268');path([-51,-42,-37,-54,-21,-54,-11,-42]);paint('#643253');
    glow(0,-105,30,'#ffb747df');dot(1,-105,4,'#fffcc9');
    c.restore()
  }
  tower(cliff,260,.84);tower(cliff-900,260,.84);
  c.save();c.globalAlpha=1-Math.min(1,z*2.7);
  for(let i=0;i<5;i++){
    const x=(1220+328+i*38-(d*.18+k*9)%1220)%1220-140, y=83+24*sin(i*1.67+k*.45);
    const v=sin(i+k*3)*6;
    c.beginPath();c.moveTo(x-9,y+v-4);c.quadraticCurveTo(x-3,y-5,x,y);c.quadraticCurveTo(x+4,y-5,x+9,y+v-4);line('#442657',2.2);
  }
  c.restore();
  box(0,sea,800,340,grad(sea,595,blend([0,187,193],[20,139,167]),blend([0,99,160],[13,62,122]),'#092768','#100d36'));
  guardian(c,s,k,{dot,line,paint,glow,star,grad});
  for(let i=0;i<17;i++){
    const x=((i*147+1140-(d*.3)%1140)%1140)-100;
    path([x,260,x+14+i%4*11,260,x-148,600,x-213-i%4*37,600]);paint(grad(260,550,'#75ffe51d','#53bfff00'));
  }
  for(let i=0;i<64;i++){
    const x=(i*79+850-(d*.45)%850)%850-25,y=280+i*173%275+sin(k*1.1+i)*7;
    dot(x,y,(i%3)*.65+.65,'#affff871');
  }
  for(let i=0;i<12;i++){
    const x=((i*73+960-(d*.36+k*16)%960)%960)-50,y=340+(i*233)%162+sin(k+i)*9;
    dot(x,y,8,'#042f668a',3);path([x+4,y,x+12,y-4,x+12,y+4]);paint('#042f668a')
  }
  for(let i=0;i<2;i++){
    c.beginPath();c.moveTo(-12,604);
    for(let j=-10;j<822;j+=9){
      const x=j-(d*(.5+.25*i))%9,e=x+d*(.5+.25*i);
      c.lineTo(x,534+38*i-21*sin(e*.018+i)-12*sin(e*.058)-3*sin(e*.38));
    }
    c.lineTo(822,604);paint(i?'#100e36':'#132054');
  }
  for(let i=0;i<22;i++){
    const x=(i*413+930-(d*.78)%930)%930-60,y=580+20*sin(i*11);
    for(let j=-2;j<=2;j++){
      const v=sin(i*4+k*1.6+j)*6;
      c.beginPath();c.moveTo(x,y+20);c.quadraticCurveTo(x+j*4+v,y-14,x+j*13+v,y-25-22*cos(j));
      line(i%4===0?'#ab466f':i%4===3?'#195079':'#291955',4+3*cos(j));
      if(i%4===0)dot(x+j*13+v,y-25-22*cos(j),3,'#ff8277')
    }
  }
  for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(-5,sea);
    for(let i=-5;i<815;i+=6)c.lineTo(i,sea+sin((i+d)*.052+k*2+j)*3+sin(i*.1+k*4)*2+j*4);
    line(['#ffedb9','#5cffe3','#9bffed76'][j],j===0?5:3)
  }
  for(let i=0;i<54;i++){
    const x=(i*239+840-(d*.95)%840)%840-19,y=263+i%8*3+sin(i+k*3)*3;
    box(x,y,4+i%13,1.9,abs(x-sx)<83?'#fff5b4db':'#ccffe792');
  }
  // Basalt columns with an ochre brace along the dangerous rim.
  for(const r of s.rocks){
    c.save();
    if(r.saved){c.globalAlpha=.18;c.translate(0,quiet?95:Math.min(180,s.saveAge*400))}
    const l=r.x-r.w,p=r.x+r.w,cy=top(r,r.x),ly=top(r,l),py=top(r,p);
    path([l,610,l,ly,r.x-9,cy,r.x+9,cy,p,py,p,610]);
    paint(grad(cy,531,'#442454','#19133d','#161338'));
    path([r.x-9,cy,r.x+8,cy,p,py,p-12,py+83,r.x+14,py+29]);paint('#80416b');
    path([l,ly,l+14,ly-15,l+25,ly+53,l+14,ly+147,l,ly+171]);paint('#633360');
    box(l+8,sea+48,r.w*.36,317,'#25558466');
    path([l,sea+157,l+22,sea+85,r.x+5,sea+46,r.x,sea+212,l+10,sea+257]);paint('#2d356e');
    path([p-9,sea+127,p,sea+60,p,552,r.x-4,604]);paint('#2b2354');
    const rim=r.crown?'#ffdb68':'#ff8466';
    const edge=grad(cy,547,rim,rim+'ab','#e5817c00');
    path([l,554,l,ly,r.x-9,cy,r.x+9,cy,p,py,p,554]);line(edge,4.2);
    path([l,ly,r.x-9,cy,r.x+9,cy,p,py]);line('#fff2c4',2.2);
    for(let j=0;j<3;j++){
      path([r.x-16,cy+35+j*15,r.x,cy+25+j*15,r.x+16,cy+35+j*15]);line(rim,4.2)
    }
    dot(l,sea,13,'#fffde1',3);dot(p,sea,12,'#fffde1',3);
    c.restore();
  }
  for(const p of s.food){
    const v=sin(k*3.1+p.phase), y=p.y+v*3;
    if(p.sky){
      glow(p.x,y,41,'#ffff81fc');star(p.x,y,22+v*2,'#ff993c');star(p.x,y,15+v,'#fffcd1');
      star(p.x+14,y-14,6,'#fffeda');star(p.x-17,y+5,5,'#fffeda');
    }else{
      glow(p.x,y,25,'#ffc6359c');dot(p.x,y,9.3,'#f78a2d');dot(p.x,y-1.6,8.4,'#ffda51');dot(p.x-2,y-4,3.8,'#fff7c0');
    }
  }
  // A short dotted arc shows where releasing *now* would take Nacre.
  if(s.down&&!s.flight&&!s.over&&s.depth>40&&s.vy>=0) {
    const launch=Math.min(765,230+s.depth*2.35)*(1-.029*s.cargo);
    let z=s.y,vy=-launch*.68,air=false;
    for(let i=1;i<110;i++){
      vy=air?vy+1320/60:Math.max(-launch,vy-1010/60);
      z+=vy/60;
      if(!air&&z<=sea){z=sea;air=true;vy=-launch}
      const u=s.x+s.speed*i/60;
      if(air&&z>=sea)break;
      if(s.rocks.some(r=>!r.saved&&Math.abs(r.x-u)<r.w+9&&z+13>=top(r,u))){
        path([u-5,z-5,u+5,z+5]);line('#ff8053',4);
        path([u-5,z+5,u+5,z-5]);line('#ff8053',4);break;
      }
      if(i%4===0)dot(u,z,3.8,air?'#fffbd9df':'#8dfff0da');
    }
  }
  if(cue){
    c.save();c.font='900 30px "Pocket", sans-serif';c.textAlign='center';
    c.strokeStyle='#0b2249';c.lineWidth=7;c.strokeText(cue,142,s.y-63);
    c.fillStyle='#ffea8b';c.fillText(cue,142,s.y-63);c.restore();
  }
  for(const a of s.splashes){
    dot(a.x,a.y,4*(1-a.age/a.max),a.kind?'#fff99f':'#e0fffc');
  }
  let x=s.x,y=s.y;
  if(!quiet&&s.time===0)y+=sin(t*2.4)*6;
  if(s.trail.length>2){
    c.beginPath();c.moveTo(x,y);
    s.trail.forEach((p,i)=>c.lineTo(p.x,p.y+(48-i)*.16));
    for(let i=s.trail.length-1;i>=0;i--)c.lineTo(s.trail[i].x,s.trail[i].y-(48-i)*.16);
    paint(s.streak?'#fff2a770':'#d7fff845');
  }
  if(!quiet&&s.landing<.65){
    c.save();c.globalAlpha=1-s.landing/.65;
    c.beginPath();c.ellipse(x-s.landing*s.speed,sea+3,18+s.landing*142,3+s.landing*16,0,0,PI*2);line('#b8fff6',5);c.restore();
  }
  if(s.shield){
    c.beginPath();c.arc(x,y,67,0,PI*2);paint('#7bffe529');line('#affff9c4',2.4);
    glow(x,y,99,'#4efbff5e');
    for(let i=0;i<3;i++){const a=i*PI*2/3+k*1.6;star(x+67*cos(a),y+67*sin(a),8,'#fff9d6')}
  }
  if(s.saveAge<.62&&!quiet){
    c.save();c.globalAlpha=1-s.saveAge/.62;
    for(let i=0;i<14;i++){const a=i*PI/7,r=65+145*s.saveAge;star(x+cos(a)*r-s.saveAge*s.speed,y+sin(a)*r,11,'#ccfff4')}
    c.restore()
  }
  const pitch=Math.atan2(s.vy,s.speed+60)*.85;
  c.translate(x,y);c.rotate(pitch);
  const fl=sin(s.wings+(s.time===0?k*3:0))*13;
  let flex=s.down?Math.max(3,24-s.depth*.085):s.lift?39:23+fl;
  function tail(){
    c.beginPath();c.moveTo(-20,4);c.bezierCurveTo(-62,0,-94,32+fl,-131,6+fl*.87)
  }
  tail();line('#0f1a47',5);tail();line('#51d3de',1.8);
  c.beginPath();c.moveTo(-2,6);c.bezierCurveTo(-18,10,-32,-flex,-54,-23-flex*.7);c.bezierCurveTo(-19,-20-flex,0,-35,32,-1);paint('#132668');line('#56f1ed',2);
  c.beginPath();c.moveTo(-55,9);c.bezierCurveTo(-24,0,-27,-20,15,-18);
  c.bezierCurveTo(32,-18,42,-7,51,-17);c.bezierCurveTo(52,-8,45,-4,45,2);
  c.bezierCurveTo(51,9,38,19,16,19);c.bezierCurveTo(-7,21,-24,8,-55,9);
  paint(grad(-19,15,'#2fb9e5','#1849ab','#11163f'));line('#081437',3.3);
  const weight=s.cargo*1.54;
  c.beginPath();c.moveTo(-18,6);c.bezierCurveTo(3,12,30,7,46,3);c.bezierCurveTo(44,23+weight,9,29+weight,-18,6);
  paint(grad(4,21,'#fbfff4',s.cargo?'#ffcd49':'#79e5e9'));
  if(s.cargo)glow(14,15,21+s.cargo*4+(quiet?0:Math.max(0,14-s.collectAge*53)),'#ffd847c4');
  c.beginPath();c.moveTo(-19,-10);c.bezierCurveTo(-49,-14,-65,flex*.73,-77,23+flex);
  c.bezierCurveTo(-46,12+flex,1,25,11,-1);
  paint(grad(-10,30,'#287bd8','#162e80','#161843'));line('#0b235e',2);
  c.beginPath();c.moveTo(-76,23+flex);c.bezierCurveTo(-58,10+flex,-14,23,3,7);line('#44e2e4',3.2);
  for(let i=0;i<6;i++)dot(-6-i*8,2+flex*i*.108,(6-i)*.35+1.6,'#89f9f8');
  star(-10,-5,7,'#fffebe');dot(9,-10,2,'#b4ffff');
  dot(26,-4,8,'#0b1337',8.4);dot(27,-5,6.6,'#ffd17f');dot(28,-5,5,'#12123d');dot(29,-7,2.4,'#fff');
  for(let i=0;i<s.cargo;i++)dot(1+i*5,13+Math.sin((i+1)*.39)*(2+weight*.39),2.3,'#fffde3');
  c.restore();
  c.save();
  c.font='900 30px "Pocket", sans-serif';c.textAlign='center';c.lineJoin='round';
  for(let a of s.text){
    c.globalAlpha=Math.min(1,(.84-a.age)*4);
    c.strokeStyle='#151533';c.lineWidth=7;c.strokeText(a.label,a.x,a.y);c.fillStyle='#ffec94';c.fillText(a.label,a.x,a.y)
  }
  c.restore();
}
