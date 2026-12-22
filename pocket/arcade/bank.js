// Last Cushion. The cue, the guide and the pilot share the same reflection rules.
export function bank({random,en,level,sound,gold:goldRule=false}) {
  const tau=Math.PI*2, hypot=Math.hypot, cos=Math.cos, sin=Math.sin
  const L=64,R=736,T=64,B=536, turns=90, length=1210+80*level
  const rails=Array(10).fill(0), jewels=[], trail=[], flashes=[]
  let x=205,y=350, angle=Math.atan2(-282,210), dx=0,dy=0
  let frame=0,shots=0,score=0,combo=1,heldLast=false,aiming=false,lost=false,drag=0
  let pilot=null,crowns=0,repairs=0
  let gate=-1,flightOK=true,focus=0,lined=false
  let previewAngle,previewShot
  function pointerAngle(a){
    return Math.atan2(300-(300-130*sin(a)),400-(400-130*cos(a)))
  }
  function eligible(a){return gate<0||bankAt(x,y,cos(a),sin(a)).id===gate}
  // Choose only an intact first cushion that leads to the crown on both input grids.
  // Never move the goal while the player aims. An unplayable constraint is lifted.
  function chooseGate(){
    if(!goldRule||!crowns||lost)return -1
    const routes=Array.from({length:10},()=>[0,0])
    let keyAngle=angle
    for(const device of [0,1]){
      const n=device?96:210
      for(let i=0;i<n;++i){
        const a=device?pointerAngle(tau*i/n):keyAngle
        keyAngle+=tau/210
        const wall=bankAt(x,y,cos(a),sin(a)).id
        if(rails[wall]===3)continue
        const copy=jewels.slice()
        const shot=trace(x,y,cos(a),sin(a),length,rails.slice(),copy,1,false,null,true)
        if(shot.dead||copy.some(g=>g.crown))continue
        // At least one real, frame-by-frame solution per control scheme.
        if(!routes[wall][device]){
          const p=project(a,true)
          if(p.dead||!p.takes.some(g=>g.crown))continue
        }
        routes[wall][device]++
      }
    }
    const straight=bankAt(x,y,cos(angle),sin(angle)).id
    let best=-Infinity,chosen=-1
    for(let i=0;i<routes.length;i++){
      const [keys,mouse]=routes[i]
      if(!keys||!mouse)continue
      const value=Math.min(keys,mouse*2)*4+keys+mouse-rails[i]*2-(i===straight?80:0)
      if(value>best){best=value;chosen=i}
    }
    return chosen
  }
  let winnings=0,lastHit=60,receipt=0,table=0
  const initial=[[330,182],[580,290],[620,422],[151,155],[451,474]]
  for (const [gx,gy] of initial.slice(0,6-level)) jewels.push({x:gx,y:gy})
  jewels[0].repair=true
  jewels[2].crown=true
  // Reflect the whole opening shot together so the suggested route stays valid.
  const layout=Math.floor(random()*4)
  if(layout&2){x=800-x;angle=Math.PI-angle;for(const g of jewels)g.x=800-g.x}
  if(layout&1){y=600-y;angle=-angle;for(const g of jewels)g.y=600-g.y}
  function refill(){
    while(jewels.length<6-level){
      let point, clearance=-1
      for(let i=0;i<32;i++){
        const a=95+610*random(),b=98+404*random()
        const d=Math.min(hypot(a-x,b-y),...jewels.map(j=>hypot(a-j.x,b-j.y)))
        if(d>clearance){point={x:a,y:b};clearance=d}
        if(d>145)break
      }
      point.crown=!jewels.some(g=>g.crown)
      point.repair=!point.crown&&!jewels.some(g=>g.repair)
      jewels.push(point)
    }
  }
  // Reflect inside the inset rectangle. A corner hits one rail, never two.
  function bankAt(a,b,u,v){
    const h=u<0?(L-a)/u:u>0?(R-a)/u:Infinity
    const k=v<0?(T-b)/v:v>0?(B-b)/v:Infinity
    const d=Math.min(h,k),px=a+u*d,py=b+v*d
    const side=h<k?(u<0?8:6)+Math.max(0,Math.min(1,Math.floor((py-T)/236))):
      (v<0?0:3)+Math.max(0,Math.min(2,Math.floor((px-L)/224)))
    return {d,x:px,y:py,u:h<=k?-u:u,v:k<=h?-v:v,id:side}
  }
  // The trace is continuous even at full speed. It is also used to evaluate a
  // shot in the pilot, without advancing the generator or the player's state.
  function trace(a,b,u,v,dist,walls,gems,m,live,plan,allowed){
    let points=0
    while(dist>1e-6){
      const hit=bankAt(a,b,u,v),d=Math.min(dist,hit.d)
      for(let i=gems.length-1;i>=0;i--){
        const g=gems[i],s=Math.max(0,Math.min(d,(g.x-a)*u+(g.y-b)*v))
        // A crown is intangible until two successful banks in this shot.
        // Preview and live physics use the same local multiplier.
        if((g.crown&&(!allowed||m<4))||hypot(a+u*s-g.x,b+v*s-g.y)>36)continue
        gems.splice(i,1)
        const gain=(g.crown?30:10)*m
        points+=gain
        if(plan)plan.takes.push({x:g.x,y:g.y,crown:!!g.crown,repair:!!g.repair,gain})
        if(live){
          if(g.crown)crowns++
          lastHit=0
          flashes.push({x:g.x,y:g.y,crown:g.crown,age:0,color:g.crown?'#ffbfed':g.repair?'#69ffff':'#ffe278'})
          sound(m>1?'bonus':'collect')
        }
      }
      dist-=d
      if(hit.d>d){a+=u*d;b+=v*d;break}
      a=Math.max(L,Math.min(R,hit.x));b=Math.max(T,Math.min(B,hit.y))
      // Each shot starts with one turquoise gem. Its absence before bank
      // number one carries the charge across trace intervals, including previews.
      const wear=walls[hit.id],repair=wear<3&&m===1&&!gems.some(g=>g.repair)
      if(plan)plan.banks.push({x:a,y:b,id:hit.id,wear,repair})
      if(wear>=3)return {a,b,u,v,m,points,dead:true}
      walls[hit.id]=repair?Math.max(0,wear-1):wear+1
      const gone=walls[hit.id]===3
      m=Math.min(8,m*2)
      u=hit.u;v=hit.v
      if(live){
        trail.push([a,b])
        lastHit=0
        if(repair)repairs++
        flashes.push({x:a,y:b,age:0,wall:true,gone,repair,color:repair?'#64ffff':gone?'#ff8b74':'#a2ffe3'})
        sound(repair?'bonus':m===2&&hit.id===gate?'gold':'hit')
      }
    }
    return {a,b,u,v,m,points,dead:false}
  }
  function stride(f){return (1.68-1.36*(f+.5)/turns)*length/turns}
  // Use the very same 90 intervals, so even grazes and corner contacts
  // preview the shot we will actually play. No random calls in the guide.
  function forecast(){
    if(frame||lost)return null
    if(angle!==previewAngle){
      previewShot=project(angle,eligible(angle));previewAngle=angle
    }
    return previewShot
  }
  function project(a,permitted){
    const walls=rails.slice(),gems=jewels.slice()
    const plan={banks:[],takes:[],points:0,eligible:permitted}
    let r={a:x,b:y,u:cos(a),v:sin(a),m:1}
    for(let i=0;i<turns&&!r.dead;i++){
      r=trace(r.a,r.b,r.u,r.v,stride(i),walls,gems,r.m,false,plan,plan.eligible)
      plan.points+=r.points
    }
    return {...plan,dead:r.dead,end:{x:r.a,y:r.b}}
  }
  function step(held,pointer){
    if(lost)return
    lastHit++
    if(receipt)receipt--
    for(let i=flashes.length-1;i>=0;i--)if(++flashes[i].age>37)flashes.splice(i,1)
    if(frame){
      const f=turns-frame
      const d=stride(f)
      trail.push([x,y])
      while(trail.length>10)trail.shift()
      const r=trace(x,y,dx,dy,d,rails,jewels,combo,true,null,flightOK)
      x=r.a;y=r.b;dx=r.u;dy=r.v;combo=r.m;score+=r.points;winnings+=r.points
      frame--
      if(r.dead){lost=true;frame=0;sound('loss')}
      else if(frame===0){
        refill();angle=Math.atan2(dy,dx);drag=0;combo=1;receipt=winnings?36:0
        table=Math.min(crowns,2);gate=chooseGate();flightOK=true
      }
    }else{
      if(held&&!heldLast){aiming=true;drag=0;focus=0;lined=false}
      if(aiming){
        if(pointer){
          const a=pointer.startX-pointer.x,b=pointer.startY-pointer.y
          drag=hypot(a,b)
          if(drag>7)angle=Math.atan2(b,a)
          else if(hypot(pointer.x-x,pointer.y-y)>44)angle=Math.atan2(pointer.y-y,pointer.x-x)
        }else if(held&&heldLast){
          if(focus)focus--;
          else angle+=tau/210
        }
        // Give a player on one button time to release on a good line.
        // Never rotate on their behalf or change the launch angle on release.
        if(held&&!pointer&&gate>=0&&!focus){
          const ok=hitsCrown(forecast())
          if(ok&&!lined){focus=[0,16,9,3][level];sound('aim')}
          lined=ok
        }
        if(!held){
          previewAngle=undefined
          flightOK=eligible(angle);frame=turns;shots++;aiming=false;dx=cos(angle);dy=sin(angle);pilot=null;trail.length=0
          winnings=receipt=0
          sound('launch')
        }
      }
    }
    heldLast=held
  }
  function hitsCrown(p){return !!p&&!p.dead&&p.takes.some(t=>t.crown)}
  function read(){
    const gaps=rails.filter(n=>n===3).length
    const state=gaps?gaps+(en?' gap':' brèche')+(gaps===1?'':'s'):en?'No gaps':'Sans brèche'
    const preview=goldRule&&aiming?forecast():null
    return {score,over:lost,gate,aligned:frame?flightOK:eligible(angle),
      danger:!!preview?.dead,onCrown:hitsCrown(preview),status:!frame&&gate>=0?
      (eligible(angle)?(en?'Gold lined up':'Bande visée'):(en?'Gold first':'Or en premier')):combo>1?'×'+combo+'  ·  '+state:state,
      reason:lost?(en?'The ball fell through a gap.':'La bille est tombée dans une brèche.'):'',
      x,y,shots,angle,frame,aiming,gaps,combo,crowns,table,winnings,crownIndex:jewels.findIndex(g=>g.crown),
      repairs,repairIndex:jewels.findIndex(g=>g.repair),
      rails:rails.slice(),gems:jewels.map(j=>[j.x,j.y])}
  }
  function bot(){
    if(frame||lost)return false
    if(pilot)return {held:false,pointer:pilot}
    let best=-Infinity,dir=angle
    for(let i=0;i<=(goldRule?96:95);i++){
      const target=i===96?0:i?tau*i/96:angle
      const theta=goldRule?pointerAngle(target):target
      const copy=rails.slice()
      const gems=jewels.slice()
      const r=trace(x,y,cos(theta),sin(theta),length,copy,gems,1,false,null,eligible(theta))
      const crown=gate>=0&&!gems.some(g=>g.crown)
      const value=r.points+(crown?500:0)-(r.dead?2000:0)-copy.reduce((s,n)=>s+n*n,0)*.7
      if(value<=best)continue
      if(crown){
        const p=project(theta,true)
        if(p.dead||!p.takes.some(g=>g.crown))continue
      }
      best=value;dir=target
    }
    pilot={startX:400,startY:300,x:400-130*cos(dir),y:300-130*sin(dir)}
    return {held:true,pointer:pilot}
  }
  function draw(c,t,quiet){
    c.save()
    c.lineCap='round';c.lineJoin='round'
    const gold='#ffd987',cream='#fff0c1'
    function fill(color){c.fillStyle=color;c.fill()}
    function stroke(color,w=1){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
    function path(points){
      c.beginPath();c.moveTo(points[0],points[1])
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    }
    function circle(a,b,r,color){c.beginPath();c.arc(a,b,r,0,tau);fill(color)}
    function box(a,b,w,h,r,color){c.beginPath();c.roundRect(a,b,w,h,r);fill(color)}
    function gradient(g,...colors){colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
    function shine(a,b,r,color){
      path([a,b-r,a+r*.2,b-r*.2,a+r*.75,b,a+r*.2,b+r*.2,a,b+r,a-r*.2,b+r*.2,a-r*.75,b,a-r*.2,b-r*.2]);fill(color)
    }
    function mend(a,b,r){
      for(const line of [[a-r,b,a+r,b],[a,b-r,a,b+r]]){
        path(line);stroke('#063855',r*.92)
      }
      path([a-r,b,a+r,b]);stroke('#edffff',r*.59)
      path([a,b-r,a,b+r]);stroke('#edffff',r*.59)
    }
    const guide=forecast()
    const protectedRail=guide?.banks.find(h=>h.repair)?.id
    const charged=frame&&combo===1&&!jewels.some(g=>g.repair)
    const phase=quiet?0:t
    const cloth=[['#19856c','#086252','#003639','#001d27'],['#277aaa','#18477e','#13295a','#101332'],['#82437c','#582e65','#311b4b','#170f32']][table]
    const brass=gradient(c.createLinearGradient(0,0,500,630),'#b6713e','#ffe6a4','#90502d','#f7c37a','#fff0ad','#ae6337')
    box(0,0,800,600,0,gradient(c.createLinearGradient(0,0,0,600),'#663032','#2b1d27','#401e20'))
    for(let i=0;i<5;i++){
      box(6+i*4,6+i*4,788-i*8,588-i*8,31-i*3,'#0000')
      stroke(i===0||i===4?brass:'#ffc97723',i===4?3:1.5)
    }
    box(25,25,750,550,22,'#061a20')
    box(48,48,704,504,13,gradient(c.createRadialGradient(400,265,50,400,300,460),...cloth))
    // Woven felt and gilt compass.
    c.save()
    c.clip()
    c.beginPath()
    for(let i=-500;i<800;i+=5){c.moveTo(i,0);c.lineTo(i+600,600)}
    stroke('#baffce0a',1)
    if(table){
      for(let j=0;j<54;j++){
        const a=73+(j*177%654),b=92+(j*j*17+j*57)%412
        shine(a,b,(j%4===0?7:3)+sin(phase*1.6+j),'#fff2bb5f')
      }
    }
    // Gilt pinstripes in the corners stay outside the playable lines.
    for(let i=0;i<4;i++){
      c.save();c.translate(i&1?750:50,i&2?550:50);c.scale(i&1?-1:1,i&2?-1:1)
      path([8,108,8,47,47,8,108,8]);stroke('#ffe5a865',2)
      path([8,35,8,8,35,8,8,35]);fill('#ffe5a83b')
      path([15,16,30,30,57,38,38,57,30,30]);stroke('#ffe5a844',2)
      shine(40,40,9,'#ffe5a885')
      c.restore()
    }
    c.translate(400,300)
    c.rotate(phase*.021)
    for(let j=0;j<16;j++){
      c.rotate(tau/16)
      path([0,-55,11,-78,0,j%2?-100:-117,-11,-78,0,-55])
      fill('#10162624');stroke('#f3f4ab2f',1.5)
      path([0,-121,0,-127]);stroke('#ffffba42',2)
    }
    for(const radius of [52,132,137]){
      circle(0,0,radius,'#0000');stroke('#ffefbd26',2)
    }
    if(table===0)shine(0,0,42,'#e4f7af48')
    if(table===1){
      c.beginPath();c.arc(0,0,38,-Math.PI/2,Math.PI/2,true)
      c.bezierCurveTo(-22,25,-22,-25,0,-38);fill('#ffedac85')
      shine(12,-5,24,'#ffedac85')
    }
    if(table===2){
      for(let i=0;i<8;i++){
        path([-3,-26,0,-42,3,-26]);fill('#ffde9299');c.rotate(tau/8)
      }
      circle(0,0,20,'#ffde9280')
    }
    c.restore()
    for(let i=0;i<10;i++){
      c.save()
      const hits=rails[i],vertical=i>=6,w=vertical?236:224
      if(vertical){c.translate(i<8?763:37,182+(i%2)*236);c.rotate(i<8?Math.PI/2:-Math.PI/2)}
      else{c.translate(176+224*(i%3),i<3?37:563);if(i>=3)c.rotate(Math.PI)}
      if(hits===3){
        box(-w/2,-10,w,32,5,gradient(c.createLinearGradient(0,-10,0,22),'#050718','#110b16','#881734'))
        path([-w/2+3,-8,w/2-3,-8]);stroke('#ff6053',3)
        for(let j=-2;j<=2;j++){
          const a=j*39
          const off=quiet?0:3*sin(phase*4)
          path([a-9,10+off,a,1+off,a+9,10+off]);stroke('#ff836e',4)
        }
      }else{
        const protectedNow=protectedRail===i
        const tones=protectedNow?['#8bffff','#008ca9','#003955']:
          [['#2f9379','#15614c','#043835'],['#dda657','#9f582c','#572735'],['#ff9673','#e14844','#991d34']][hits]
        box(1-w/2,-10,w-2,24,5,gradient(c.createLinearGradient(0,-10,0,14),...tones))
        stroke('#081f22',1.8)
        path([6-w/2,-8,w/2-6,-8]);stroke('#fff5b275',2)
        for(let k=0;k<3;k++){
          circle((k-1)*19,1,6,k<3-hits?cream:'#301e28');stroke('#361c24',1.5)
        }
        for(let k=0;k<hits;k++){
          const a=(k?1:-1)*56
          path([a,13,a+7,6,a-3,4,a+4,-10]);stroke('#101722',hits===1?2:4)
          if(hits===2){
            path([a+5,6,a+13,3,a+19,-6]);stroke('#702326',2)
            path([a-6,13,a+4,8,a+1,13]);fill('#061a20')
            path([a-4,9,a-11,6,a-7,1]);fill('#ffd1a6')
          }
        }
        if(i===gate){
          const aligned=frame?flightOK:guide?.eligible
          box(2-w/2,-13,w-4,30,7,gradient(c.createLinearGradient(0,-12,0,16),'#fff5b4','#ffc447','#c77410'))
          stroke(aligned?'#fff':'#ffeeb0',aligned?5:2)
          for(const j of [-1,1])shine(j*63,2,11,'#693519')
          for(let k=0;k<3;k++){
            circle((k-1)*19,1,6,k<3-hits?'#fffce1':'#3e2a38');stroke('#693519',2)
          }
          if(aligned){path([7-w/2,18,w/2-7,18]);stroke('#fff5b4',5)}
        }
        if(protectedNow){
          path([6-w/2,13,w/2-6,13]);stroke('#81ffff',4)
          for(const j of [-1,1])mend(j*84,1,7)
        }
      }
      c.restore()
    }
    for(const a of [38,762])for(const b of [38,562]){
      circle(a,b,24,'#1b1524');stroke(brass,3)
      circle(a,b,17,'#3f2731');stroke(gold)
      if(table===1){
        circle(a-3,b,12,gold);circle(a+3,b-3,11,'#3f2731');shine(a+5,b-3,7,cream)
      }else if(table===2){
        circle(a,b,8,gold)
        for(let i=0;i<8;i++)circle(a+cos(i*tau/8)*13,b+sin(i*tau/8)*13,1.8,gold)
      }else shine(a,b,14,gold)
    }
    // The line turns pink only after the second safe rebound. A broken rail
    // ends it, including rails that would break during this shot.
    if(guide){
      let a=x,b=y
      const legs=guide.dead?guide.banks:[...guide.banks,guide.end]
      for(const [i,h] of legs.entries()){
        const danger=h.wear===3,d=hypot(h.x-a,h.y-b)
        const color=danger?'#ff8b79':gate>=0&&i===0&&guide.eligible?'#ffce57':h.repair?'#83ffff':i>=2&&guide.eligible?'#ffb4db':i?'#ddfff1':'#fffddf'
        path([a,b,h.x,h.y]);stroke('#07112665',8)
        for(let s=i?10:29;s<d-6;s+=17){
          circle(a+(h.x-a)*s/d,b+(h.y-b)*s/d,i?3.1:3.9,color)
        }
        if(d>105){
          c.save();c.translate((a+h.x)/2,(b+h.y)/2);c.rotate(Math.atan2(h.y-b,h.x-a))
          path([-6,-8,4,0,-6,8]);stroke('#09172d',9);stroke(color,5)
          c.restore()
        }
        if(danger){
          circle(h.x,h.y,17,'#9b2038');stroke('#fff4d3',2)
          for(const j of [-1,1]){
            path([h.x-7,h.y-j*7,h.x+7,h.y+j*7]);stroke('#fff6de',4)
          }
        }else if(i===0&&gate>=0&&guide.eligible&&!h.repair){
          // A check at the first impact also works without the gold colour.
          circle(h.x,h.y,15,'#2c2344');stroke('#ffdf8a',3)
          path([h.x-7,h.y,h.x-2,h.y+5,h.x+8,h.y-6]);stroke(cream,4)
        }else if(h.repair){
          circle(h.x,h.y,16,'#0086a3');stroke('#97ffff',3)
          mend(h.x,h.y,9)
        }else if(h.id!==undefined){
          circle(h.x,h.y,11,h.wear===2?'#e24b48':i===1?'#bd2864':'#203339')
          stroke(i===1?'#ffbddc':cream,2.4)
          for(let j=0;j<Math.min(2,i+1);j++)circle(h.x+(i?j*8-4:0),h.y,3,cream)
        }else{
          circle(h.x,h.y,15,'#feffdb20');stroke('#feffdb77',2)
        }
        a=h.x;b=h.y
      }
    }
    if(!quiet&&frame&&trail.length){
      for(const [size,col] of [[19,charged?'#42faff97':combo>=4?'#ff83c78a':'#9af0d937'],[10,'#ecfff7a1']]){
        c.save()
        for(let i=0;i<trail.length;i++){
          const s=(i+1)/trail.length
          c.globalAlpha=s
          path([...trail[i],...(trail[i+1]||[x,y])]);stroke(col,size*s)
        }
        c.restore()
      }
    }
    for(const [i,g] of jewels.entries()){
      const a=g.x,b=g.y
      const pulse=quiet?0:sin(t*3+i*1.6)
      const targeted=guide?.takes.some(f=>f.x===a&&f.y===b)
      if(targeted){
        circle(a,b,32+pulse,'#061d2950')
        stroke(g.crown?'#ffdfef':g.repair?'#81ffff':'#ffeba0',3)
      }
      if(g.repair){
        circle(a,b,52,gradient(c.createRadialGradient(a,b,10,a,b,52),'#24ffff9f','#00efff00'))
        path([a,b-23,a+26,b+5,a,b+33,a-26,b+5]);fill('#00162599')
        path([a,b-28,a+26,b,a,b+28,a-26,b]);c.closePath()
        fill(gradient(c.createLinearGradient(a,b-26,a,b+26),'#c3ffff','#0ce4dc','#0067ae'));stroke('#beffff',2.5)
        path([a,b-26,a-14,b,a,b+26,a-25,b]);fill('#45ffff')
        path([a,b-26,a+14,b,a,b+26,a+25,b]);fill('#00899f')
        mend(a,b,11)
        shine(a+12,b-15,7+pulse*2,'#fff')
        continue
      }
      if(g.crown){
        // The ring previews a planned hit. Sparkles only appear after the real banks.
        const active=frame>0&&combo>=4&&flightOK
        circle(a,b,58,gradient(c.createRadialGradient(a,b,10,a,b,58),active?'#ff96f7ed':'#f55a9d8a','#ff389c00'))
        circle(a,b+5,25,'#00231e88')
        circle(a,b,25,'#641a57');stroke(active?'#fff':gold,active?4:2)
        for(let j=0;j<8;j++){
          const r=j*tau/8
          path([a,b,a+22*cos(r),b+22*sin(r),a+22*cos(r+tau/8),b+22*sin(r+tau/8)])
          fill(['#f26191','#da2659','#a7184d','#ff4b80','#ffaebe','#fff1e0','#fa7eba','#fc3680'][j])
        }
        path([a-14,b-8,a-7,b-2,a,b-13,a+7,b-2,a+14,b-8,a+10,b+8,a-10,b+8])
        c.closePath();fill('#ffe89e');stroke('#801940',2)
        path([a-9,b+11,a+9,b+11]);stroke('#ffeeac',3)
        if(targeted&&goldRule&&aiming&&!guide.dead){
          circle(a,b,37,'#0000');stroke('#ffe2a1',4)
          for(const j of [-1,1])shine(a+j*37,b,8,cream)
        }
        if(active){
          shine(a+19,b-19,10+pulse*3,'#fff')
          shine(a-19,b+19,10-pulse*3,'#fff')
        }else{
          box(a-20,b+18,40,19,9,'#421d38');stroke('#ffce8c',1.5)
          for(const j of [-1,1]){
            circle(a+j*8,b+27,4,j<0&&combo===2&&flightOK?cream:'#281225');stroke(cream,1.5)
          }
        }
        continue
      }
      circle(a,b,47,gradient(c.createRadialGradient(a,b,9,a,b,47),'#ffd04375','#ffdd3c00'))
      circle(a,b+5,23,'#00231e88')
      circle(a,b,24,'#763626');stroke(gold,2)
      const facets=['#fffac2','#ffd347','#f58315','#fbb12d','#ffcd3c','#fff178']
      for(let j=0;j<6;j++){
        const r=j*tau/6-Math.PI/2
        path([a,b,a+22*cos(r),b+22*sin(r),a+22*cos(r+tau/6),b+22*sin(r+tau/6)])
        fill(facets[j]);stroke(facets[j])
      }
      path([a-12,b,a,b-15,a+12,b,a,b+15]);c.closePath();fill('#ffab15');stroke(cream,2)
      shine(a,b,9,'#fffaaf')
      shine(a-13,b-15,7+pulse*3,'#fff')
    }
    if(!frame&&!lost){
      c.save();c.translate(x,y);c.rotate(angle)
      const edge=bankAt(x,y,-cos(angle),-sin(angle)).d
      const gap=22+Math.min(34,drag*.33)
      if(edge>gap+20){
        const tail=Math.min(gap+147,edge)
        path([-tail,-7,-gap,-3,-gap,3,-tail,7])
        fill(gradient(c.createLinearGradient(0,-7,0,7),'#66352a','#f7daa7','#a46738'))
        box(-gap-8,-4,9,8,2,'#fff2c8');box(-gap,-4,4,8,1,'#73cee0')
      }
      c.restore()
    }
    if(!lost){
      if(charged){
        circle(x,y,23,'#13ffff51');stroke('#90ffff',4)
      }
      circle(x+3,y+6,18,'#0014167f')
      circle(x,y,16,gradient(c.createRadialGradient(x-6,y-8,1,x,y,17),'#fff','#fffde8','#dbe7db','#669699'));stroke('#114734',1)
      circle(x-5,y-7,4,'#fff')
    }
    for(const f of flashes){
      c.save()
      const progress=f.age/38
      c.globalAlpha=(1-progress)**1.5
      const radius=quiet?28:12+(f.crown?145:f.gone?96:62)*(1-(1-progress)**3)
      circle(f.x,f.y,radius,'#fcfff112');stroke(f.color,f.crown?6:3)
      if(f.repair)mend(f.x,f.y,13)
      const count=f.crown?14:f.gone?12:7
      if(!quiet)for(let i=0;i<count;i++){
        const a=i*tau/count,r=radius*(.75+.3*(i%2))
        const ax=f.x+cos(a)*r,by=f.y+sin(a)*r
        if(f.gone){
          const s=8*(1-progress)
          path([ax-s,by+s,ax,by-s,ax+s,by]);fill(f.color)
        }else shine(ax,by,(f.crown?11:7)*(1-progress),i%2?f.color:cream)
      }
      c.restore()
    }
    // One score tag per shot, never one label per collision.
    if(!lost&&(frame||receipt)&&(winnings||combo>1)){
      c.save()
      const tail=receipt?1-receipt/36:0
      const lift=quiet?0:tail*tail*96
      const px=Math.max(80,Math.min(720,x)),py=Math.max(26,y-52)
      const burst=quiet?0:Math.max(0,1-lastHit/10)
      const label=winnings?'+'+winnings:'×'+combo
      c.globalAlpha=receipt?Math.min(1,receipt/16):1
      c.translate(px,Math.max(26,py-lift));c.scale(1+burst*.15,1+burst*.15)
      c.font='900 29px system-ui';c.textAlign='center'
      const w=c.measureText(label).width+29
      const accent=combo>=4?'#ffc9eb':gold
      box(-w/2,-21,w,42,21,'#101427ed');stroke(accent,2)
      c.fillStyle=accent;c.fillText(label,0,10)
      c.restore()
    }
    c.restore()
  }
  return {step,draw,read,bot,forecast:()=>frame||lost?null:project(angle,eligible(angle))}
}
