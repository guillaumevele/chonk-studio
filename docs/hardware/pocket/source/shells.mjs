// Shell artwork for Pocket 01, shared by the designer page and the 3D view.
// Everything is drawn in millimetres on the 184 x 112 face, origin in the middle, y up.
// Only the ink is painted. Bare plastic stays transparent, so a clear shell stays clear.
export const FACE=[184,112]
const {sin,cos,PI,hypot,floor,abs}=Math
// French, English, and whether the art keeps its distance from the controls.
export const motifs=[
 ['Uni','Solid'],['Piste','Track',1],['Damier','Check',2],['Orbites','Orbits',1],
 ['Quadrillé','Graph paper',1],['Vagues','Waves'],['Rayures','Stripes',2],['Pixels','Pixels',1],
 ['Éclipse','Eclipse'],['Duo','Split'],['Chat','Cat'],['Relief','Contours',1],
 ['Étoiles','Stars',1],['Confettis','Confetti',1],['Sommets','Peaks'],['Écailles','Scales',1]
]
export const series=[['Classiques','Originals'],['Circuit','Race'],['Bonbon','Candy'],['Minuit','Night'],['Nature','Earth'],['Graphiques','Graphic'],['Translucides','Clear']]
// The game on each display, by position in the list below.
export const screens=[['race','Course','Race'],['village','Village','Village'],['reef','Récif','Reef'],['flight','Vol','Flight'],['city','Ville','City'],['tale','Conte','Tale'],['mist','Brume','Mist'],['moon','Lune','Moon'],['garden','Jardin','Garden'],['crossing','Traversée','Crossing']]
const shown='073240'+'040300'+'812519'+'765042'+'513589'+'496273'+'762812'
// front, frame, cross, lower cap, upper cap, mark, back, stands, ink
export const finishes=[
['Studio',0,'f0eadd 303136 343339 ff6421 343339 ff6421 f0eadd 323238 e35017'],
['Mono',0,'38383c 19191c ece6d6 f6e9cd ece6d6 f9762c 3e3d40 25252b e8ddc4'],
['Signal',0,'ffcc31 393235 201f24 25222a 25222a 18191a ffd447 373438 fff5d0'],
['Ultramarine',0,'345ada 21274b eae7de ff6129 e6e4dd ff6421 3653c8 2d304a ffe5aa'],
['Paprika',0,'ed4923 3b2727 27252a f8ddb0 28232c fff2cc f45822 372b2d ebd6bd'],
['Aluminium|Aluminum',0,'b5bbb8 2e3637 333634 313132 3b3937 e74625 949e99 252829 252829'],
['Le Mans',1,'f3e7d2 292733 252738 f07a2b 2b3146 db3121 282a36 282c3a 2b5a8c'],
['Monza',2,'c12221 282328 f5eee1 f7d640 f5eee1 ffcb34 b91a16 2a272b f2eadd'],
['Daytona',1,'ff752f 363239 222027 212027 f1e5c4 fff0cf 372f36 302a33 3a2f3a'],
['Alpine',14,'8fd0e6 1e3952 14304a ff6b23 f6f3e6 fe7020 165f9e 364351 1f5f8f'],
['Pit stop',6,'26262c 17171d f9e9c9 ff6921 f9edd4 ff6921 282735 17191b ff6721'],
['Sprint',9,'184d41 203133 efd2a1 fbba39 ebdbb7 fcdfad 335946 263233 d8a359'],
['Sakura',15,'f9d3d9 674454 57313f d64151 693b52 ef4262 f4c8cb 674454 e98ba0'],
['Berlingot|Gumdrop',13,'a9e2c4 235348 284d42 ee6470 26554b ff8a5c 76b48d 225549 3f8f74'],
['Lavande|Lavender',10,'b9acf0 463776 3b2b58 ffb7c9 6748ab 52429a a89ad8 514277 634fae'],
['Bubble',7,'ff9793 58255c 512044 ffebd6 4c224a e62e4b e96e86 55274b d84655'],
['Sorbet|Sherbet',5,'ffd9a0 7e363e 683340 fff1d8 704352 f05026 ffbd89 823841 f4775a'],
['Menthe|Mint',4,'b0e1e6 2e5273 20415b ff946a 23465e ff6730 97ced3 354761 589ba7'],
['Nébuleuse|Nebula',12,'252643 17172e d5c2ff ff905e d9cbff f8c450 41385d 191a2d b9b2ff'],
['Plasma',6,'332351 18182e e7dbff 5afde1 ddb6ff 69fce0 392566 251c38 aa5bec'],
['Terminal',4,'183433 132126 7dda94 9bff99 80e797 caf49b 182f32 1b2425 499465'],
['Sodium',8,'23222c 19161f f6e3c2 fff0cf f4e1b5 fdad32 1d1922 1f1b1b f55c23'],
['Radar',3,'22262b 171719 abee2b c1fa2d b4ef48 c6ff41 34373a 1c1e20 5f8f24'],
['Cobalt',7,'1535af 152967 dceaff ffed72 f5eeab ffd63a 2b377e 1b2856 4584ff'],
['Forêt|Forest',14,'b9c9a4 243631 23362c ffab42 fceecf ffc861 375b3c 21372a 2f5a41'],
['Sable|Sand',11,'e0c49d 624736 533b32 c65029 613e31 cc5525 d4ba96 674b37 b58a5e'],
['Lagune|Lagoon',5,'bfe6dc 133c45 14414b ffd367 fff3d2 ff8c5a 237879 153a40 197e81'],
['Rouquin|Ginger',10,'e8863f 4c3b39 3b2a2c ffc9b0 fff0cd 4a2620 d9763a 4f3832 b4501f'],
['Olivine|Olive',11,'a5aa7d 393a35 32301f ffcb68 34372b fed462 8c956d 3a382a 727950'],
['Glacier',3,'daedec 394960 28354d 3876cb 203053 3171be b4cce1 35425e 80b0d1'],
['Bauhaus',13,'f6efdb 303037 24242a e14731 1650bd f5ba24 e8debf 27292f 1650bd'],
['Bit',7,'f3eddd 44394c 2f2c39 e35834 2f2c39 fd6b28 f3eddd 333039 646da6'],
['Vortex',8,'582476 241838 f3ddfa ffca49 3ae6cd ffad41 391552 271b3d c14096'],
['Écran|Dot matrix',4,'ecf36d 282b3c 212231 282431 232238 2c2d3e d5ea74 2d2a37 8b943f'],
['Riviera',5,'efead8 215083 1c3557 f95331 fff6e2 fe5428 284979 203958 3b88be'],
['Quartz',2,'f5f2ee 363033 222126 fe5a22 323238 ff6327 e8e1de 302c2e 2f2c30'],
['Atomique|Atomic',0,'8a63d8 7a55c8 2c2540 3a2f58 3a2f58 f4d35e 8a63d8 31284a c9b3ff','clear'],
['Givre|Frost',12,'cfe6f2 b9d6e8 26384a 3f7fd0 26384a 3f7fd0 cfe6f2 33485c ffffff','clear'],
['Réglisse|Licorice',0,'4a4b55 3a3b44 f1ead9 ff6421 f1ead9 ff6421 4a4b55 26262c f1ead9','clear'],
['Pastèque|Watermelon',10,'ff6f7d 3fae76 23362c fff0d8 23362c 23362c 3fae76 1f3b2d c92f48','clear'],
['Citron vert|Lime',3,'b9e84a 98c936 25331a ff7a3c 25331a 25331a b9e84a 2a3a1d f8ffd8','clear'],
['Clémentine|Clementine',5,'ffb05c ff8f3a 3b2230 fff0d8 3b2230 e6432b ff9d47 452a2e f0592a','clear']
].map(([names,pattern,hex,material],id)=>({names:names.split('|'),pattern,id,screen:+shown[id],colors:hex.split(' '),...(material?{material}:{})}))

const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))
const blend=(a,b,t)=>{const p=rgb(a),q=rgb(b);return 'rgb('+p.map((v,i)=>Math.round(v+(q[i]-v)*t))+')'}
const chance=(a,b=0)=>{const v=sin(a*127.1+b*311.7)*43758.5453;return v-floor(v)}
const crossAt=[-75.8,0],capA=[74.2,-9.2],capB=[77.4,9.2]
const SPRITES={cat:['X.....X','XX...XX','XXXXXXX','X.XXX.X','XXXXXXX','.XX.XX.','..XXX..'],heart:['.XX.XX.','XXXXXXX','XXXXXXX','.XXXXX.','..XXX..','...X...'],
 star:['...X...','...X...','XXXXXXX','.XXXXX.','.XX.XX.','.X...X.'],ghost:['..XXX..','.XXXXX.','.X.X.X.','.XXXXX.','.XXXXX.','.X.X.X.']}

export function paintShell(g,S,{pattern,colors}){
 const [face,,,cap,,mark,,,ink]=colors,C='#'+ink,M='#'+mark,K='#'+cap,tone=t=>blend(face,ink,t)
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,FACE[0]*S,FACE[1]*S)
 g.setTransform(S,0,0,-S,FACE[0]/2*S,FACE[1]/2*S);g.lineCap=g.lineJoin='round'
 const disc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill()}
 const ring=(x,y,r,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,2*PI);g.stroke()}
 const line=(p,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
 const poly=(p,c)=>{g.fillStyle=c;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()}
 // Bare plastic: rubs the ink off.
 const bare=draw=>{g.save();g.globalCompositeOperation='destination-out';draw();g.restore()}
 const star=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<8;i++){const a=i*PI/4,q=i%2?r*.26:r;g[i?'lineTo':'moveTo'](x+q*sin(a),y+q*cos(a))}g.closePath();g.fill()}
 // A brush stroke with pointed ends.
 const lick=(x,y,u,v,w,c,bend=0)=>{const l=hypot(u-x,v-y),nx=-(v-y)/l,ny=(u-x)/l,mx=(x+u)/2+nx*bend,my=(y+v)/2+ny*bend
  g.fillStyle=c;g.beginPath();g.moveTo(x+nx*w/2,y+ny*w/2);g.quadraticCurveTo(mx+nx*w/2,my+ny*w/2,u,v);g.quadraticCurveTo(mx-nx*w/2,my-ny*w/2,x-nx*w/2,y-ny*w/2);g.closePath();g.fill()}

 if(pattern===1)[[7,C],[10.9,M],[14.8,K]].forEach(([d,c])=>{
  // Three lines follow the window and leave by the bottom.
  g.strokeStyle=c;g.lineWidth=2.9;g.beginPath();g.moveTo(-95,37+d);g.lineTo(50,37+d);g.arcTo(61+d,37+d,61+d,20,11+d);g.lineTo(61+d,-60);g.stroke()
 })
 if(pattern===2){
  for(const s of [1,-1])for(let j=0;j<2;j++)for(let i=0;i<24;i++)if((i+j)%2===(s>0?0:1)){g.fillStyle=C;g.fillRect(-92+i*184/24,s>0?56-7*(j+1):-56+7*j,184/24+.02,7.02)}
  for(const s of [1,-1])line([[-95,s*40.2],[95,s*40.2]],1.1,M)
 }
 if(pattern===3){
  for(const s of [-1,1]){
   g.save();g.beginPath();g.rect(s<0?-92:0,-56,92,112);g.clip()
   for(let i=0;i<17;i++)ring(s*75.8,0,20.5+i*5,i%4===1?1.5:.75,i%4===1?C:tone(.72))
   g.restore()
  }
  for(const [s,i,a,r,c] of [[-1,0,1.15,2.3,M],[-1,3,.72,3.2,K],[-1,1,-1.2,1.7,K],[1,0,1.95,1.7,K],[1,3,2.4,2.4,M],[1,2,-1.95,3.2,M]]){
   const x=s*75.8+(20.5+i*5)*cos(a),y=(20.5+i*5)*sin(a);bare(()=>disc(x,y,r+1.1,'#000'));disc(x,y,r,c)
  }
 }
 if(pattern===4){
  for(let i=-15;i<=15;i++)line([[i*6,-60],[i*6,60]],i%5?.3:.62,tone(i%5?.55:.8))
  for(let i=-9;i<=9;i++)line([[-95,i*6],[95,i*6]],i%5?.3:.62,tone(i%5?.55:.8))
  for(const [n,x,y,c] of [['cat',-76,25,M],['heart',77,29,K],['ghost',-76,-27,K],['star',76,-31,M],['heart',-24,47,M],['star',22,47,K],['cat',30,-47,K]]){
   const s=SPRITES[n],q=1.62,w=7*q,h=s.length*q
   bare(()=>g.fillRect(x-w/2-1.3,y-h/2-1.3,w+2.6,h+2.6));g.fillStyle=c
   s.forEach((row,j)=>[...row].forEach((b,i)=>{if(b==='X')g.fillRect(x-w/2+i*q,y+h/2-(j+1)*q,q+.03,q+.03)}))
  }
 }
 if(pattern===5){
  disc(63,46,13,M)
  ;[[13,.3,5,.052,0],[-3,.52,4.6,.06,1.7],[-19,.76,4.2,.068,3.2],[-36,1,3.4,.078,.6]].forEach(([h,t,a,f,p])=>{
   const top=x=>h+a*sin(x*f+p)+a*.35*sin(x*f*2.3+p*2),curve=[];for(let x=-94;x<=94;x+=1.5)curve.push([x,top(x)])
   poly([...curve,[94,-60],[-94,-60]],tone(t));bare(()=>line(curve.map(([x,y])=>[x,y-2.6]),.8,'#000'))
  })
  for(const [x,y,r] of [[-83,-26,1.5],[-79,-29.5,.9],[84,-28,1.3],[-20,-45.5,1.4],[-15.5,-48,.8],[26,-46,1.1]])bare(()=>disc(x,y,r,'#000'))
 }
 if(pattern===6)for(const s of [1,-1]){
  // Slanted bars above and below the window, thinning out along the way.
  g.save();g.beginPath();g.rect(-92,s>0?42.6:-56,184,13.4);g.clip()
  for(let i=0,x=-104;x<110;i++){
   const p=(x+104)/214,w=9.4*(1-p)**1.3+.7,X=s>0?x:-x-w
   poly([[X-9,s>0?40:-58],[X-9+w,s>0?40:-58],[X+9+w,s>0?58:-40],[X+9,s>0?58:-40]],i%5===3?M:C);x+=w+2.4+p*3.4
  }
  g.restore();line([[-95,s*40.6],[95,s*40.6]],1,M)
 }
 if(pattern===7)for(let i=0;i<62;i++)for(let j=0;j<38;j++){
  const x=-93+i*3,y=-57+j*3,d=Math.min(hypot(x-96,y+60)/112,hypot(x+100,y-62)/74),h=chance(i,j)
  if(h>d*1.18){const q=chance(j+7,i+3);g.fillStyle=q<.68?C:q<.8?tone(.5):q<.91?M:K;g.fillRect(x,y,3.03,3.03)}
 }
 if(pattern===8){
  disc(66,-42,43,C);ring(66,-42,48,1.2,C);ring(66,-42,52.5,.6,C)
  disc(-72,47,27,C);bare(()=>disc(-62,52,22,'#000'));disc(-44,47,3.4,M);disc(-34,51,1.5,K);disc(26,46,2.4,M)
 }
 if(pattern===9){
  const at=(d,w,c)=>poly([[d+26,-60],[d+26+w,-60],[d-26+w,60],[d-26,60]],c)
  at(40,120,C);at(33.4,3.4,M);at(29.6,1.6,K)
 }
 if(pattern===10){
  // Ears above the screen, a striped forehead, whiskers either side of the pixel nose.
  for(const s of [-1,1]){
   const ear=(k,c)=>{g.fillStyle=g.strokeStyle=c;g.lineWidth=2.4*k;g.beginPath();const P=[[s*(50-15*k),39.6],[s*(54+1*k),40+13*k],[s*(50+16*k),39.6]];P.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();g.stroke()}
   ear(1,C);ear(.5,K)
   for(const [y,l] of [[31,17],[24,12],[-20,11],[-27,17],[-34,14]])lick(s*93,y,s*(93-l),y-(y>0?2.6:-2.6),4.6,C,s*(y>0?-1:1))
   lick(s*13,-47.4,s*39,-41.8,1.15,C,s*1.3);lick(s*13,-50.5,s*41,-49.2,1.15,C);lick(s*13,-53.4,s*37,-54.8,1.15,C)
  }
  for(const [x,l] of [[-14,10],[-7,13.5],[0,16],[7,13.5],[14,10]])lick(x,57,x*.82,57-l,4.4,C)
 }
 if(pattern===11){
  const f=(x,y)=>sin(x*.045+1)+sin(y*.071-x*.02)+.7*sin(x*.031+y*.052+2)+.45*sin(x*.09-y*.06),q=1.5
  for(let L=-10;L<=10;L++){
   const v=L*.27;g.strokeStyle=L%4?tone(.7):C;g.lineWidth=L%4?.55:1.15;g.beginPath()
   for(let x=-93;x<93;x+=q)for(let y=-57;y<57;y+=q){
    const a=f(x,y)-v,b=f(x+q,y)-v,c=f(x+q,y+q)-v,d=f(x,y+q)-v,p=[]
    if(a*b<0)p.push([x+q*a/(a-b),y]);if(b*c<0)p.push([x+q,y+q*b/(b-c)]);if(d*c<0)p.push([x+q*d/(d-c),y+q]);if(a*d<0)p.push([x,y+q*a/(a-d)])
    if(p.length>1){g.moveTo(...p[0]);g.lineTo(...p[1])}
   }
   g.stroke()
  }
  // A summit flag and a dotted trail.
  for(let i=0;i<13;i++)disc(-88+i*5.2,44+4.5*sin(i*.6),.85,M)
  line([[-22,45],[-22,53]],.9,M);poly([[-22,53.4],[-14.5,51],[-22,48.6]],M)
 }
 if(pattern===12){
  for(let i=0;i<210;i++){const x=-92+184*chance(i,1),y=-56+112*chance(i,2),near=abs(y-x*.42-6)/42;if(chance(i,3)>near*.8)disc(x,y,.28+.5*chance(i,4),i%3?C:tone(.6))}
  for(const [P,c] of [[[[-88,24],[-79,31],[-70,27],[-66,38],[-52,46],[-38,42]],C],[[[24,47],[38,43],[51,49],[66,43],[70,30],[84,25]],C],[[[-88,-24],[-78,-31],[-69,-25],[-64,-39]],C],[[[67,-22],[79,-29],[86,-22]],C]]){
   line(P,.42,tone(.62));P.forEach(([x,y],i)=>{bare(()=>disc(x,y,1.9,'#000'));disc(x,y,i%2?.95:1.4,c)})
  }
  for(const [x,y,r,c] of [[-56,51,3.6,M],[83,38,4.4,M],[-85,-40,3.4,K],[14,-43,3,M],[-18,-49,2.2,K],[5,49,2.4,K],[-88,8,2.4,M],[88,-8,2.2,K]]){bare(()=>disc(x,y,r*.62,'#000'));star(x,y,r,c)}
 }
 if(pattern===13){
  const F='#'+colors[1],put=(x,y,a,draw)=>{g.save();g.translate(x,y);g.rotate(a);draw();g.restore()}
  const half=(x,y,r,a,c)=>put(x,y,a,()=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,PI);g.closePath();g.fill()})
  const wave=(x,y,a,c)=>put(x,y,a,()=>{g.strokeStyle=c;g.lineWidth=1.7;g.beginPath();for(let i=0;i<=30;i++){const u=-9+i*.6;g[i?'lineTo':'moveTo'](u,1.9*sin(u*1.05))}g.stroke()})
  const zig=(x,y,a,c)=>put(x,y,a,()=>line([[-7,-2],[-3.5,2],[0,-2],[3.5,2],[7,-2]],1.7,c))
  const tri=(x,y,r,a,c)=>put(x,y,a,()=>{const P=[0,1,2].map(i=>[r*sin(i*2*PI/3),r*cos(i*2*PI/3)]);g.strokeStyle=c;g.lineWidth=1.7;g.beginPath();P.forEach(([u,v],i)=>i?g.lineTo(u,v):g.moveTo(u,v));g.closePath();g.stroke()})
  const dots=(x,y,c)=>{for(let i=0;i<4;i++)for(let j=0;j<3;j++)disc(x+i*3.1,y+j*3.1,.75,c)}
  half(-70,31,5,.5,C);tri(-67.5,20,3.9,.3,M);wave(-79,20,.4,K);disc(-86,48,3.4,M);dots(-70,43,F);zig(-49,48,-.2,K);half(-32,43,6,PI+.2,M);ring(-15,48,3.4,1.7,C);wave(4,47,-.25,F);tri(20,48,4,1.1,K);disc(32,44,2.4,F);half(47,46,7.5,-.5,C);dots(58,44,M);zig(79,50,.5,F);half(70,35,5,2.3,M);ring(86,28,2.8,1.7,K);wave(73,24.5,.12,C)
  zig(-84,-19,.9,F);disc(-68,-20,3.1,K);half(-77,-30,5,-.9,M);tri(-67,-41,4.2,2,C);dots(-90,-52,K);wave(-34,-46,.3,C);disc(-20,-50,2.3,M);tri(18,-47,3.9,.5,F);half(33,-49,6,.3,K);ring(-8.5,-43.5,2.1,1.3,F);wave(70,-26,-.5,M);tri(85.5,-29,3.8,.8,C);half(70,-41,5.5,1.9,K);dots(76,-54,M)
 }
 if(pattern===14){
  disc(52,46.5,6.2,M)
  const peak=(x,b,h,w,c,snow)=>{
   poly([[x-w,b-90],[x-w,b],[x,b+h],[x+w,b],[x+w,b-90]],c)
   if(snow){const q=.34;poly([[x,b+h],[x+w*q,b+h*(1-q)],[x+w*.17,b+h*(1-q)+h*.09],[x+w*.05,b+h*(1-q)-h*.07],[x-w*.12,b+h*(1-q)+h*.08],[x-w*q,b+h*(1-q)]],snow)}
  }
  const snow=blend(face,'ffffff',.72),back=tone(.36),mid=tone(.68)
  for(const [x,h,w] of [[-92,58,34],[-60,46,30],[92,62,36],[62,48,30],[-20,20,34],[24,22,34]])peak(x,-26,h,w,back,snow)
  for(const [x,h,w] of [[-78,30,30],[-46,20,26],[80,33,32],[50,22,28],[0,14,40]])peak(x,-42,h,w,mid)
  const hill=x=>-44+3.4*sin(x*.05+1)+1.5*sin(x*.13);const H=[];for(let x=-94;x<=94;x+=2)H.push([x,hill(x)]);poly([...H,[94,-60],[-94,-60]],C)
  for(let i=0;i<27;i++){const x=-90+i*7+3*chance(i,8),y=hill(x)-1,h=5+4.5*chance(i,9);for(let k=0;k<3;k++)poly([[x-h*(.36-.08*k),y+h*.27*k],[x+h*(.36-.08*k),y+h*.27*k],[x,y+h*(.46+.27*k)]],C)}
 }
 if(pattern===15){
  const r=8.4
  for(let j=0;j<30;j++){const y=60-j*r*.5;for(let i=-12;i<=12;i++){const x=i*2*r+(j%2?r:0);bare(()=>disc(x,y,r,'#000'));for(const [q,w,t] of [[r-.45,.95,1],[r-2.7,.95,.8],[r-4.9,.95,.6]])ring(x,y,q,w,tone(t));if((i*7+j*5)%23===0)disc(x,y+r-2.5,1.5,M)}}
 }

 const quiet=motifs[pattern][2]
 if(quiet){
  // The controls sit on bare plastic, whatever runs behind them.
  bare(()=>{
   g.strokeStyle=g.fillStyle='#000'
   line([[-7,-51],[7,-51]],10,'#000')
   if(quiet>1)return
   line([[crossAt[0]-7,0],[crossAt[0]+7,0]],13.2,'#000');line([[crossAt[0],-7],[crossAt[0],7]],13.2,'#000')
   disc(...capA,10,'#000');disc(...capB,10,'#000');line([capA,capB],12,'#000')
   for(const x of [-81,81])for(const y of [-40,40])disc(x,y,5,'#000')
  })
 }
 g.setTransform(1,0,0,1,0,0)
}

// Pattern in one hexadecimal digit, nine colours, c for a clear shell, then the game on screen.
export const packShell=v=>v.pattern.toString(16)+v.colors.join('')+(v.material==='clear'?'c':'')
export const linkShell=v=>packShell(v)+(v.screen?'-'+v.screen:'')
export function unpackShell(code){
 const [,pattern,colors,clear,screen]=/^([0-9a-f])([0-9a-f]{54})(c?)(?:-([0-9]))?$/i.exec(code)??[]
 if(!colors)return null
 return {model:'Pocket 01',version:1,pattern:parseInt(pattern,16),colors:colors.toLowerCase().match(/.{6}/g),...(clear?{material:'clear'}:{}),...(screen?{screen:+screen}:{})}
}
