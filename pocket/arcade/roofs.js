import {fox} from './fox.js';

// Draw in world space for roof contact, slower parallax for the two city layers.
const {sin,cos,PI,max,min,abs,floor}=Math;
const gold='#ffc552',light='#fff5bf',ink='#21193d',red='#f34149',mint='#64ffda';
const mod=(a,b)=>a-b*floor(a/b);
const noise=n=>mod(sin(n*84.537)*32541,1);
const pillars=['#6b466a','#604673','#533963','#784663'];
const cards=new Map();
export function drawPost(c,s,time,quiet,a){
 const t=quiet?0:time, night=s.night,scroll=quiet&&s.phase==='rest'?s.to:s.scroll;
 const pan=scroll*.094;
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()};
 function glow(x,y,r,tint){
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,tint);g.addColorStop(1,tint.slice(0,7)+'00');
   rect(x-r,y-r,2*r,2*r,g)
 }
 function gradient(y,end,...list){
   const g=c.createLinearGradient(0,y,0,end);
   list.forEach((v,i)=>g.addColorStop(i/(list.length-1),v));
   return g
 }
 function shape(points,color,stroke,w=1){
   c.beginPath();c.moveTo(points[0],points[1]);
   for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
   if(color){c.closePath();c.fillStyle=color;c.fill()}
   if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
 }
 const line=(xy,color,w=2)=>shape(xy,null,color,w);
 function path(d,col,stroke,width=1){
   let p=cards.get(d);if(!p){p=new Path2D(d);cards.set(d,p)}
   if(col){c.fillStyle=col;c.fill(p)}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
 }
 function sparkle(x,y,r,tint=light){
   c.save();c.translate(x,y);c.scale(r,r);
   path('M0 -1Q.1 -.13 .76 0Q.1 .13 0 1Q-.1 .13 -.76 0Q-.1 -.13 0 -1',tint);
   c.restore()
 }
 function envelope(x,y,k=1,angle=0){
   c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);
   rect(-21,-14,42,29,ink);rect(-18,-11,36,23,'#fff6ce');
   line([-17,11,0,-2,17,11],'#e8aa64',2);
   shape([-18,-10,0,4,18,-10],light,'#d48c45',2);
   dot(0,3,4,'#e73541');dot(-1,2,1.3,'#ffb264');
   c.restore()
 }
 c.save();c.lineJoin='round';c.lineCap='round';
 rect(0,0,800,600,gradient(0,370,'#282364','#8d5198','#fb8191','#ffd296'));
 c.globalAlpha=night;rect(0,0,800,600,gradient(0,360,'#0e144d','#203879','#634587','#e17c8f'));c.globalAlpha=1;
 for(let i=0;i<78;i++){
   const x=mod(noise(3*i+2)*810-pan*.14,810),y=8+noise(i*3+1)*209;
   c.globalAlpha=.6+.32*sin(1.7*t+i);
   if(i%11===0)sparkle(x,y,4+noise(i)*5);else dot(x,y,noise(i)+.5,'#fff0c8')
 }
 c.globalAlpha=1;
 // Lanterns appear above the river after the first handful of deliveries.
 const dusk=min(1,max(0,(night-.21)*4));
 for(let i=0;i<13;i++){
   const h=noise(i+1.93),x=mod(i*135-pan*.54+8*sin(i+t),930)-70;
   const y=mod(h*600-t*(7+h*4),410)-66;
   c.globalAlpha=dusk*(.45+.4*h);
   glow(x,y,44,'#ffa452b8');
   c.save();c.translate(x,y);const k=.4+h*.9;c.scale(k,k);
   path('M-7 11L-11 -6Q-10 -14 0 -13Q12 -14 11 -6L7 11Z',gradient(-12,10,'#ffc075','#ff7462','#ffda7c'));
   rect(-6,10,12,2,'#95415a');dot(0,7,3,light);c.restore();
 }
 c.globalAlpha=1;
 const mx=592-68*sin(pan*.002),my=115-22*night;
 glow(mx,my,199,'#ffca7e99');glow(mx,my,88,'#ffdeb37f');
 dot(mx,my,59,'#ffddac');dot(mx,my-2,57,'#fff4c4');
 for(const [x,y,r] of [[11,-23,10],[28,-11,5],[-31,18,6],[-20,23,11]])dot(mx+x,my+y,r,'#ffd9a773');
 for(let i=0;i<7;i++){
   c.save();c.translate(mod(154*i+42-pan*.38+t*3,1110)-120,84+(i*59)%157);
   const v=.48+noise(i+9)*.58;c.scale(v,v);
   path('M-110 8Q-84 6 -52 1Q-33 -23 -5 -12C8 -44 51 -36 66 -10L90 -5L146 7L120 10Z','#ffa9ab88');
   path('M-106 9L125 7L105 12L-48 12Z','#ffd4b5aa');c.restore()
 }
 // A flock crosses the moon. A second skyline emerges across the water.
 for(let i=0;i<5;i++){
   const x=mod(80+t*22-pan*.22,1100)-115+i*30,y=108+abs(i-2)*13+4*sin(t+i);
   const v=sin(t*5-i*2)*4;
   line([x-9,y+v,x-3,y,x,y+3,x+4,y,x+10,y+v],'#4b345e',2.4)
 }
 if(dusk>0){
   c.save();c.globalAlpha=dusk;c.translate(mod(915-pan,1180)-100,293);
   path('M-66 16L-32 -50L-25 -99L-19 -100L-17 -126L18 -126L25 -99L32 -50L67 16Z','#482d61');
   for(let j=0;j<3;j++){
     let h=-51-j*34,u=64-j*9;
     shape([-u,h,-u-14,h-9,-36,h-9,0,h-42,36,h-9,u+14,h-9,u,h],ink);
     rect(-u,h,u*2,4,'#de8290');
     for(let k=-2;k<3;k++)rect(k*9-3,h+7,6,12,'#ffc781')
   }
   rect(-2,-190,4,43,ink);dot(0,-191,4,gold);
   c.restore()
 }
 // The hilltop observatory and its mechanical clock.
 const tower=mod(343-pan+230,1120)-230;
 c.save();c.translate(tower,286);
 path('M-98 77L-81 19L-65 14L-55 -4H57L68 16L90 20L116 80Z','#74467b');
 for(const sign of [-1,1]){
   c.save();c.scale(sign,1);
   rect(34,-47,27,84,'#614072');rect(38,-69,19,23,'#754573');
   shape([32,-68,48,-117,63,-68],'#4b3669');rect(46,-129,3,19,'#593873');
   dot(47,-130,3,gold);rect(43,-62,9,13,'#ffb085');
   c.restore()
 }
 rect(-29,-88,58,118,'#523768');
 path('M-40 -81Q-38 -109 -10 -126L0 -156L10 -126Q38 -109 40 -81Z','#3c3062');
 rect(-38,-86,76,6,'#ff997e');rect(-33,-78,66,8,'#362754');
 for(let i=-1;i<2;i++)rect(i*15-3,-20,6,36,'#ffac80');
 dot(0,-47,21,ink);dot(0,-47,17,'#ffcf84');dot(0,-47,14,'#ffedb9');
 line([-7,-55,0,-47,11*sin(t*.4),-47-11*cos(t*.4)],'#904067',3);
 c.restore();
 for(let layer=0;layer<2;layer++){
   const slide=scroll*(.17+.12*layer),size=layer?93:64;
   for(let i=floor(slide/size)-1;i<(slide+870)/size;i++){
     const x=i*size-slide,y=304+layer*81-92*noise(i+layer*54);
     const color=layer?'#3e305e':'#654273';
     rect(x,y,size+1,600-y,color);
     shape([x-3,y,x+12,y-17,x+size-17,y-17,x+size+3,y],color);
     rect(x+12,y-29,8,22,color);
     for(let j=0;j<4;j++)for(let k=0;k<6;k++){
       if(noise(i*36+j*7+k)>.54)rect(x+7+j*size/4,y+12+k*23,6,10,layer?'#fa9b75':'#ffb487')
     }
   }
 }
 rect(0,386,800,214,gradient(386,600,'#35265500','#211d50','#171639'));
 const trainX=mod(t*54-scroll*.27,1220)-285;
 rect(0,464,800,8,'#171635');rect(0,471,800,3,'#ac5570');
 for(let i=0;i<3;i++){
   let x=trainX+91*i;
   rect(x,441,88,22,'#cd565f');rect(x+2,439,84,5,'#522b58');
   for(let j=0;j<6;j++)rect(x+5+j*13,446,9,9,'#ffda84')
 }
 for(let i=0;i<7;i++)rect(i*156-mod(scroll*.27,156),472,17,130,'#171635');
 // A cable car of bunting recedes behind the roofs.
 c.beginPath();c.moveTo(0,353);c.quadraticCurveTo(395,541,800,361);c.strokeStyle='#201943';c.lineWidth=3;c.stroke();
 for(let i=0;i<19;i++){
   let f=(i+.58)/19,x=800*f,y=353+376*f*(1-f)+8*f*f;
   dot(x,y+5,4,i%2?gold:'#ff767c');glow(x,y+5,16,'#ffc25288')
 }
 function roof(r){
   if(!r)return;
   const x=r.x-scroll-r.w/2,y=r.y,w=r.w;
   if(x+w<-8||x>808)return;
   const active=r===s.current,first=r.n===0;
   c.save();c.translate(x,y);
   const received=r.sent&&(!active||quiet||s.age>=24);
   if(r.airship){
     c.save();c.translate(w/2,0);
     const half=w*.5;
     shape([-half+8,54,-half-38,17,-half-29,66,-half-33,103,-half+12,82],'#d14356',ink,4);
     c.beginPath();c.ellipse(0,59,half+8,53,0,0,PI*2);
     c.fillStyle=gradient(6,112,'#ffeeb8','#ffca78','#e77650','#9f3e61');c.fill();
     c.strokeStyle=ink;c.lineWidth=5;c.stroke();
     c.save();c.clip();
     for(const side of [-1,1]){
       c.save();c.scale(side,1);
       path('M7 3Q69 53 9 113L43 110Q94 63 42 5Z','#e84255');
       path('M46 2Q110 54 46 122L70 106Q135 49 67 5Z','#e84255');c.restore()
     }
     rect(-half-10,52,w+30,9,'#ffecad');
     rect(-half-10,61,w+30,3,'#932e54');c.restore();
     line([-45,93,-33,130,33,130,45,93],ink,5);
     path('M-42 121H42L34 151L18 157H-23L-36 150Z','#944166',ink,5);
     rect(-42,119,84,7,gold);
     for(const i of [-1,0,1]){dot(i*21,139,8,ink);dot(i*21,139,5,received?light:'#78d6e0')}
     c.save();c.translate(-49,132);
     rect(-7,-4,15,7,ink);
     c.scale(1,quiet?1:cos(t*14));
     path('M0 0Q-12 -26 0 -29Q10 -23 0 0Q12 26 0 29Q-10 23 0 0Z',light,ink,3);c.restore();
     dot(0,56,28,ink);dot(0,56,23,received?mint:'#5d4074');
     if(received)envelope(0,56,.85,.08);
     else{
       for(const i of [-1,1]){dot(i*9,54,10,light);dot(i*9,55,5,ink)}
       shape([-5,64,5,64,0,71],gold);
     }
     rect(-half,-7,w,14,ink);rect(-half,-6,w,6,gold);
     for(let i=0;i<8;i++)rect(-half+i*w/8+2,2,w/8-5,4,'#a04544');
     c.restore();c.restore();return
   }
   const wall=pillars[r.n%4];
   rect(4,17,w-8,600-y,wall);
   rect(4,37,w*.19,550,'#ca6e794f');
   rect(w-22,17,18,585,'#361d49');
   rect(4,46,w-8,16,'#271b434b');
   for(let i=0;i<3;i++){
     const h=78+i*91;
     if(h+y>612)break;
     rect(5,h+57,w-10,5,'#321f45');
     for(let k=0;k<3;k++){
       const u=(k+.5)*w/3,lit=(active&&(first||r.sent))||noise(k+r.n*38+i*5)>.49;
       if(lit)glow(u,h+23,42,active?'#ffcd5885':'#e886465e');
       rect(u-18,h-4,36,54,ink);rect(u-20,h-6,40,5,'#b67379');
       rect(u-14,h,28,44,lit?gradient(h,h+43,'#fff0b4','#ff934b'):'#3f3264');
       rect(u-1.6,h,3,44,'#542b50');rect(u-14,h+14,28,3,'#542b50');
       rect(u-20,h+45,40,5,ink);
       if((r.n+i)%2){rect(u-22,h+32,44,3,ink);for(let j=-2;j<3;j++)rect(u+j*9,h+32,2,13,ink)}
     }
   }
   // The letter goes to an actual household in the new building.
   if(!first){
     const happy=received,shine=happy&&active&&!quiet?Math.max(0,1-(s.age-24)/28):0;
     const u=w/2,v=98,pet=r.toCat?2:r.n%3,fur=['#f9b876','#f7e7cd','#949dd9'][pet];
     c.save();c.translate(u,v);
     path('M-29 31V-7Q-29 -39 0 -39Q29 -39 29 -7V31Z',ink);
     path('M-24 26V-8Q-24 -33 0 -33Q24 -33 24 -8V26Z',happy?'#ffd27d':'#5e4275');
     if(happy)glow(0,-5,57,'#ffb34a89');
     c.save();c.translate(0,shine*6+(happy?-1:6));
     for(const side of [-1,1]){
       c.save();c.scale(side,1);
       if(pet===0)dot(14,-7,7,fur);
       else if(pet===1){
         path('M5 -4Q4 -29 14 -29Q21 -29 14 -4Z',fur,ink,2);
         line([11,-9,13,-23],'#fda297',3)
       }else shape([4,-6,16,-14,17,5],fur,ink,2);
       c.restore()
     }
     dot(0,5,19,ink);dot(0,5,17,fur);
     for(const side of [-1,1]){
       const x=side*7;
       if(happy)line([x-3,4,x,1,x+3,4],ink,2.4);
       else dot(x,3,2.25,ink);
       dot(11*side,8,2.5,'#ef807a')
     }
     dot(0,7,2.5,ink);
     if(happy)envelope(0,18,.62,.06);
     c.restore();
     rect(-31,24,62,8,ink);rect(-32,22,64,5,'#cb7980');
     if(happy&&active&&s.age<70&&!quiet){
       c.translate(25,-12-s.age*.45);
       path('M0 5C-21 -10 -6 -16 0 -8C8 -16 19 -9 0 5Z','#ff525a',light,1.8)
     }
     c.restore()
   }
   rect(0,0,w,10,'#191537');
   shape([4,8,w-5,8,w+1,46,-2,46],'#253255');
   for(let i=0;i<3;i++){
     for(let j=0;j<w/17-1;j++){
       rect(6+j*17+i%2*4,11+i*11,14,7,i%2?'#3e4772':'#4c5380')
     }
   }
   rect(-2,43,w+4,6,ink);rect(0,49,w,4,'#99637a');
   if(r.n>0&&r.n%3===0){
     for(let i=0;i<9;i++){
       const u=w*(i+.5)/9;rect(u-w/18,43,w/9+1,9,i%2?'#f57868':'#ffce98');
       dot(u,52,w/18,i%2?'#e84e62':'#ffce98')
     }
   }
   rect(-2,-2,w+4,7,'#27193c');rect(0,-4,w,5,active?'#ffd793':'#ffa07c');
   if(first){
     rect(19,-44,23,42,'#712f50');rect(15,-51,31,9,'#3a2543');
     for(let j=0;j<5;j++){
       const d=mod(t*.4+j*.2,1);dot(30+18*d,-57-65*d,5+8*d,'#ffd0b535')
     }
   }
   c.restore()
 }
 roof(s.previous);roof(s.current);roof(s.next);
 if(s.phase!=='rest'||s.pan>.42){
   const x=a.box-scroll,y=s.next.y;
   glow(x,y-12,80,'#ffbb36a8');rect(x-a.radius,y-5,2*a.radius,8,light);
   for(const dir of [-1,1]){rect(x+dir*a.radius-3,y-14,6,14,gold);dot(x+dir*a.radius,y-16,4,light)}
   const lift=sin(3*t)*4;
   dot(x,y-40+lift,24,'#7f3549');dot(x,y-40+lift,21,red);
   envelope(x,y-41+lift,.79,-.08);
   sparkle(x+25,y-56+lift,8);
 }
 const px=s.x-scroll,py=s.y;
 if(s.phase==='wait'){
   if(!s.hold){
     // Two tiny chevrons, leaving the skyline and the target visible.
     for(let i=0;i<2;i++){
       let x=px+72+i*16+sin(t*3)*4,y=py-48;
       line([x-5,y-7,x+2,y,x-5,y+7],ink,7);line([x-5,y-7,x+2,y,x-5,y+7],light,3)
     }
   }else{
     const color=a.exact?gold:a.safe?mint:'#fff4dc',dx=a.dest-s.x;
     for(let j=2;j<=18;j++){
       const f=j/18,x=px+dx*f,y=s.y+(s.next.y-s.y)*f-4*155*f*(1-f);
       dot(x,y,4.7,ink);dot(x,y,3.2,color)
     }
     const x=a.dest-scroll,y=s.next.y;
     dot(x,y,12,ink);dot(x,y,8,color);
     if(a.exact)sparkle(x,y-20,13)
   }
 }
 if(s.phase==='fly'){
   for(let i=1;i<=8;i++){
     const f=s.elapsed/43-i*.022;if(f<0)break;
     const g=s.jump.glide?max(0,2*f-1):0;
     const x=s.jump.x+(s.jump.dest-s.jump.x)*f-scroll+(s.next.x-s.jump.dest)*g*g*(3-2*g);
     const y=s.jump.y+(s.next.y-s.jump.y)*f-4*155*f*(1-f)-26;
     dot(x,y,(9-i)*.95,'#fff0ad8a')
   }
   if(s.jump.glide){
     c.save();c.translate(px,py-2);
     path('M-54 -6L58 -2L-30 20L-18 6Z',light,ink,3);line([-30,18,-3,3,47,-2],'#f4b154',3);c.restore()
   }
 }
 if(s.phase==='wait'||s.phase==='rest'){
   c.save();c.translate(px,py);c.scale(1,.16);dot(0,0,40,'#1c102cc7');c.restore()
 }
 // Keep the charged pose on the release frame. The simulation clears charge
 // at launch but retains the actual aiming ticks until the next roof.
 const flying=s.phase==='fly',resting=s.phase==='rest';
 const ramp=n=>{const u=max(0,min(1,n));return u*u*(3-2*u)};
 const leap=flying?ramp(s.elapsed/7):0;
 const landing=flying&&(s.jump.safe||s.jump.glide)?ramp((43-s.elapsed)/8):1;
 const air=s.phase==='fall'?1:leap*landing;
 const crouch=ramp(s.hold/18)*.34+.66*(flying?(s.jump.dest-s.jump.x-104)/474:s.charge);
 const press=resting&&!quiet?ramp(s.age/4)*(1-ramp((s.age-4)/9)):0;
 const rebound=resting&&!quiet?ramp((s.age-5)/8)*(1-ramp((s.age-13)/9)):0;
 fox(c,{x:px,y:py,t,charge:s.phase==='wait'?crouch:flying?crouch*(1-leap):0,
   air,landing:press,rebound,vy:s.vy,quiet,cheer:s.effect==='letter'?rebound:0});
 if(resting&&s.current.sent&&!quiet&&s.age>=4&&s.age<24){
   // Slip out of the satchel, then meet the recipient as the window lights up.
   const u=(s.age-4)/20,f=ramp(u),arc=sin(u*PI);
   const dx=s.current.x-s.x,dy=s.current.airship?56:121;
   const scale=s.current.airship?.85:.62;
   envelope(px-8+(dx+8)*f-26*arc,py-16+(dy+16)*f,
     (.43+(scale-.43)*f+.39*arc)*ramp(u*4),-.62*arc)
 }
 if(s.phase==='rest'&&s.effect){
   const f=s.age/34,m=s.effect==='letter';
   if(!quiet)for(let i=0;i<(m?18:8);i++){
     const u=i*2.39,l=f*(50+noise(i)*55);
     sparkle(px+cos(u)*l,py-16+sin(u)*l-50*f,max(0,6-f*6),m?light:mint)
   }
   c.font='900 30px Pocket,system-ui';c.textAlign='center';c.lineWidth=6;c.strokeStyle=ink;c.fillStyle=m?light:mint;
   const msg=s.effect==='plane'?(s.en?'Saved':'Sauvé'):(m?(s.en?'Stamp  +':'Timbre  +')+s.gain:'+'+s.gain);
   const y=py-91-(quiet?0:f*40);
   c.strokeText(msg,px,y);c.fillText(msg,px,y)
 }
 c.restore()
}
