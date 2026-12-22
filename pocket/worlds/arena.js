// Orthographic battle vignette. The duel owns every result; this module only
// stages the resolved turn. Restoring a saved round must never replay its hit.
import {eased,softBox,softRod,softStone} from './soft.js'
import {spellLayer,responds,beat,battleTime,motion,actionAge} from './spells.js'
import {animate} from './actor.js'
import {parrySprite,counterTime} from './parry.js'

export function arena({scene,camera,THREE:T,hero,actor,c}){
  const group=(parent,x=0,y=0,z=0)=>{const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
  const cache=new Map()
  const ball=new T.SphereGeometry(1,18,12),box=softBox(T),pole=softRod(T,1,1,1,20)
  const make=(g,geo,col,x,y,z,w=1,h=1,d=1,lit=true)=>{
    const key=col+':'+lit
    if(!cache.has(key))cache.set(key,lit?new T.MeshStandardMaterial({color:col,roughness:.75}):new T.MeshBasicMaterial({color:col}))
    const o=new T.Mesh(geo,cache.get(key));g.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o
  }
  const ell=(g,col,...a)=>make(g,ball,col,...a)
  const block=(g,col,...a)=>make(g,box,col,...a)
  const rod=(g,col,a,b,r=.04,lit=true)=>{
    const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p)
    const o=make(g,pole,col,...p.lerp(q,.5).toArray(),r,v.length(),r,lit)
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
  }
  // Batch repeated scenery in local space, with one material per shading mode.
  function batch(g){
    g.updateMatrixWorld(true)
    const inv=new T.Matrix4().copy(g.matrixWorld).invert(),parts=[]
    for(const lit of [false,true]){
      const positions=[],colors=[],normals=[]
      g.traverse(o=>{
        if(!o.isMesh||!!o.material.isMeshStandardMaterial!==lit)return
        const world=inv.clone().multiply(o.matrixWorld),nmat=new T.Matrix3().getNormalMatrix(world)
        const geo=o.geometry,pos=geo.attributes.position,n=geo.attributes.normal,v=new T.Vector3(),col=o.material.color
        for(let i=0;i<(geo.index?.count??pos.count);i++){
          const j=geo.index?geo.index.getX(i):i
          eased(v.fromBufferAttribute(pos,j),geo,j,world).applyMatrix4(world);positions.push(v.x,v.y,v.z)
          v.fromBufferAttribute(n,j).applyNormalMatrix(nmat);normals.push(v.x,v.y,v.z)
          colors.push(col.r,col.g,col.b)
        }
      })
      if(!positions.length)continue
      const geo=new T.BufferGeometry()
      for(const [name,data] of [['position',positions],['normal',normals],['color',colors]])geo.setAttribute(name,new T.Float32BufferAttribute(data,3))
      parts.push(new T.Mesh(geo,lit?new T.MeshStandardMaterial({vertexColors:true,roughness:.75}):new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
    }
    g.clear();g.add(...parts)
  }
  const sky=(top,base)=>{
    const panel=new T.PlaneGeometry(26,16)
    const tint=new T.Color(top),shade=new T.Color(base)
    panel.setAttribute('color',new T.Float32BufferAttribute([tint,tint,shade,shade].flatMap(a=>a.toArray()),3))
    const o=new T.Mesh(panel,new T.MeshBasicMaterial({vertexColors:true}));o.position.z=-27;scene.add(o)
  }

  const {biome,rival,friends}=c.saga,harbor=biome==='harbor',grove=biome==='grove'
  const pi=Math.PI,sides=[-1,1],accent=c.accent,mint='#8bffd6',gold='#ffd76e',ivory='#fff4cd'
  const ink=harbor?'#372c50':grove?'#153b3e':'#242344'
  const random=i=>{const a=Math.sin((c.seed||1)*8.34+i*37.81)*46532.12;return a-Math.floor(a)}
  const rock=softStone(T,new T.DodecahedronGeometry(1)),cone=new T.ConeGeometry(1,1,18)
  const bg=group(scene),ground=group(scene),floaters=[],spouts=[]
  const kite=group(scene,9.17,3.8,-6)
  const skyColor=harbor?'#c06f99':grove?'#429f96':'#354898'
  sky(new T.Color(c.sky).lerp(new T.Color(skyColor),.62),harbor?'#ffeb99':grove?'#ffe9a3':'#f3adc4')
  // Soft radial illumination and cast shadows, in the camera-facing plane.
  const quad=new T.PlaneGeometry(2,2)
  function glow(x,y,z,w,h,color,opacity,shadow=false){
    const material=new T.ShaderMaterial({
      uniforms:{tone:{value:new T.Color(color)},opacity:{value:opacity}},
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;uniform vec3 tone;uniform float opacity;void main(){float a=1.-smoothstep(.0,1.,2.*length(v-.5));gl_FragColor=vec4(tone,a*opacity);}',
      transparent:true,depthWrite:false,blending:shadow?T.NormalBlending:T.AdditiveBlending
    })
    const o=new T.Mesh(quad,material)
    o.position.set(x,y,z);o.scale.set(w,h,1);scene.add(o);return o
  }
  function triangle(parent,color,pts){
    const attr=new T.Float32BufferAttribute(pts.flat(),3)
    const shape=new T.BufferGeometry();shape.setAttribute('position',attr)
    shape.computeVertexNormals()
    const o=make(parent,shape,color,0,0,0,1,1,1,false);o.material.side=T.DoubleSide
  }
  const lamp=(x,y,z,col)=>{
    block(bg,ink,x,y,z,.42,.78,.39,false)
    block(bg,col,x,y,z+.23,.32,.6,.05,false)
    for(const d of sides)block(bg,ink,x,y+d*.37,z,.53,.1,.6,false)
    block(bg,ink,x,y-.62,z,.046,.48,.12,false)
    glow(x,y,z+.32,1.1,1.25,col,.37)
  }
  const outline=draw=>{const p=new T.Shape();draw(p);return new T.ShapeGeometry(p,16)}
  const back=outline(p=>{p.moveTo(-1.06,0);p.bezierCurveTo(-1.1,.3,-.7,.5,-.25,.47);p.bezierCurveTo(-.12,.46,-.02,.45,.08,.41);p.quadraticCurveTo(.2,.5,.32,.52);p.quadraticCurveTo(.26,.42,.3,.32);p.bezierCurveTo(.6,.2,.78,.1,.9,0);p.lineTo(-1.06,0)})
  const jaw=outline(p=>{p.moveTo(-1.06,0);p.quadraticCurveTo(-1.07,.1,-1.02,.16);p.bezierCurveTo(-.8,.06,-.55,.1,-.32,0);p.lineTo(-1.06,0)})
  const flukes=outline(p=>{p.moveTo(1.2,0);p.quadraticCurveTo(1.27,.2,1.29,.36);p.quadraticCurveTo(1.06,.4,.92,.62);p.quadraticCurveTo(1.16,.64,1.34,.52);p.quadraticCurveTo(1.54,.64,1.78,.6);p.quadraticCurveTo(1.62,.38,1.4,.35);p.quadraticCurveTo(1.38,.16,1.42,0);p.lineTo(1.2,0)})
  function harborScene(){
    const sunX=1.23
    make(bg,new T.CircleGeometry(1.85,96),'#fff5b0',sunX,3.21,-21,1,1,1,false)
    glow(sunX,3.35,-20,5.6,5.6,'#ffd979',.48)
    for(let i=0;i<18;i++){
      const x=-13+random(i)*26,y=1.6+random(i+21)*5.5,w=.7+random(i+51)*2.1
      ell(bg,i%3?'#ffc191':'#eba28d',x,y,-19,w,.066+.042*random(i+92),.05,false)
    }
    for(let i=0;i<15;i++){
      const x=-13+i*1.9
      make(bg,rock,'#a57386',x,.04,-18,2.4,.46+random(i+30)*1.2,.9,false)
      make(bg,rock,'#775f81',x,.1,-17,2.48,.21+random(i+57)*.9,.9,false)
    }
    block(bg,'#41728c',0,-3.76,-15,27,8.35,.2,false)
    for(let i=0;i<120;i++){
      const x=random(i+60)*26-13,y=.38-random(i+210)*4
      const sunlit=Math.abs(x-sunX)<.82+random(i+500)*1.4
      block(bg,sunlit?'#ffce98':i%3?'#5c91a0':'#38607e',x,y,-14,.27+random(i+380)*1.12,.025+random(i+210)*.048,.08,false)
    }
    // A striped lighthouse with an iron lantern gallery, steps and a quay.
    const x=-9.31
    for(const [dx,y,w,h,z] of [[-2.3,-.75,1.5,.6,-8],[2.35,-.78,1.4,.55,-8],[-1.35,-.45,1.7,.8,-7.9],[1.3,-.5,1.75,.78,-7.8],[0,-.3,2.1,.8,-8.1],[-.3,-.95,2.6,.55,-7.2],[2.9,-1,.75,.32,-7],[-3.1,-1,.8,.34,-7]])make(bg,rock,dx<0?'#6d5a78':'#5b4a6b',x+dx,y+.2,z,w,h,.9)
    for(let i=0;i<5;i++){
      const w=.99-i*.081
      make(bg,softRod(T,w-.081,w,.84,20),i%2?'#b74844':'#fce4c1',x,.85+i*.84,-8)
      if(i%2===0)block(bg,ink,x,.93+i*.84,-6.96,.21,.38,.16,false)
    }
    block(bg,ink,x,4.68,-8,1.82,.18,1,false)
    block(bg,ink,x,5.13,-8,1.18,.92,1,false)
    block(bg,ivory,x,5.18,-7.2,.86,.54,.11,false)
    make(bg,cone,'#964256',x,5.91,-8,.9,.82,.9)
    glow(x,5.18,-6.7,1.42,1.42,gold,.5)
    for(let i=0;i<4;i++){
      const m=[-3.1,-.53,3.37,9.34][i],y=.11-.48*random(i+23),h=i===3?2.16:.79
      block(bg,ink,m,y,-10,h*1.39,.19,.3,false)
      block(bg,ink,m,y+h*.54,-10,.055,1.27*h,.13,false)
      triangle(bg,'#ffe7b0',[[m+.04,y+.17,-10],[m+.08,y+1.17*h,-10],[m+.7*h,y+.17,-10]])
      triangle(bg,'#db7967',[[m-.04,y+.17,-10],[m-.04,y+.94*h,-10],[m-.45*h,y+.17,-10]])
    }
    for(let i=0;i<2;i++){
      const x=[.9,3.2][i],s=i?.48:.89
      for(let j=0;j<7;j++)spouts.push({o:ell(scene,'#ccfffd',x,-.76,-7.2,.04,.05,.04,false),i,j,x,s})
      // A back that breaks the surface, then the flukes a length behind.
      make(bg,back,'#243a5b',x,-.92,-8,s,s,1,false)
      make(bg,jaw,'#6f8fb3',x,-.92,-7.9,s,s,1,false)
      make(bg,flukes,'#243a5b',x,-.92,-8,s,s,1,false)
      ell(bg,ivory,x-.62*s,-.92+.17*s,-7.7,.034,.034,.03,false)
      for(const [dx,w] of [[-.1,1.25],[1.3,.42]])block(bg,'#8fb8c8',x+dx*s,-.93,-7.6,w*2*s,.03,.04,false)
    }
    for(let d of sides){
      for(let j=0;j<3;j++){
        const x=d*(8.56+j*1.57),h=1.25+j*.52
        block(bg,'#654955',x,-1.47+h*.5,-4,.37,h,.36)
        block(bg,'#e6aa72',x,h-1.52,-4,.49,.11,.44)
        if(j)rod(bg,'#704f62',[x-1.57*d,h-2.39,-4],[x,h-1.92,-4],.069)
      }
    }
  }
  function groveScene(){
    glow(.4,2.7,-19,8,7,'#ffd58c',.66)
    for(let i=0;i<31;i++){
      const x=-13+i*.9,height=8+random(i)*7
      block(bg,'#5d9985',x,2,-18,.13+random(i+11)*.4,height+8,.42,false).rotation.z=(random(i+39)-.5)*.12
      make(bg,rock,'#448979',x,-1.32,-15,2,1.2+random(i+41)*1.88,.8,false)
    }
    block(bg,'#326563',0,-5.27,-12,28,5.63,.24,false)
    for(let i=0;i<34;i++){
      const tx=13-random(i+45)*26
      block(bg,'#64a18c',tx,-3.56-3.74*random(i+93),-11,.33+random(i+99)*1.3,.047,.03,false)
    }
    for(const d of sides){
      for(let j=0;j<3;j++){
        const x=d*(8.61+j*1.05),y=-1.24+.14*Math.sin(j),r=.56+random(j+191)*.24
        for(let l=-1;l<=1;l++)ell(bg,l===0?'#ff9b37':'#e57829',x+l*.42*r,y,-2.62-Math.abs(l)*.1,.58*r,r*.83,.52*r)
        rod(bg,'#3b704a',[x,y+.72*r,-2.62],[x+d*.14,y+1.22*r,-2.62],.08)
        ell(bg,'#78bb5e',x+d*.22,y+r*.99,-2.61,.26,.115,.15).rotation.z=d*.45
      }
    }
    // A dulled vermilion mountain gate, framed by bent trunks and hanging lights.
    for(const d of sides){
      block(bg,'#984944',d*2.08,.17,-11,.38,6.12,.36)
      block(bg,'#733a3b',d*2.08,.15,-11,.58,.68,.44)
      rod(bg,'#3b4341',[0,3.19,-10],[d*2.73,3.35,-10],.23)
      rod(bg,'#3b4341',[d*2.73,3.35,-10],[d*3.23,3.63,-10],.24)
      rod(bg,ink,[d*1.36,2.45,-9.6],[d*1.36,1.86,-9.6],.025,false)
      lamp(d*1.36,1.51,-9.6,'#ffe392')
    }
    block(bg,'#d67550',0,2.55,-10,5.6,.24,.51)
    for(const d of sides){
      const tree='#443543'
      rod(bg,tree,[d*10.54,-2,-7],[d*10.1,2.37,-7],.97)
      rod(bg,tree,[d*10.1,2.07,-7],[d*8.46,4.82,-7],.62)
      rod(bg,tree,[d*8.46,4.82,-7],[d*3.6,6.61,-7],.36)
      rod(bg,tree,[d*9.18,3.37,-7],[d*11.74,5.12,-7],.33)
      for(let i=0;i<26;i++){
        const x=d*(3+random(i+100)*9.4),h=7.49-Math.abs(x)*.24+random(i+220)*1.4
        make(bg,rock,i%3?'#196359':'#2f8160',x,h,-6,1.87,1.13,.97)
        make(bg,rock,i%3?'#f6928c':'#ef657d',x,h-.82,-5,.56+random(i+140),.42+random(i+162)*.45,.58)
      }
      for(let i=0;i<17;i++){
        const x=d*(random(i+39)*12)
        make(bg,rock,i%3?'#205452':'#356456',x,-1.9,-4,.9,1.3*random(i+124)+.77,.91)
        ell(bg,'#84bc62',x,-.82,-3,.14,.56,.14).rotation.z=1-random(671+i)*2
      }
      rod(bg,ink,[d*8.76,4.67,-4],[d*8.76,2.62,-4],.032)
      lamp(d*8.76,2.4,-3.7,'#ff934d')
    }
  }
  function summitScene(){
    make(bg,new T.CircleGeometry(1.28,96),ivory,-1.37,4.05,-22,1,1,1,false)
    glow(-1.37,4.05,-21,3.1,3.1,'#93edff',.63)
    for(let i=0;i<72;i++){
      const r=.014+random(i+702)*.037
      block(bg,ivory,-12+random(i+221)*24,random(i+551)*5.47+2,-20,r,r,.03,false).rotation.z=.785
    }
    for(let i=0;i<12;i++){
      const x=i*2.7-14,h=1.72+3.1*random(i+457),w=1.93+2.64*random(i+91),z=-16+i*.18
      triangle(bg,'#53679c',[[x-w,-3,z],[x,h,z],[x+w,-3,z]])
      triangle(bg,'#384579',[[x-.21,-3,z+.03],[x,h,z+.03],[x+w,-3,z+.03]])
      triangle(bg,'#c7e4f0',[[x-w*.28,h-(h+3)*.28,z+.06],[x,h,z+.06],[x+w*.31,h-(h+3)*.31,z+.06]])
      triangle(bg,'#93b7e0',[[x-.08,h-(h+3)*.24,z+.09],[x,h,z+.09],[x+w*.31,h-(h+3)*.31,z+.09]])
    }
    for(let i=0;i<25;i++){
      const x=i*1.13-13,h=(.62+Math.abs(x)*.136)*(.59+random(i+13)*.51)
      block(bg,'#26314b',x,-1,-11,.14,2,.19,false)
      for(let j=0;j<3;j++){
        const w=(.64-j*.12)*h
        make(bg,cone,'#273960',x,-1.34+h*(.48+j*.49),-10,w,h,w,false)
        make(bg,cone,'#89bcd2',x,-1.26+h*(.58+j*.49),-10,w*.63,h*.61,w*.63,false)
      }
    }
    block(bg,'#4d629a',0,-5.24,-11,28,5.5,.4,false)
    for(let i=0;i<19;i++)make(bg,rock,'#a4cfe4',i*1.54-14,-2.85,-8,2,.6+random(i+961)*.52,.83,false)
    // The rescue kite, tethered to the pole on the right.
    const top=[-.24,1.24,0],bottom=[.25,-1.51,0],middle=[0,0,0]
    for(const dir of sides){
      const edge=[dir,dir*.21,0]
      triangle(kite,dir>0?'#f68857':'#ffc663',[middle,edge,top])
      triangle(kite,dir>0?'#e35249':'#ffb545',[bottom,edge,middle])
    }
    rod(kite,ivory,bottom,[.98,-3.38,0],.023,false)
    for(let i=0;i<3;i++)for(const d of sides){
      const x=.41+i*.19,y=-1.94-i*.46
      triangle(kite,i===1?ivory:gold,[[x,y,0],[x+d*.16,y+.14,0],[x+d*.22,y-.04,0]])
    }
    batch(kite)
    for(const d of sides){
      rod(bg,ink,[d*10.2,-2,-7],[d*10.12,3.88,-7],.094)
      ell(bg,gold,d*10.12,3.86,-7,.132,.16,.13)
      for(let j=0;j<6;j++){
        const x=d*(10.14+j*.42),y=3.54-j*.31
        rod(bg,ink,[x,y,-7],[x+d*.42,y-.31,-7],.035)
        triangle(bg,[gold,'#e47179','#77e8e4'][j%3],[[x,y,-7],[x+d*.36,y-.25,-7],[x+d*.29,y-.66,-7]])
      }
    }
  }
  if(harbor)harborScene();else if(grove)groveScene();else summitScene()
  batch(bg)
  // Twin stone arches. Joints, keystones, weathered tiles and small mineral
  // veins are geometry, not image assets. Batch the immutable masonry once.
  const stone=harbor?['#805869','#9b6b72','#875a63']:grove?['#385655','#59806b','#415e59']:['#49547a','#626896','#54618c']
  const rim=harbor?'#e6a970':grove?'#c5c172':'#a3d8f6'
  for(const d of sides){
    const x=d*5.82
    for(let i=0;i<19;i++){
      const a=i/18*pi
      block(ground,stone[i%3],x+5.25*Math.cos(a),-7.9+5.25*Math.sin(a),-.2,1.04,.95,1.1).rotation.z=a
      const tx=i/18*11.68-5.84
      const h=Math.max(.12,5.39-Math.sqrt(Math.max(0,5.61*5.61-tx*tx)))
      block(ground,stone[(i+2)%3],x+tx,-2.52-h*.5,-.77,.67,h+.34,.72)
    }
    block(ground,ink,x,-2.61,0,11.66,.47,1.06)
    block(ground,rim,x,-2.35,.18,11.67,.08,1.47)
    for(let j=0;j<12;j++){
      const tx=x+(j-5.5)*.97
      block(ground,stone[j%3],tx,-2.15,.2,.947,.43,1.47)
      block(ground,rim,tx,-1.92,.17,.948,.096,1.45)
      for(let k=0;k<4;k++)block(ground,stone[(j+1)%3],tx+random(j*4+k)*.76-.38,-2.29+.26*random(j+104+k),.948,.04+random(k+j)*.11,.037,.04).rotation.z=.22
    }
    block(ground,ink,x,-2.73,.54,.88,.88,1.35).rotation.z=pi/4
    block(ground,accent,x,-2.73,1.24,.46,.46,.04,false).rotation.z=pi/4
    for(let j=0;j<19;j++){
      const tx=d*(8.22+random(j+872)*3.94),w=.15+random(j+912)*.42
      if(grove){
        ell(ground,j%2?'#7bba59':'#417454',tx,-1.82,-.5,.105,w+.18,.11).rotation.z=random(411+j)*1.8-.9
        if(j%3===0)ell(ground,'#ffb3bb',tx,-1.65+w,-.53,.125,.11,.14)
      }else if(harbor){
        make(ground,rock,j%2?'#915e59':'#735669',tx,-2,-1.3,w,w*.9,w)
      }else ell(ground,'#e1f4ff',tx,-1.84,.12,w+.27,w*.6,w)
    }
  }
  block(ground,stone[0],0,-6.46,-.18,1.13,7.99,1.3)
  block(ground,ink,0,-2.13,.77,.71,.24,.55)
  block(ground,accent,0,-2.12,1.06,.22,.22,.035,false).rotation.z=pi/4
  batch(ground)
  // Backlight from the setting sun, forest canopy or snow.
  const edgeLight=new T.DirectionalLight(harbor?0xffbe88:grove?0xbcffcf:0xbadfff,1.68)
  edgeLight.position.set(1,2,-6);scene.add(edgeLight)
  const foe=actor(rival.kind,rival.color),helpers=friends.map(a=>actor(a.kind,a.color))
  scene.add(foe,...helpers)
  const shadows=sides.map(d=>glow(d*5.8,-1.82,1.12,1.84,.27,'#0e0716',.81,true))
  const leafGeo=new T.OctahedronGeometry(1)
  for(let i=0;i<17;i++){
    const hue=harbor?ivory:grove?(i%2?'#ffaa9f':'#ffe993'):'#eafaff'
    const o=make(scene,leafGeo,hue,0,0,-3,.062,.047,.048,false)
    if(grove)o.scale.set(.12,.059,.054)
    floaters.push(o)
  }
  // Active effects are allocated just once. Animation only changes transforms,
  // visibility and shader parameters. No timers can outlive a paused round.
  const showParry=parrySprite(T,scene,accent)
  const flash=glow(0,.3,4.4,2,2,gold,.34)
  const healing=glow(-5.8,.66,3.8,2.4,3.3,mint,.35)
  const barrier=group(scene)
  const ringGeo=new T.TorusGeometry(1,.038,10,36)
  make(barrier,ringGeo,mint,0,0,0,1.05,2.68,.7,false)
  make(barrier,ringGeo,ivory,0,0,0,.92,2.39,.7,false)
  const crystal=make(barrier,leafGeo,mint,0,0,0,.37,.73,.23,false)
  const panes=new T.Mesh(ball,new T.MeshBasicMaterial({color:'#53f5f2',opacity:.25,depthWrite:false,transparent:true}))
  panes.scale.set(.97,2.58,.65);barrier.add(panes)
  const impact=Array.from({length:18},(_,i)=>make(scene,leafGeo,[accent,ivory,gold][i%3],0,0,5,.12,.17,.1,false))
  const film=spellLayer(T,scene,accent),clock=battleTime(),reduction=matchMedia('(prefers-reduced-motion: reduce)')
  const dove=group(scene)
  ell(dove,ivory,0,0,0,.73,.42,.34)
  ell(dove,ivory,.49,.32,.11,.34,.34,.28)
  ell(dove,ink,.61,.41,.38,.07,.07,.06,false)
  make(dove,cone,gold,.88,.28,.13,.115,.39,.14,false).rotation.z=-pi/2
  for(const d of sides){
    ell(dove,ivory,-.69,d*.1,-.12,.51,.141,.15).rotation.z=-d*.26
    rod(dove,mint,[.88,.26,.12],[1.33,-.15,.12],.036)
    ell(dove,mint,1.24,-.08+d*.15,.12,.225,.084,.085).rotation.z=.46*d
  }
  batch(dove)
  const wing=group(dove)
  for(let i=0;i<4;i++)ell(wing,ivory,-.39+.154*i,.39+.093*i,.39,.136,.66,.11).rotation.z=.98-.17*i
  batch(wing)
  const peaceLight=glow(0,2.31,.43,3.5,3.5,'#fff8c4',.43)
  const sat=v=>Math.max(0,Math.min(1,v))
  const smooth=v=>{const x=sat(v);return x*x*(3-2*x)}
  const hump=(v,a,b)=>Math.sin(pi*sat((v-a)/(b-a)))
  const pulse=(v,a,b,c)=>smooth((v-a)/(b-a))-smooth((v-b)/(c-b))
  const left=-5.8,right=5.8,feet=-1.79
  return function update(s,t,dt){
    const d=s.duel
    if(!d)return
    const age=actionAge(d,clock(s,t)),calm=reduction.matches,pose=beat(d,age,calm)
    // Keep the contact pose on screen without extending the command lock.
    if(Number.isFinite(s.time))t=s.time
    if(calm)t=0
    const act=d.last,peace=d.outcome==='peace'
    const {sweep,vault,altitude}=motion(d,calm?1:pose)
    const strike=act==='strike',assist=act==='assist',guard=act==='guard'
    const foeAttack=responds(d)
    const attack=age<.62&&!peace
    const cast=attack&&!calm?pulse(pose,0,.148,.34):0
    const dodge=attack&&foeAttack&&!calm?pulse(pose,.32,.451,.611):0
    const dealt=attack&&d.dealt>0?calm?.4:pulse(pose,.198,.257,.396):0
    const taken=attack&&d.taken>0?calm?.4:pulse(pose,.447,.489,.607):0
    const ready=peace?0:1,distress=d.outcome==='lost',defeated=d.outcome==='won'
    const drop=defeated||distress?calm?1:smooth((age-(defeated?.256:.447))/.15):0
    const wind=attack&&!calm&&!guard&&act!=='tonic'?hump(age,0,.095):0
    const lunge=strike&&attack&&!calm?pulse(pose,.048,.198,.349):0
    const rebound=foeAttack&&attack&&!calm&&d.previousMove!=='storm'?pulse(pose,.328,counterTime,.608):0
    const gust=foeAttack&&attack&&!calm&&d.previousMove==='storm'?pulse(age,.252,.331,.495):0
    const brace=guard&&foeAttack&&attack&&!calm?pulse(age,.431,.476,.607):0
    const meet=peace?calm?1:smooth(age/.56):0
    const shielding=guard||assist
    const counterX=shielding?-3.51:-4.6
    const heroX=left+5.46*sweep+6.84*lunge-.37*wind+.42*(strike?0:cast)-.51*taken-.29*brace+meet*3.13
    const foeX=right+(act==='power'?1.31:.62)*dealt-(shielding?6:6.83)*rebound-.62*dodge-.39*gust-meet*3.13
    const healWindow=attack&&d.healed>0&&age<.41
    const stance=(model,x,dir,fall,lift,lean,motion,stage)=>{
      model.position.set(x,feet+lift,2.43)
      model.rotation.set(0,dir*(.585+.19*motion-.27*meet),dir*(lean-.021*Math.sin(t*3)*ready-.14*fall),'ZXY')
      const scale=3.12
      model.scale.set(scale,scale*(1-.18*fall+.012*Math.sin(t*2.8+dir)),scale)
      model.userData.pose=fall>.5?'sit':(guard||sweep>.45)&&dir===1&&attack?'guard':'stand'
      model.userData.speed=motion
      const leading=dir===1
      model.userData.hand=dir
      model.userData.brace=leading?brace:0
      model.userData.reach=leading?Math.max(lunge,sweep):Math.max(gust,rebound)
      model.userData.mood=peace?'glad':
        (leading?d.taken&&age>=counterTime&&age<.603:d.dealt&&age>=.198&&age<.37)||fall>.4?'hurt':
        drop>.76?'glad':
        leading&&healWindow?'glad':
        motion>.02||guard&&leading&&attack?'brave':
        leading&&d.hp<=d.maxHp*.26||!leading&&d.foe<=d.maxFoe*.26?'doubt':
        leading?'listen':d.move==='rest'?'idle':'brave'
      animate(model,stage,calm?0:t+pose-age)
      const shade=shadows[dir===1?0:1]
      shade.position.x=x;shade.scale.x=1.94-.46*lift
    }
    stance(hero,heroX,1,distress?drop:0,.4*sweep+.62*lunge+.14*taken,.09*wind-.16*cast+.14*taken+.078*brace,cast,Math.min(2,s.stage))
    stance(foe,foeX,-1,defeated?drop:0,.48*rebound+.15*dealt,-.16*dodge+.14*dealt-.089*gust,Math.max(dodge,gust),2)
    for(let i=0;i<helpers.length;i++){
      const ally=helpers[i]
      ally.visible=assist&&i===d.helper&&age<.609
      if(!ally.visible)continue
      const peek=calm?1:pulse(age,0,.115,.601)
      ally.position.set(-11.1+2.32*peek+10.98*vault,feet+altitude*.075+(calm?0:.4*hump(age,0,.45)),vault>.55?3.7:1.53)
      ally.scale.setScalar(2.07*peek+.39*vault);ally.rotation.y=.72
      ally.userData.pose='fly';ally.userData.speed=1;ally.userData.mood=d.healed?'glad':'brave';animate(ally,0,t)
    }
    barrier.visible=attack&&(calm&&shielding||assist&&foeAttack&&age>.32||!shielding&&d.previousMove==='guard'&&(strike||act==='power'))&&age<.604
    if(barrier.visible){
      const size=calm?1:shielding?smooth(age/.088)*(1-smooth((age-(d.taken>0?.369:.51))/.097)):pulse(age,.05,.194,.38)
      barrier.position.set(shielding?-3.63:3.72,.69,4.62)
      barrier.scale.setScalar(size);crystal.rotation.y=calm?0:age*10
    }
    const heal=attack&&d.healed>0&&age<.49
    healing.visible=heal;healing.material.uniforms.opacity.value=calm?.3:.35*hump(age,0,.49)
    film(d,age,pose,counterX,heroX,foeX,calm)
    const second=age>.36,phase=age-(second?counterTime:.198)
    const impactX=second?counterX:d.previousMove==='guard'?3.69:4.54
    const blocked=showParry(d,calm&&attack?.51:age,counterX)
    const isHit=!calm&&!blocked&&attack&&(second?foeAttack:d.dealt>0)&&phase>=0&&phase<.169
    flash.visible=isHit
    if(isHit){
      flash.position.set(impactX,.64,4.9);flash.material.uniforms.opacity.value=.54*hump(phase,0,.168)
    }
    for(let i=0;i<impact.length;i++){
      const o=impact[i]
      o.visible=peace||isHit&&!second&&d.last==='strike'
      if(!o.visible)continue
      const q=peace?(t*.36+i*.173)%1:sat(phase/.171),a=i*2.3999,r=(1.03+random(i)*1.38)*Math.sqrt(q)
      if(peace)o.position.set((random(i+47)-.5)*6.32+.23*Math.sin(q*7),-.9+5.81*q,4.86)
      else o.position.set(impactX+r*Math.cos(a),.75+r*Math.sin(a)-q*q*.43,5.19)
      o.rotation.z=a;o.scale.setScalar((peace?.117:.177)*Math.sin(pi*q));o.scale.x*=peace?.57:2.27
    }
    dove.visible=peace;peaceLight.visible=peace
    if(peace){
      dove.position.set(-.31,1.59+meet*.92+.12*Math.sin(t*3.7),3.1)
      dove.scale.setScalar(1.13*meet);wing.rotation.x=.93*Math.sin(t*12)
    }
    if(!harbor&&!grove){
      const swing=.085*Math.sin(t*1.35)+.021*Math.sin(t*3.6)
      kite.rotation.z=swing
      kite.position.x=9.17-3.38*Math.sin(swing)
      kite.position.y=3.8-.98*Math.sin(swing)-3.38*(1-Math.cos(swing))
    }
    for(const {o,i,j,x,s:size} of spouts){
      const q=((t+i*.38+j*.046)%3.68)/.87
      o.visible=q<1
      if(o.visible)o.position.set(x-.29*size+(j%2?1:-1)*q*q*.54*size,-.65+size*3.71*q*(1-q),-7.25)
    }
    floaters.forEach((v,i)=>{
      const x=-13+(random(i+47)*26+t*(harbor?.48:.31))%26
      const y=harbor?-.65+random(i+93)*1.06:6.38-(random(i+43)*8.57+t*(grove?.48:.82))%8.57
      v.position.set(x+.29*Math.sin(t+i),y,-3);v.rotation.set(t+i,.71*i,i+t*.92)
    })
  }
}
