// Serialized with the cartridge, its workshop, the gallery and the proof renderer.
// All marks are opaque integer pixels. The two nearest ramps share one key light.
export function livingWorld(w,kind,seed,plan){
  const ramps={
    // Zenith, haze, dusk, twilight / three pairs of shadow and sun / ink, bark, leaf, rim, gold, snow.
    dawn:'388bae ffd497 e86f63 522b62  d69a79 f1be92  a76162 e58b6a  482747 c65f4c  241b38 783453 fa8760 ffae65 ffd66c fff6da',
    polar:'317b9c bcf0eb 6775b4 252958  8cb7d7 a6d6e0  4e78aa 83b6d2  172c58 589cc8  10172f 32476d 41b5be 85f4dc ffce80 f2fff9',
    night:'5164a8 f99892 5b3e8b 17173b  b57e9e d598ab  694677 ad7097  281d50 82559a  13132c 4e3067 da597f 75efdb ffbd63 fff3d8',
    violet:'5768b8 f0a3ce 904f97 30265e  b890c6 d1aad9  785799 b681cb  392254 9765b7  211633 553069 d466ab f09abc ffd26b fff3e1',
    mint:'3d9baf d5faca 48878d 1c354e  8cc5b9 b7dfc2  4d908f 78c4ad  154751 4aa994  122337 315765 71b579 a6ed96 ffc46a fffad7',
    ember:'ad4263 ffb277 98365a 391b40  d68774 f69e82  96445e d9745a  491d3a ba5042  241732 723450 ff7446 ffa457 ffd078 fff1c7'
  }
  const directed=plan&&plan.sky===w.sky
  const palette=directed?plan.palette:ramps[w.sky].split(/ +/).map(c=>'#'+c)
  const [day,haze,dusk,night,far,glow,mid,ridge,shade,sun,ink,bark,leaf,rim,gold,white]=palette
  for(const ch of w.name+kind)seed=Math.imul(seed^ch.codePointAt(0),16777619)>>>0
  const hash=n=>{let h=Math.imul(n^seed,0x45d9f3b);return (h^(h>>>16))>>>0}
  const mod=(a,n)=>(a%n+n)%n, wave=(t,p,phase=0)=>Math.sin(Math.PI*2*(t+phase)/p)
  const words=w.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  const motif=w.motif||(/theiere|tea ?pot|tea ?house/.test(words)?'teapot':
    /nenuphar|water ?lil|lotus|lily ?(?:pad|pond)/.test(words)?'lilies':
    /\blune\b|\bmoon(?:light|rise|lit)?\b/.test(words)?'moonrise':
    /\b(brume\w*|brouillard|mist\w*|fog\w*)\b/.test(words)?'mist':
    /\b(corail|coraux|recifs?|reefs?|coral)\b/.test(words)?'reef':null)
  const mist=motif==='mist',reef=motif==='reef'
  const sea=reef||!motif&&['whale','jelly','manta'].includes(kind)
  const city=!motif&&['towers','clocks','city'].includes(w.near)
  const snowy=w.sky==='polar'&&!sea&&!mist
  const railway=!motif&&kind==='kite',neon=!motif&&kind==='pulse',lava=!motif&&kind==='volcano'
  const terrain=motif||(sea?'reef':railway?'rail':neon?'pier':lava?'vent':snowy?'frost':city?'roof':'grove')
  const planes=[[far,glow],[mid,ridge],[shade,sun]]
  const periods=[151+hash(0)%40,239+hash(1)%43,317+hash(2)%72,433+hash(3)%93]
  const phase=periods.map((period,i)=>hash(9+i)%period)
  // Boughs are measured root to tip. Exclude every steep segment from deposition.
  const taper=[6,4,3,2,1]
  function cap(dx,dy,age){
    if(!dx||Math.abs(dy)*2>Math.abs(dx))return 0
    return 1+Math.floor(Math.min(1,Math.max(0,age))*(snowy?3:1))
  }
  function gaze(t,x,hero){
    const cycle=mod(t+phase[1],periods[1]),d=hero-x
    return {hide:Math.abs(d)<12?10:Math.max(0,Math.min(10,Math.floor((23-Math.abs(cycle-31))/1.7))),
      look:Math.sign(d),blink:mod(t+phase[3],periods[3])<10}
  }
  const depth=[8,4,2]
  const wind=t=>.74*wave(t,periods[2],phase[0])+.26*wave(t,periods[0],phase[2])
  const tile=(t,i)=>mod(Math.floor(t/6)+(hash(i+997)>>>5),4)
  // Geometry is shared by the roof mask and the city painter. A drop
  // stops at the first silhouette in its column, including the landmark.
  function building(z,i,cam){
    const step=[19,29,39][z],h=hash(i+z*131)
    return {h,x:i*step-Math.floor(cam/depth[z]),y:51+z*20+h%19-8,width:step-2-h%5}
  }
  function roof(x,cam){
    let top=144
    if(city&&!sea)for(let z=0;z<3;z++){
      const i=Math.floor((x+Math.floor(cam/depth[z]))/[19,29,39][z])
      const b=building(z,i,cam),dx=x-b.x
      if(dx>=b.width)continue
      const lift=dx===6&&b.h%3===0?12:dx>=4&&dx<b.width-3?4:0
      top=Math.min(top,b.y-lift)
    }
    if(w.landmark){
      const offset=113-Math.floor(cam/3.5)%192
      const u=Math.floor(mod(x-offset+96,192)/2)-48+Math.floor(w.landmark[0].length/2)
      const row=w.landmark.findIndex(r=>r[u]&&r[u]!=='.')
      if(row>=0)top=Math.min(top,80+2*(row-w.landmark.length))
    }
    return top
  }
  function weather(rect,t,cam,front){
    if(w.biome)return
    const n=front?8:17
    for(let i=0;i<n;i++){
      const h=hash(i+(front?113:67)),p=periods[2]+h%89
      const x=mod(h%173+Math.floor(wind(t)*(front?10:6)+wave(t,p,i*31)*1.5-cam*(front?.94:.28)),170)-5
      const v=mod((h>>9)+Math.floor(t*(front?1.5:1)*115/p),121)
      const y=sea?125-v:12+v
      if(sea&&front&&i%2===0){
        rect(x+1,y,2,1,rim);rect(x,y+1,1,2,glow);rect(x+1,y+3,2,1,glow);rect(x+3,y+1,1,2,white)
      }else if(!snowy&&!sea&&city){
        const h=Math.min(front?5:3,roof(x,cam)-y)
        if(h>0)rect(x,y,1,h,front?rim:glow)
      }else{
        rect(x,y,front?2:1,front&&snowy?2:1,front?(snowy?white:gold):glow)
      }
    }
  }
  function inland(rect,t,cam,age){
    const sky=[night,dusk,day,haze],shift=Math.floor(age*52)+(directed?{daybreak:-12,moon:22,sunset:12}[plan.light]:0)
    // Sliding belts and a sparse ordered edge, never alpha blending.
    rect(0,0,160,144,night)
    for(let i=1;i<=3;i++){
      const y=(i-2)*24+shift+10
      rect(0,y,160,144,sky[i])
      for(let x=0;x<160;x+=4){
        rect(x,y-2,1,1,sky[i]);rect(x+2,y,1,1,sky[i-1])
      }
    }
    const cx=134-Math.floor(age*21),cy=31+Math.floor(age*29)+(directed&&plan.light==='sunset'?12:0)
    if(motif!=='moonrise')for(let j=-14;j<=14;j++){
      const r=Math.floor(Math.sqrt(196-j*j))
      if(w.far==='sun'&&j>3&&j%3===0)continue
      const cut=w.far==='moon'?Math.floor(Math.sqrt(Math.max(0,144-(j+3)**2))):0
      const start=Math.max(-r,cut?cut-6:-r)
      rect(cx+start,cy+j,r-start+1,1,j<2?white:gold)
    }
    if(motif!=='moonrise'&&w.far==='planets')for(let j=-24;j<=24;j++)rect(cx+j,cy+4-j*.33,1,2,rim)
    if(w.far==='gears')for(let j=0;j<12;j++){
      const a=t/131+j*Math.PI/6
      rect(cx+15*Math.cos(a)-1,cy+15*Math.sin(a)-1,3,3,gold)
    }
    for(let i=0;i<24;i++){
      const h=hash(i+89),x=mod(h-Math.floor(cam/13),160),y=14+(h>>>10)%45
      const bright=mod(t+i*29,periods[0])<8
      rect(x,y,1,1,bright?white:glow)
      if(bright){rect(x-1,y,3,1,white);rect(x,y-1,1,3,white)}
    }
    if(w.far==='aurora'||sea){
      for(let x=0;x<160;x+=2){
        const y=36+wave(t,periods[2],x*3)*6+wave(t,periods[0],x)*4
        if(sea){if(x%20<6)rect(x,y,2,1,rim)}
        else{rect(x,y,2,1,rim);if(x%6===0)rect(x,y-4-x%5,1,4+x%5,glow)}
      }
    }else{
      for(let j=0;j<5;j++){
        const x=mod(hash(j)%215-cam/8+wind(t)*6+t/(23+j),215)-42,y=23+j*7
        rect(x,y,30,1,glow);rect(x+6,y-2,16,2,glow);rect(x+12,y-4,6,2,glow);rect(x+34,y,5,1,glow)
      }
    }
    rect(0,104,160,40,shade)
    for(let i=0;i<19;i++){
      const n=hash(i+55)
      rect((n>>>7)%160,112+n%32,n%22+5,1,sea?mid:bark)
    }
    // Three progressively darker, higher contrast planes. All lit faces look right.
    for(let z=0;z<3;z++){
      const [shadow,lit]=planes[z],step=[19,29,39][z],offset=Math.floor(cam/depth[z])
      for(let i=Math.floor(offset/step)-1;i*step-offset<185;i++){
        const {h,x,y,width}=building(z,i,cam)
        const base=128
        if(sea&&z!==1){
          // Recessed grottoes. Wave-cut shoulders shade the floor below.
          const radius=Math.floor(step*.65)
          for(let u=-radius;u<=radius;u++){
            const rise=Math.floor((u/radius)**2*(9+z*6))
            rect(x+u,y+rise,1,base-y-rise,u>radius*.3?lit:shadow)
          }
          if(z===2){
            for(let j=0;j<4;j++)rect(x-9-j,y+7+j,8+j*2,3,bark)
            for(let j=0;j<5;j++)rect(x+5,y-j*2,2,4,lit)
            rect(x+4,y-8,4,2,lit)
          }
        }else if(city&&!sea){
          rect(x,y,width,base-y,shadow);rect(x+width-4,y,4,base-y,lit)
          rect(x+4,y-4,width-7,4,shadow);rect(x+width-5,y-4,2,4,lit)
          if(h%3===0){rect(x+6,y-12,1,9,shadow);rect(x+6,y-12,1,1,lit)}
          for(let j=0;j<3;j++)for(let k=0;k<4;k++){
            if(hash(i*23+j*7+k)%5<=age*3)rect(x+j*4+2,y+4+k*5,2,2,lit)
          }
          if(w.near==='towers'&&z===1)for(let k=0;k<11;k++)rect(x+5+k,y-9+wave(t,periods[0],k*8)*2,1,4,lit)
        }else if(w.near==='ships'&&z===1){
          const lift=Math.floor(wave(t,periods[1],i*32)*2)
          rect(x+10,y-12+lift,1,28,shadow)
          for(let k=0;k<16;k++)rect(x+12,y-9+k+lift,1+Math.floor(k*.67),1,lit)
          rect(x,y+10+lift,27,3,shadow);rect(x+4,y+13+lift,19,3,shadow)
          rect(x,y+16+lift,step,44,shadow)
        }else{
          const crystal=w.near==='crystals',r=Math.floor(step*.76)
          for(let u=-r;u<=r;u++){
            const rise=crystal?Math.min(35,Math.abs(u)*2):Math.floor(Math.abs(u)*.81+2*Math.sin(u*.49+i))

            const yy=y+rise
            if(yy<base)rect(x+u,yy,1,base-yy,u>Math.floor(rise*.3)?lit:shadow)
          }
        }
      }
    }
    if(railway){
      for(let x=-(Math.floor(cam/3)%41);x<160;x+=41){
        rect(x,77,5,45,mid);rect(x+4,77,2,45,ridge)
        for(let v=0;v<8;v++)rect(x-7+v,78+v,20-2*v,1,mid)
      }
      rect(0,75,160,4,mid);rect(0,75,160,1,ridge)
      const train=mod(t*.45-cam*.33+41,316)-30
      for(let j=0;j<4;j++){
        const x=train-29*j
        rect(x,66,27,8,shade);rect(x+1,64,23,2,leaf);rect(x,72,26,1,rim)
        for(let k=0;k<4;k++)rect(x+3+k*6,67,3,3,k===3?white:gold)
        rect(x+26,70,2,1,white)
      }
    }
  }
  function underwater(rect,t,cam,age){
    // Filtered light descends in bands as the tide turns. Refraction bends
    // the shafts with the surface instead of moving a sun through the water.
    const line=26-Math.floor(age*8)+(directed?{daybreak:5,sunset:-2,moon:0}[plan.light]:0)
    rect(0,0,160,144,night)
    for(let x=0;x<160;x+=2){
      const swell=wave(t,periods[0],x*3)*2+wave(t,periods[1],x*7)
      const y=line+Math.floor(swell)
      // The boundary travels up from the seabed, with a different height
      // at each crest. Never flip a whole band to another ink on one tick.
      const level=Math.floor(102-age*108+swell+3*wave(t,periods[2],x*2))
      rect(x,0,2,y,level>y?haze:day)
      const reach=Math.max(0,level-y)
      if(reach>0)rect(x,y,2,reach,day)
      const depth=Math.floor(34-26*age+swell)
      rect(x,y,2,depth,mid)
      if(reach>0)rect(x,y,2,Math.min(depth,reach),leaf)
      rect(x,y,2,1+(x%12<5),level>y?white:rim)
      if((x+Math.floor(t/3))%18<8)rect(x,y+3,2,1,glow)
    }
    for(let i=0;i<6;i++){
      const origin=mod(i*33+wind(t)*6-cam/8,198)-14
      for(let j=0;j<20;j++){
        const w=Math.ceil((20-j)*.55),x=origin-j+wave(t,periods[0],i*32+j)*2
        if(j<15-age*9||j%3===0)rect(x,line+5+j*2,w,2,j<6?rim:j>21-16*age?day:ridge)
      }
    }
    for(let z=0;z<3;z++){
      const [shadow,lit]=planes[z],shift=Math.floor(cam/depth[z])
      for(let i=0;i<10;i++){
        const x=mod(i*20-shift,200)-20,h=hash(i+z*119),y=66+z*15-(h%13)+Math.floor(age*10)
        const dark=age>.35+hash(i+357*z)%43/100&&z<2?planes[z+1][0]:shadow
        rect(x,y,21,144-y,dark)
        for(let j=0;j<5;j++){
          const a=x+4*j,b=y-(hash(i*41+j+z)%8)
          rect(a,b,5,y-b+2,dark);rect(a+3,b,2,y-b+1,lit)
          if(j%2)rect(a+1,b-2,3,2,lit)
        }
      }
    }
    // Fans and stalks have different branching heights and sway.
    for(let i=0;i<6;i++){
      const x=mod(i*33-cam*.62+9,198)-17,y=105-hash(i)%12,drift=Math.round(wind(t)*2)
      const c=i%2?leaf:gold
      for(let k=0;k<4;k++){
        const u=x+k*4,v=y-9-hash(31*i+k)%15
        rect(u,v,3,y-v+2,c);rect(u+1,v,1,4,age>.5?white:rim)
        rect(u+drift,v-2,3,3,c);rect(u+drift+1,v-2,2,1,white)
        if(k<3)rect(u,y-7+k%2,6,3,c)
      }
      rect(x+5,y-6,5,16,c)
    }
  }
  function harbour(rect,t,cam,age){
    // A cold fog bank rises through three silhouettes. The beacon and the
    // reflected shaft keep their bearing on the scrolling lighthouse.
    const horizon=85-Math.floor(8*age)
    rect(0,0,160,144,night)
    rect(0,12,160,Math.floor(42*(1-age)),directed&&plan.light==='daybreak'?day:dusk)
    rect(0,Math.floor(47+age*32),160,57,far)
    for(let z=0;z<3;z++){
      const [shadow,lit]=planes[z],offset=Math.floor(cam/depth[z])
      for(let i=0;i<11;i++){
        const x=mod(i*18-offset,198)-20,y=54+z*12-hash(i+80*z)%9
        rect(x,y,19,99-y,shadow)
        for(let k=0;k<3;k++){
          const a=x+6*k,b=y-8-hash(3*i+k+z)%15
          for(let j=0;j<6;j++){
            const wide=Math.ceil(j/2)
            rect(a-wide,b+j*3,2*wide+1,4,shadow)
            rect(a+wide,b+j*3,1,3,lit)
          }
        }
      }
      const base=48+z*15-Math.floor(age*12)
      for(let i=0;i<7;i++){
        const u=mod(i*38+wind(t)*9+t/(13+z*8)-offset,266)-70
        const v=base+Math.floor(wave(t,periods[z],i*97)*4)+i%3*3
        const c=age>.30+hash(i+621*z)%48/100?(z===2?mid:ridge):(z===2?far:glow)
        const h=3+Math.floor(age*5+wave(t,periods[1],i*70))
        rect(u,v,60,h,c);rect(u+8,v-2,34,2,c);rect(u+15,v-4,17,2,c)
        rect(u+11,v+h+1,24,1,c);rect(u+15,v+1,23,1,z===2?ridge:glow)
      }
    }
    rect(0,horizon,160,59+Math.floor(8*age),shade)
    const lamp=113-Math.floor(cam/3.5)%192
    for(let i=0;i<38;i++){
      const x=mod(hash(i)%175-cam*.45+wave(t,periods[2],i*18)*5,175)-15
      rect(x,horizon+hash(i+8)%29,3+i%13,1,i%3?mid:ridge)
    }
    if(w.landmark){
      const y=82-w.landmark.length*2+7
      for(const x of [lamp,lamp+192]){
        const bearing=wave(t,periods[2],phase[0])
        for(let j=0;j<78;j++){
          const v=y-Math.floor(j*(.24+.12*bearing)),h=1+Math.floor(j/7)
          rect(x-j,v,1,h,j<28?gold:j<58?haze:glow)
        }
        for(let j=0;j<8;j++)rect(x-6+wave(t,periods[1],j*54)*4,horizon+3*j,12-j,1,j<4?gold:rim)
      }
    }
    for(let j=0;j<3;j++){
      const x=mod(t*.13+37+j*14-cam*.38,190)-12,y=29+j*4+wave(t,periods[0],j*18)*3
      for(let d of [-1,1])for(let k=0;k<5;k++)rect(x+d*k,y+wave(t,59,j*6)*k*.8,1,2,ink)
    }
  }
  // Three independently scrolling planes. Terrain never changes the collision map.
  function habitat(rect,t,cam,age){
    const type=w.biome
    const orb=(x,y,r,c)=>{
      for(let j=-r;j<=r;j++){
        const d=Math.round(Math.sqrt(r*r-j*j))
        rect(x-d,y+j,2*d+1,1,c)
      }
    }
    const at=(i,step,speed)=>mod(i*step-cam*speed+hash(55)%step,Math.ceil(160/step)*step+step*2)-step
    const stars=()=>{
      for(let i=0;i<55;i++){
        const x=mod(hash(i)%160-cam/10,160),y=hash(i+63)%95
        const flare=wave(t,103+i,hash(i)%150)>.91
        rect(x,y,1,1,flare?white:ridge)
        if(flare&&i%3===0){rect(x-1,y,3,1,gold);rect(x,y-1,1,3,white)}
      }
    }
    const sky=(a,b,c)=>{
      rect(0,0,160,144,a)
      for(let x=0;x<160;x+=2){
        const edge=wave(x,114,seed%57)*3+(x%4?1:0)
        rect(x,44+edge,2,58,b);rect(x,66+edge,2,78,c)
      }
    }
    const hills=(y,amplitude,period,speed,a,b)=>{
      for(let x=0;x<160;x++){
        const slope=wave(x+cam*speed,period,seed%period)
        const top=Math.round(y+slope*amplitude+wave(x+cam*speed,period*.56)*amplitude*.28)
        rect(x,top,1,144-top,a);rect(x,top,1,2+Math.floor(1.7*(1+slope)),b)
      }
    }
    if(['kitchen','library','museum','workshop','metro','club','hall'].includes(type)){
      // Back wall, fittings, moving foreground. All geometry uses the world ramp.
      rect(0,0,160,144,shade)
      for(let j=0;j<4;j++)rect(0,15+j*28,160,2,mid)
      for(let i=0;i<6;i++){
        const x=i*42-mod(Math.floor(cam*.34),42)
        rect(x,21,39,86,mid);rect(x+2,23,35,81,night)
        if(type==='library'){
          for(let row=0;row<4;row++){
            const y=40+row*20
            rect(x,y,39,3,bark);rect(x,y,39,1,gold)
            for(let j=0;j<7;j++){
              const n=hash(80*i+10*row+j),h=8+n%9,u=x+3+j*5
              rect(u,y-h,4,h,[sun,ridge,leaf,glow][n%4])
              rect(u,y-h+2,3,1,n%3?gold:white)
            }
          }
        }else if(type==='workshop'){
          for(let j=0;j<2;j++){
            const u=x+15+j*10,y=43+j*31,r=13-j*3
            for(let k=0;k<12;k++){
              const a=k*Math.PI/6+t*(j?-.016:.016)
              rect(u+r*Math.sin(a)-2,y+r*Math.cos(a)-2,5,5,glow)
            }
            orb(u,y,r,glow);orb(u,y,r-3,bark);orb(u,y,4,gold);orb(u,y,2,ink)
          }
        }else if(type==='kitchen'){
          for(let row=0;row<7;row++)for(let j=0;j<4;j++)rect(x+j*9+2,24+row*9,8,8,(row+j)%2?far:glow)
          rect(x+1,36,39,2,ink)
          for(let j=0;j<2;j++){
            const u=x+10+j*19
            rect(u,35,2,14,bark);orb(u,54,8,ink);orb(u,54,6,ridge);orb(u,54,4,mid)
          }
          rect(x,81,42,27,bark);rect(x,81,42,4,white);rect(x+12,89,15,2,gold)
          rect(x+5,70,21,11,leaf);rect(x+3,68,25,3,ink)
          for(let n=0;n<3;n++)rect(x+10+wave(t,75,n*11)*4,65-mod(t/7+n*4,11),3,2,white)
        }else if(type==='museum'){
          rect(x+5,80,30,27,far);rect(x+3,78,34,4,white);rect(x+15,86,11,5,gold)
          orb(x+20,50,9,glow);orb(x+18,47,7,white)
          rect(x+16,54,7,10,glow);rect(x+10,62,20,7,white);rect(x+13,68,14,9,glow)
          rect(x+23,48,3,3,shade);rect(x+25,52,4,3,white)
          rect(x,23,4,84,ridge);rect(x,26,1,79,white)
        }else if(type==='club'){
          for(let j=0;j<5;j++){
            const h=12+Math.round(10*wave(t,36,j*5+i*4))
            rect(x+3+j*7,66-h,5,h,j%2?leaf:rim)
          }
          orb(x+20,80,10,ink);orb(x+20,80,7,ridge);orb(x+20,80,3,ink)
        }else{
          rect(x+4,30,31,45,ridge);rect(x+6,32,27,40,day)
          for(let j=0;j<3;j++)rect(x+6+mod(j*9-t/3,23),37+j*11,5,2,white)
          rect(x+18,30,3,77,ink);rect(x+2,77,35,3,gold)
          if(type==='hall')for(let j=0;j<3;j++)rect(x+6,87+j*6,27-j*5,4,glow)
        }
      }
      rect(0,16,160,5,bark);rect(0,20,160,1,gold)
      for(let i=0;i<12;i++)rect(mod(i*43+cam*.1,160),25+mod(t/7+i*19,61),1,1,white)
    }else if(type==='garden'){
      sky(day,haze,glow);orb(136,35,12,gold)
      hills(74,7,80,.22,leaf,rim)
      for(let i=0;i<9;i++){
        const x=at(i,25,.45),y=50+hash(i)%20
        rect(x-2,y,5,110-y,bark);orb(x,y,14,shade);orb(x-2,y-3,12,leaf)
        for(let j=0;j<5;j++)orb(x-9+j*4,y-5+hash(i+j)%13,2,j%2?gold:sun)
      }
      for(let i=0;i<13;i++){const x=at(i,14,.7);rect(x,98,3,12,leaf);orb(x,98,4,gold);orb(x,98,2,white)}
    }else if(type==='ocean'){
      underwater(rect,t,cam,.83+.17*age)
      for(let i=0;i<23;i++){
        const x=mod(hash(i)%175-cam*.4+3*wave(t,98,i*27),175),y=110-mod(t/(3+i%5)+hash(91+i)%110,110)
        if(i%3){rect(x,y,1,2,rim);continue}
        rect(x-1,y,3,1,white);rect(x-2,y+1,1,2,rim);rect(x+2,y+1,1,2,rim);rect(x-1,y+3,3,1,ridge)
      }
      for(let i=0;i<8;i++){
        const x=mod(t/4+i*37-cam/3,185)-12,y=48+i%4*6+wave(t,133,i*30)*4
        rect(x,y,7,3,ink);rect(x+5,y,1,1,white);rect(x-2,y-1,2,5,ink);rect(x+2,y+3,2,1,leaf)
      }
    }else if(type==='desert'){
      sky(day,haze,glow)
      orb(36,48,15,gold);orb(36,48,11,white)
      for(let i=0;i<8;i++)rect(mod(t/9+hash(i)%210,210)-25,40+i*3,8+i*2,1,haze)
      hills(72,12,124,.12,far,gold);hills(86,10,89,.29,sun,glow);hills(103,7,132,.48,mid,gold)
      for(let i=0;i<6;i++){
        const x=at(i,43,.58),h=13+hash(i)%21,y=102-h
        rect(x-3,101,12,2,shade);rect(x,y,5,h,shade);rect(x+3,y+1,2,h-2,bark)
        for(const side of [-1,1]){
          const u=x+side*7,v=y+4+(side+1)*3
          rect(u,v,4,8,shade);rect(Math.min(u,x),v+6,10,3,shade)
          rect(u+3,v,1,5,leaf)
        }
        rect(x+1,y-2,3,2,leaf);rect(x+2,y-3,1,2,white)
      }
    }else if(type==='snow'){
      sky(day,glow,haze)
      orb(112,43,12,white)
      for(let z=0;z<2;z++)for(let i=0;i<6;i++){
        const x=at(i,49,.14+z*.13),y=32+z*28+hash(i+z*5)%20
        for(let j=0;j<57;j++){
          const r=Math.floor(j*.83),cut=Math.floor(j*.23)
          rect(x-r,y+j,r+cut+1,1,j<13+Math.floor(wave(j,9)*2)?white:z?ridge:haze)
          rect(x+cut,y+j,r-cut+1,1,j<11?glow:z?mid:far)
          if(j<18&&j%6<3)rect(x-r+4,y+j,3,1,white)
        }
      }
      hills(99,6,104,.45,far,white)
      for(let i=0;i<10;i++){
        const x=at(i,21,.58),y=64+hash(i)%22
        rect(x-1,y+14,3,110-y-14,bark)
        for(let k=0;k<3;k++)for(let j=0;j<10;j++){
          const r=Math.floor(j*(.57+k*.19))
          rect(x-r,y+j+k*7,2*r+1,1,j<3?white:j<5?glow:shade)
        }
      }
      for(let i=0;i<54;i++)rect(mod(hash(i)%160+wind(t)*6-cam*.5,160),mod(hash(i+71)%111+t/(3+i%6),111),1+i%2,1+i%2,white)
    }else if(type==='forest'){
      sky(day,haze,glow)
      for(let z=0;z<3;z++)for(let i=0;i<10;i++){
        const x=at(i,23+z*9,.11+.22*z),y=13+hash(i+17*z)%22
        const [dark,lit]=planes[z],width=4+z*2
        rect(x,y,width,118-y,dark);rect(x+width-2,y,2,118-y,lit)
        for(let j=0;j<4;j++)rect(x-2,y+13+15*j,width+4,2,dark)
        for(let j=0;j<5;j++){
          const u=x+(j-2)*7+wind(t)*2,v=y+6-Math.abs(j-2)*4
          orb(u,v,10,dark);orb(u+2,v-4,9,lit)
        }
        if(z===2){
          rect(x+3,y+10,1,23,leaf)
          for(let k=0;k<4;k++)rect(x+3+(k%2?0:-3),y+13+k*6,4,2,rim)
        }
      }
      hills(96,6,88,.43,shade,leaf)
      for(let i=0;i<13;i++){
        const x=at(i,16,.68),y=94+hash(i)%13
        rect(x,y,2,9,white);rect(x-3,y,8,3,leaf);rect(x-2,y-2,6,2,gold);rect(x-1,y-2,2,1,white)
      }
    }else if(type==='volcano'){
      sky(night,dusk,leaf)
      hills(74,10,71,.1,mid,sun)
      const x=mod(61-cam*.16+seed%35,210)-18
      for(const u of [x,x+210]){
        for(let j=0;j<54;j++){
          const r=10+Math.floor(j*.68+j*j*.012)
          rect(u-r,49+j,r*2,1,shade);rect(u,49+j,r,1,bark)
          const line=u+j*.51+wave(j,19)*3
          rect(line-4,49+j,8,1,leaf);rect(line-1,49+j,3,1,j<3||mod(j-t/3,14)<5?white:gold)
        }
        rect(u-10,48,20,3,gold);rect(u-7,47,14,2,white)
        for(let i=0;i<26;i++){
          const f=mod(t+i*11,66)/66
          rect(u+(i%2?1:-1)*f*(10+hash(i)%38),48-f*(1-f)*(41+hash(i)%95),2,3,i%3?leaf:gold)
        }
      }
      hills(100,5,68,.49,shade,gold)
      for(let i=0;i<22;i++)rect(hash(i)%160,110-mod(t/4+hash(i)%47,47),1,2,leaf)
    }else{
      const sunrise=type==='city'&&w.sky==='dawn'&&w.weather!=='rain'
      if(sunrise)sky(day,haze,glow)
      else {sky(night,shade,mid);stars()}
      if(type==='space'){
        const x=54+seed%38-cam*.06%65
        orb(x,55,22,mid);orb(x-4,52,19,leaf)
        for(let i=-16;i<15;i+=6)rect(x-14,55+i,23,2,ridge)
        for(let i=-37;i<=37;i++){
          const y=Math.floor(Math.sqrt(37*37-i*i)*.24)-Math.floor(i*.38)
          rect(x+i,55+y,1,3,gold);rect(x+i,55+y,1,1,white)
          if(Math.abs(i)>22)rect(x+i,55-y-2*Math.floor(i*.38),1,2,glow)
        }
        hills(96,6,80,.32,mid,ridge)
        for(let i=0;i<11;i++){const u=at(i,18,.54);rect(u,99+hash(i)%9,9,2,shade);rect(u,98+hash(i)%9,7,1,glow)}
      }else{
        if(sunrise)orb(42,40,13,gold)
        else {orb(42,40,13,white);orb(47,36,12,night)}
        if(type==='city'){
          for(let z=0;z<2;z++)for(let i=0;i<15;i++){
            const x=at(i,13+z*7,.18+z*.31),y=42+z*15+hash(i+z*17)%32,c=z?ink:mid
            rect(x,y,12+z*6,119-y,c);rect(x+4,y-5,6,5,c);rect(x+6,y-12,1,7,c)
            rect(x+6,y-12,1,1,wave(t,97,i*19)>0?gold:leaf)
            for(let j=0;j<4;j++)for(let k=0;k<10&&y+k*5<105;k++)
              if(hash(k+10*j+40*i)%3)rect(x+1+j*(3+z),y+3+k*5,2,2,k%3?glow:gold)
          }
        }else{
          hills(76,11,118,.2,mid,ridge);hills(89,9,77,.33,shade,sun)
          rect(0,92,160,21,night)
          for(let i=0;i<17;i++)rect(36+wave(t,72,i*12)*i*.67,92+i,6+i%8,1,i%4?ridge:white)
          for(let i=0;i<20;i++)rect(mod(hash(i)%170+t/11,170),69+wave(t,143,i*37)*20,2,1,i%2?gold:rim)
        }
      }
    }
    if(w.weather==='rain')for(let i=0;i<55;i++){
      const x=mod(hash(i)%160-t*.6,160),y=mod(hash(i+9)%106+t*2,106)
      rect(x,y,1,4,white);rect(x-1,y+4,1,2,rim)
    }
  }
  function ground(rect,x,y,width,h,cam,t){
    const [top,face,body]={
      snow:[white,glow,mid],desert:[gold,glow,sun],ocean:[rim,mid,shade],forest:[rim,leaf,bark],
      city:[gold,ridge,ink],volcano:[shade,bark,ink],space:[glow,ridge,shade],night:[rim,mid,ink]
    }[w.biome]||[gold,ridge,bark]
    rect(x,y,width,h,body);rect(x,y,width,5,face);rect(x,y,width,2,top)
    if(w.weather==='rain'&&h>8)for(let j=0;j<4;j++){
      const left=Math.max(x,j*52-mod(cam,52)),right=Math.min(x+width,j*52-mod(cam,52)+30)
      if(right-left>4){rect(left,y+4,right-left,4,day);rect(left+2,y+5,right-left-4,1,white)}
    }
    for(let i=Math.max(x,-12);i<x+width&&i<160;i++){
      const n=hash(Math.floor((i+cam)/9))
      if(mod(i+cam,9)<3)rect(i,y+3,1,2+n%4,face)
      if(h>=14&&mod(i+cam,9)<5)rect(i,y+9+n%4,1,1,w.biome==='volcano'?(wave(t,78,n%77)>0?gold:leaf):face)
    }
  }
  function back(rect,t,cam,hero,age){
    if(w.biome)return habitat(rect,t,cam,age)
    if(reef)underwater(rect,t,cam,age)
    else if(mist)harbour(rect,t,cam,age)
    else inland(rect,t,cam,age)
    if(sea){
      for(let i=0;i<9;i++){
        const x=mod(i*43+t/(4+i%3)-cam/3,193)-18,y=57+i%4*5+wave(t,periods[3],i*49)*4
        rect(x,y,6,2,rim);rect(x+5,y,1,1,white);rect(x-2,y-1,1,4,leaf);rect(x+2,y+2,2,1,leaf)
      }
    }
    weather(rect,t,cam,false)
    // A crooked, progressively tapered tree, or a branching coral in sea worlds.
    const tree=mod(31+(seed%20)-Math.floor(cam*.63)+32,191)-32
    function bough(x,y,dx,dy,width,index){
      const n=Math.max(Math.abs(dx),Math.abs(dy)),thick=cap(dx,dy,age)
      for(let j=0;j<=n;j++){
        const u=Math.round(x+dx*j/n),v=Math.round(y+dy*j/n)
        const r=Math.max(1,Math.ceil(width-j/n)),left=u-Math.floor(r/2)
        if(thick){
          rect(u,v,1,r,sea?leaf:bark);rect(u,v-thick,1,thick,snowy?white:rim)
          if(thick>1)rect(u,v-1,1,1,snowy?ridge:leaf)
        }else{
          rect(left,v,r,1,sea?leaf:shade)
          if(r>1)rect(left+r-1,v,1,1,sea?gold:sun)
        }
      }
      if(index===4||index===3){
        const a=x+dx+Math.round(wind(t)*1.6+(tile(t,x)-1.5)*.4),b=y+dy
        rect(a-3,b,6,2,sea?leaf:shade);rect(a-2,b-2,5,2,snowy?glow:leaf)
        rect(a,b-3,3,2,snowy?white:rim)
      }
    }
    const root=sea?108:110,scale=sea?.66:1
    const branch=(x,y,u,v,j)=>bough(tree+x,root+Math.round(y*scale),u,Math.round(v*scale),taper[j],j)
    if(mist){
      for(let i=0;i<7;i++){
        const x=mod(30*i-cam*.75,210)-25
        rect(x,94,5,17,ink);rect(x+4,94,1,17,bark);rect(x-1,93,7,2,leaf)
        for(let j=0;j<30;j++)rect(x+j,95+Math.sin(j*Math.PI/30)*5,1,1,ink)
      }
    }else if(motif==='lilies'){
      rect(0,79,160,40,mid)
      for(let j=0;j<20;j++){
        const x=mod(hash(j)%192-cam*.4+wave(t,periods[2],j*39)*6,192)-16
        rect(x,80+hash(j+4)%27,8+hash(j)%15,1,j%2?ridge:glow)
      }
    }else if(motif==='moonrise'){
      for(let i=0;i<5;i++){
        const x=mod(i*43-cam*.5,215)-24,y=84+hash(i)%12
        rect(x,y,42,28,shade);rect(x+33,y,5,28,sun)
        for(let j=0;j<12;j++)rect(x+11-j,y-12+j,18+j*2,1,j===11?gold:bark)
        rect(x+11,y-13,18,1,rim)
        for(let j=0;j<3;j++)rect(x+5+j*8,y+5,4,7,j===1?gold:mid)
      }
    }else if(motif==='teapot'){
      rect(0,97,160,14,bark)
      for(let i=0;i<10;i++){
        const x=mod(i*20-cam*.76,200)-17
        rect(x,97,17,2,leaf);rect(x,93,3,18,shade);rect(x,93,3,2,gold)
      }
    }else if(lava||kind==='moth'&&city){
      // Furnace stacks and drifting embers, or a rooftop conservatory with opening petals.
      for(let j=0;j<3;j++){
        const x=tree-17+j*11,y=83-(j%2)*9
        rect(x,y,9,110-y,shade);rect(x+7,y,2,110-y,sun)
        rect(x-1,y-2,11,3,leaf);rect(x-1,y-2,11,1,gold)
        for(let k=0;k<4;k++)rect(x+2,y+5+k*5,3,2,mid)
        if(lava)for(let k=0;k<5;k++){
          const v=mod(t*.25+hash(k+j*4)%81,44)
          rect(x+3+wind(t)*v*.22+Math.sin(v/9+k)*2,y-v,2,2,v<29?gold:leaf)
        }
        else{
          const r=3+Math.floor(wave(t,periods[1],j*32)*2)
          for(let d=-1;d<=1;d+=2){
            rect(x+3+d*r,y-8,4,5,leaf);rect(x+4+d*r,y-9,2,3,rim)
          }
          rect(x+3,y-6,3,3,gold)
        }
      }
    }else if(neon||city&&!sea){
      // A street station with striped shutter and a flickering departure sign.
      const x=tree-17,base=neon?76:86
      rect(x,base,34,111-base,shade);rect(x+30,base,4,111-base,sun)
      rect(x-3,base-3,38,5,bark);rect(x-3,base-3,38,1,rim)
      for(let j=0;j<6;j++){
        rect(x+j*6-2,base-2,4,5,j%2?leaf:rim)
        const height=3+Math.floor(6*(1+wave(t,periods[0],j*23+phase[0])))
        rect(x+j*4+3,base-5-height,3,height,sun)
        rect(x+j*4+3,base-5-height,3,2,j%2?rim:gold)
      }
      rect(x+3,base+6,23,10,ink)
      for(let j=0;j<7;j++)rect(x+5+j*3,base+7,2,7,j===Math.floor(t/10)%7?white:leaf)
      rect(x+10,base+19,10,12,bark)
    }else{
      branch(0,0,-3,-18,0);branch(-3,-18,4,-13,1);branch(1,-31,-2,-9,2)
      branch(-1,-40,4,-6,3);branch(3,-46,6,-3,4)
      branch(-2,-24,-10,-4,2);branch(-12,-28,-4,-7,3);branch(-16,-35,-6,-2,4)
      branch(-12,-28,-8,-1,3);branch(-20,-29,-3,-4,4)
      branch(0,-29,11,-4,2);branch(11,-33,6,-8,3);branch(17,-41,6,-1,4)
      branch(11,-33,9,-2,3);branch(20,-35,4,-6,4)
      if(sea){
        for(let j=0;j<6;j++){
          const x=tree-14+j*6,len=7+hash(j)%19
          for(let k=0;k<len;k++)rect(x+wave(t,periods[0],k*4+j*22)*k*.19,108-k,2,1,k>len-4?rim:leaf)
        }
      }else if(!snowy){
        for(let j=0;j<7;j++){
          const x=tree+(j-3)*6+wind(t)*2+(tile(t,j)-1.5)*.5
          const y=68+Math.abs(j-3)*3
          for(let k=-6;k<7;k++){
            const r=Math.floor(Math.sqrt(42-k*k))
            rect(x-r,y+k,r*2+1,1,k>2?shade:leaf)
            if(k<1)rect(x+2,y+k,Math.max(1,r-2),1,rim)
          }
          rect(x+2,y+2,2,2,gold)
        }
      }
    }
    // A resident peeks out, blinks and watches the player. The ledge hides it on approach.
    const burrow=mod((w.landmark?69:126)+seed%10-Math.floor(cam*.84)+16,168)-16
    const {hide,look,blink}=gaze(t,burrow,hero)
    const y=91+hide,ears=sea?1:kind==='moth'?5:3
    if(hide<10){
      if(sea||neon)for(const d of [-1,1]){
        const arm=Math.floor(2*wave(t,periods[0],phase[0]))
        rect(burrow+d*7,y+3+arm,2,4,leaf);rect(burrow+d*7,y+2+arm,2,1,gold)
      }
      for(const side of [-1,1]){
        rect(burrow+side*4-1,y-ears,3,ears+1,shade)
        rect(burrow+side*4,y-ears,1,ears,sea?leaf:rim)
      }
      rect(burrow-6,y,13,9,shade);rect(burrow-5,y+1,11,8,sea?leaf:sun)
      rect(burrow-3,y-1,7,2,sea?leaf:sun);rect(burrow+1,y-1,3,1,rim)
      for(const side of [-1,1]){
        const x=burrow+side*3
        if(blink)rect(x-1,y+4,3,1,ink)
        else{rect(x-1,y+2,3,3,white);rect(x+look,y+3,1,2,ink)}
      }
      rect(burrow-1,y+5,3,1,gold)
    }
    rect(burrow-12,100,25,20,shade)
    rect(burrow-10,100,21,cap(10,0,age),snowy?white:rim)
    if(city&&!sea){
      for(let i=0;i<14;i++){
        const x=mod(i*13-Math.floor(cam*.82),182)-12
        rect(x,107,9,2,tile(t,i)===0?rim:bark)
      }
      return
    }
    for(let i=0;i<19;i++){
      const x=mod(i*19-Math.floor(cam*.82),183)-9
      const n=3+hash(i+101)%6
      for(let j=0;j<n;j++){
        const dx=(wind(t)+(tile(t,i)-1.5)*.1)*j*.48
        rect(x+dx,109-j,2,1,j===n-1?rim:leaf)
      }
    }
  }
  // The named motif lives beside any hand-drawn landmark. Its own animation
  // is independent of the resident, ambient particles and sky.
  function vignette(rect,t,cam){
    const x=(w.landmark?44:86)+Math.floor(wave(t,periods[3])*2),y=58
    if(motif==='teapot'){
      for(let i=0;i<18;i++){
        const r=Math.floor(Math.sqrt(1-((i-8.5)/9)**2)*16)
        rect(x-r,y+i,2*r+1,1,ink);rect(x-r+1,y+i,2*r-1,1,i%10===8?gold:leaf)
        rect(x+Math.floor(r*.5),y+i,Math.floor(r*.4),1,i%10===8?white:rim)
        if(i>2&&i<15){
          const u=Math.floor(Math.sqrt(36-(i-9)**2))
          rect(x+14+u,y+i,3,2,gold)
        }
      }
      for(let j=0;j<14;j++){
        const v=Math.floor(j*j*.062)
        rect(x-12-j,y+6-v,2,6,ink);rect(x-12-j,y+7-v,2,4,leaf)
        rect(x-12-j,y+7-v,1,1,rim)
      }
      rect(x-28,y-6,7,2,gold);rect(x-10,y-2,21,3,ink)
      rect(x-8,y-4,17,3,rim);rect(x-2,y-7,5,3,gold)
      rect(x-9,y+17,19,2,gold);rect(x-3,y+6,7,6,ink);rect(x-2,y+7,5,4,gold)
      for(let j=0;j<13;j++){
        const h=mod(j*2+t*.18,26)
        rect(x-26+Math.sin(h/4+t/23)*3,y-9-h,1+Math.floor(h/8),2,h<12?white:glow)
      }
    }else if(motif==='lilies'){
      for(let j=0;j<4;j++){
        const u=mod(j*51+27-cam*.47,204)-14,v=86+j%2*12+Math.floor(wave(t,periods[0],j*32)*2)
        for(let k=-4;k<=4;k++){
          const r=Math.floor(Math.sqrt(16-k*k)*4)
          rect(u-r,v+k,2*r+1,1,k>1?shade:rim)
          if(k<1)rect(u,v+k,r+1,1,mid)
        }
        for(const d of [-1,0,1])for(let k=0;k<8;k++){
          const r=Math.min(k,8-k),spread=1+wave(t,periods[1],j*33)*.35
          rect(u+d*k*spread-r,v-k-3-Math.abs(d)*-2,1+2*r,1,k>4?white:gold)
        }
      }
      // A low arched bridge behind the flowers.
      for(let i=-38;i<=38;i++){
        const v=75+Math.floor(i*i*.008)
        rect(48+i,v,1,4,bark);rect(48+i,v-8,1,1,gold)
        if(i%9===0)rect(48+i,v-10,2,11,shade)
      }
    }else if(motif==='moonrise'){
      const cy=51+Math.floor(wave(t,periods[3])*3)
      for(let j=-21;j<=21;j++){
        const r=Math.floor(Math.sqrt(441-j*j))
        rect(x-r,cy+j,r*2+1,1,j>11?gold:white)
      }
      for(const [u,v,r] of [[-9,6,5],[2,13,3],[-13,-6,3],[6,-8,2]]){
        for(let k=-r;k<=r;k++){const a=Math.floor(Math.sqrt(r*r-k*k));rect(x+u-a,cy+v+k,a*2+1,1,gold)}
      }
      for(let j=0;j<6;j++){
        const u=mod(t*.32+31*j,201)-18
        rect(u,57+j*3,22,2,glow);rect(u+6,55+j*3,9,2,glow)
      }
    }
  }
  return {ground,palette,planes,depth,wind,roof,tile,taper,cap,periods,gaze,back,weather,seed,terrain,motif,vignette}
}
