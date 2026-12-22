// One coloured mesh per character. Each rigid part owns a contiguous vertex range.
// Authored in local metres, +Z forward. World movement belongs to the cartridge.
import {eased,softBox,softRod} from './soft.js'
import * as T from 'three'

const navy=0x17223f, coal=0x171629, blue=0x304875, milk=0xfff0ce, ice=0xe6fcff,
  orange=0xf45630, brass=0xffbc39, mint=0x40f3d9, pink=0xf07f7b, cocoa=0x793f38,
  skin=0xffb378, violet=0x7151ce, teal=0x117894, pi=Math.PI, signs=[-1,1]
const rigs=new WeakMap()
// Spun, bevelled pieces keep one draw per figure. All pivots remain in
// the authored space, including those used by the low resolution exporter.
const spun=profile=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),20).toNonIndexed()
const unit={
  cap:spun([[0,-.50],[.39,-.49],[.46,-.34],[.5,-.05],[.48,.21],[.42,.37],[.28,.47],[0,.5]]),
  band:spun([[0,-.5],[.436,-.5],[.49,-.40],[.5,-.27],[.5,.27],[.49,.4],[.436,.50],[0,.5]]),
  coat:spun([[0,-.5],[.43,-.5],[.493,-.437],[.495,-.35],[.447,-.15],[.468,.14],[.46,.31],[.36,.45],[.19,.49],[0,.5]]),
  block:softBox(T).toNonIndexed(),
  soft:new T.SphereGeometry(.5,20,13).toNonIndexed(),
  round:new T.SphereGeometry(.5,14,9).toNonIndexed(),
  cone:new T.ConeGeometry(.5,1,18).toNonIndexed(),
  disc:softRod(T,.5,.5,1,20).toNonIndexed(),
  flare:softRod(T,.38,.5,1,20).toNonIndexed(),
  rim:new T.TorusGeometry(.44,.06,10,32).toNonIndexed()
}
function sculpture(){
  const coords=[],colors=[],parts=[],smooth=[],matrix=new T.Matrix4(),e=new T.Euler(),v=new T.Vector3(),rgb=new T.Color()
  function joint(name,x,y,z=0){
    const part={name,x,y,z,start:coords.length}
    parts.push(part)
    return part
  }
  function shape(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    matrix.makeRotationFromEuler(e.set(rx,ry,rz)).scale(v.set(w,h,d)).setPosition(x,y,z)
    rgb.set(c)
    smooth.push({start:coords.length,geometry:g,normal:new T.Matrix3().getNormalMatrix(matrix)})
    const a=g.attributes.position
    for(let i=0;i<a.count;i++){
      eased(v.fromBufferAttribute(a,i),g,i,matrix).applyMatrix4(matrix)
      coords.push(v.x,v.y,v.z)
      colors.push(rgb.r,rgb.g,rgb.b)
    }
  }
  function finish(crownHeight=0){
    // Scale around the collar before normalization. The mesh, facial pivots
    // and discrete eye anchors used by the pixel atlas keep the same transform.
    const crown=parts.findIndex(p=>p.name==='head'),pivot=parts[crown].y,size=1.135
    for(let i=parts[crown].start;i<coords.length;i+=3){
      coords[i]*=size;coords[i+1]=pivot+(coords[i+1]-pivot)*size;coords[i+2]*=size
    }
    for(const p of parts.slice(crown)){p.x*=size;p.y=pivot+(p.y-pivot)*size;p.z*=size}
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals()
    // Preserve authored surface normals on rounded pieces and bevels.
    for(const {start,geometry,normal} of smooth){
      const src=geometry.attributes.normal
      for(let i=0;i<src.count;i++){
        v.fromBufferAttribute(src,i).applyNormalMatrix(normal)
        geo.attributes.normal.setXYZ(start/3+i,v.x,v.y,v.z)
      }
    }
    geo.attributes.normal.setUsage(T.DynamicDrawUsage)
    geo.computeBoundingBox()
    // Normalize the crown of the tallest accessory, keeping the soles at zero.
    const scale=1.8/Math.max(geo.boundingBox.max.y,crownHeight)
    geo.scale(scale,scale,scale)
    for(const part of parts){ part.x*=scale;part.y*=scale;part.z*=scale }
    geo.boundingSphere=new T.Sphere(new T.Vector3(0,.85,0),2.3)
    return {geo,parts,scale}
  }
  return {joint,finish,cursor:()=>coords.length,cap:shape.bind(null,unit.cap),band:shape.bind(null,unit.band),
    shell:shape.bind(null,unit.coat),soft:shape.bind(null,unit.soft),box:shape.bind(null,unit.block),orb:shape.bind(null,unit.round),
    disc:shape.bind(null,unit.disc),cone:shape.bind(null,unit.cone),
    rim:shape.bind(null,unit.rim),flare:shape.bind(null,unit.flare)}
}

function outfit(kind,color,stage,medal,tailored){
  const kit=sculpture(), {joint,box,orb,cone,disc,rim,band,cap,shell,soft}=kit
  const keeper=kind==='keeper',fox=kind==='fox',cat=kind==='cat',bird=kind==='bird',
    pilot=kind==='pilot',diver=kind==='diver',mech=kind==='mechanic',animal=fox||cat||bird
  const pro=stage>=1,elite=stage>=2, accent=elite?brass:pro?mint:milk
  const fur=fox?0xf4732e:cat?0x59427f:bird?0x1685a8:skin
  const paint=new T.Color(color)
  const deep=paint.clone().lerp(new T.Color(0x261834),.64)
  const trim=paint.clone().lerp(new T.Color(0xffe6c6),.42)
  const hair=keeper?0x492035:pilot?0x382139:0x71322c
  const streak=keeper?0xa64838:pilot?0x88405a:0xbf5c32
  const coat=elite?(keeper?paint.clone().lerp(new T.Color(orange),.26):pilot?milk:diver||mech?deep:color):pro?blue:color
  const scarf=elite?brass:pro?color:fox?0x00766b:cat?0xf66b58:bird?color:milk
  joint('torso',0,.63)
  if(bird){
    orb(color,0,.76,0,.74,.85,.67)
    // Set forward and shallow: it leaves the body at a clean angle, never flush.
    orb(milk,0,.745,.2,.53,.65,.39)
  }else{
    shell(coat,0,.787,0,.736,.70,.61)
    band(keeper?accent:navy,0,.502,0,.748,.073,.626)
    box(navy,0,.797,.275,.032,.50,.037)
    if(!pro&&!mech&&!diver){
      for(const s of signs){
        box(deep,s*.208,.677,.229,.141,.15,.053,0,s*.54)
        box(trim,s*.208,.734,.244,.145,.034,.057,0,s*.54)
        orb(brass,s*.22,.697,.258,.03,.03,.027)
      }
    }
    if(pilot){
      for(const s of signs){
        box(deep,s*.148,.963,.242,.085,.202,.048,0,s*.32,-s*.45)
        orb(accent,s*.124,.889,.275,.04,.04,.036)
      }
    }
    if(keeper&&elite){
      for(const s of signs){
        box(navy,s*.123,.956,.261,.107,.232,.054,0,s*.38,-s*.59)
        for(let i=0;i<3;i++) orb(brass,s*.119,.685+.098*i,.271,.063,.063,.053)
      }
    }else{
      box(accent,.115,.827,.265,.139,.103,.057,0,.34)
      box(coat,.115,.843,.296,.092,.027,.02,0,.34)
    }
    if(mech||diver||pro){
      band(navy,0,.632,0,.704,.112,.594)
      box(accent,0,.632,.303,.151,.105,.047)
      box(cocoa,0,.632,.329,.096,.054,.01)
      for(const s of signs) box(mech?cocoa:blue,s*.272,.63,.162,.105,.174,.133,0,s*.83)
    }
  }
  if(mech){
    box(0x235380,0,.81,.252,.397,.38,.093)
    for(const s of signs){
      box(blue,s*.184,1,.173,.102,.345,.149,0,s*.32,-s*.13)
      orb(brass,s*.162,.966,.298,.061,.061,.046)
    }
    box(color,0,.786,.31,.266,.143,.032)
  }
  // The chosen route travels with the player, even after changing outfit.
  if(medal){
    const z=bird?.395:mech?.352:.312
    const gem=medal==='steady'?mint:medal==='swift'?orange:violet
    box(navy,.117,.863,z,.195,.195,.036,0,.24,pi/4)
    box(brass,.117,.863,z+.022,.16,.16,.032,0,.24,pi/4)
    box(gem,.117,.863,z+.042,.101,.101,.03,0,.24,pi/4)
    box(milk,.107,.887,z+.061,.034,.034,.012,0,.24,pi/4)
  }
  band(deep,0,1.052,0,.642,.128,.588)
  band(scarf,0,1.092,.007,.672,.133,.617,.056,0,.052)
  if(!diver){
    orb(scarf,-.187,1.001,.247,.131,.272,.114,0,-.52,-.4)
    orb(accent,-.132,1.06,.276,.151,.139,.118)
    if(fox||pilot||bird||elite){
      joint('ribbon',0,1.102,-.19)
      box(scarf,-.128,1.031,-.486,.232,.067,.582,-.29,.4)
      box(accent,-.202,.974,-.664,.237,.073,.073,-.29,.4)
      box(scarf,-.205,1.023,-.377,.129,.054,.507,-.345,.84)
      box(accent,-.337,.965,-.494,.136,.061,.055,-.345,.84)
    }
  }
  joint('pack',0,.833)
  if(diver){
    for(const s of signs){
      disc(pro?brass:ice,s*.169,.845,-.31,.261,.729,.262)
      disc(navy,s*.169,.818,-.31,.273,.157,.272)
      disc(mint,s*.169,1.209,-.31,.126,.118,.128)
    }
  }else if(pro&& !pilot && !bird){
    box(fox?cocoa:navy,0,.794,-.307,.691,.555,.267)
    box(color,0,.965,-.34,.73,.208,.282)
    for(const s of signs) box(accent,s*.203,.821,-.478,.073,.254,.046)
    for(const s of signs)box(cocoa,s*.203,.778,-.503,.076,.066,.027)
    box(milk,0,.85,-.469,.242,.132,.025)
    for(const s of signs)box(cocoa,s*.052,.878,-.489,.134,.015,.017,0,0,-s*.55)
    orb(orange,0,.846,-.498,.061,.061,.026)
  }
  if((pilot||bird||diver)&&pro){
    // Separate hinged winglets. A curved leading edge and overlapping enamel
    // vanes leave air between the tips, even when seen from three quarters.
    for(const s of signs){
      joint(s<0?'rightWing':'leftWing',s*.238,.81,-.278)
      const span=elite?.69:.47
      for(let j=2;j>=0;j--){
        const l=span*(1-j*.18),theta=.73-.26*j
        const x=s*(.218+l*.5*Math.cos(theta)),y=.777+l*.5*Math.sin(theta)-.034*j
        const z=-.336+j*.034
        orb(j===1?deep:navy,x,y,z,l+.075,.205,.135,0,0,s*theta)
        orb(j===2?milk:color,x,y+.012,z+.031,l+.06,.167,.12,0,0,s*theta)
        orb(j===2?accent:trim,x+s*.287*l*Math.cos(theta),y+.287*l*Math.sin(theta)+.015,z+.04,.063,.178,.13,0,0,s*theta)
      }
      band(accent,s*.332,.83,-.25,.134,.069,.134,pi/2)
    }
  }
  if(fox||cat||bird){
    joint('tail',0,.56,-.193)
    if(fox){
      orb(fur,.265,.753,-.573,.481,.686,1.06,.546,-.61,-.273)
      cone(milk,.512,1.037,-.952,.409,.516,.425,-.75,0,-.57)
    }else if(cat){
      for(let j=0;j<7;j++){
        const a=-1.52+j*.425
        orb(j===6?milk:j%2?0x9572c5:fur,.197+.387*Math.cos(a),.902+.34*Math.sin(a),-.365-.079*j,.199,.227,.199)
      }
    }else for(const s of signs) orb(fur,s*.128,.594,-.427,.227,.158,.64,.27,s*.326)
  }

  for(const s of signs){
    joint(s<0?'rightLeg':'leftLeg',s*.157,.517)
    disc(bird?brass:blue,s*.157,.327,0,bird?.124:.223,.385,bird?.118:.223)
    if(!bird){
      disc(navy,s*.157,.214,0,.258,.24,.247)
      disc(accent,s*.157,.294,0,.265,.061,.257)
    }
    const length=diver?.601:.389
    orb(bird?brass:animal?fur:navy,s*.157,.12,.068,bird?.245:.305,.226,length)
    band(bird?orange:diver?color:coal,s*.157,.053,diver?.153:.063,.306,.098,length+.015)
    if(elite) band(brass,s*.157,.178,.192,.122,.068,.094,pi/2)
    joint(s<0?'rightArm':'leftArm',s*.315,1.014)
    if(bird){
      for(let i=0;i<3;i++) orb(i===2?accent:i===1?teal:fur,s*(.324+i*.051),.851-i*.059,-.091*i,.225,.584,.288,.31,0,s*.34)
    }else{
      orb(coat,s*.346,.856,0,.276,.56,.303,0,0,s*.154)
      band(accent,s*.384,.706,.01,.254,.081,.263,0,0,s*.12)
      orb(animal?fur:navy,s*.391,.574,.039,.253,.256,.268)
      orb(animal?milk:blue,s*.332,.588,.123,.114,.131,.107)
      if(elite) band(brass,s*.358,.944,0,.286,.063,.31,0,0,s*.18)
    }
    if(s===1&&pro&&(keeper||cat||mech)){
      if(mech){
        box(ice,.511,.786,.085,.097,.639,.099,0,0,-.217)
        rim(accent,.59,1.139,.086,.328,.328,1.19)
        box(navy,.452,.493,.084,.144,.188,.14,0,0,-.217)
      }else{
        rim(brass,.467,.528,.104,.206,.206,.63)
        disc(elite?mint:brass,.473,.346,.114,.202,.221,.199)
        for(const y of [.231,.465]) disc(navy,.473,y,.114,.231,.054,.224)
      }
    }
  }

  joint('head',0,1.116)
  if(diver){
    orb(elite?brass:color,0,1.417,0,.926,.858,.831)
    orb(navy,0,1.402,.194,.812,.638,.544)
    soft(0x144466,0,1.398,.278,.724,.511,.404)
    orb(0x76cddf,-.202,1.563,.389,.137,.025,.025,.39,-.32,.34)
    for(const s of signs)for(let i=0;i<3;i++) box(i===1?ice:mint,s*(.251+i*.021),1.364,.422-i*.017,.011,.036,.014,0,s*.42)
    for(const s of signs){
      disc(blue,s*.438,1.406,0,.337,.139,.337,0,0,pi/2)
      disc(accent,s*.51,1.406,0,.202,.036,.202,0,0,pi/2)
      if(elite) cone(mint,s*.493,1.669,-.079,.243,.367,.229,-.42,0,-s*.55)
    }
    disc(brass,0,1.167,.402,.182,.156,.182,pi/2)
    disc(navy,0,1.167,.486,.126,.032,.126,pi/2)
  }else{
    soft(animal?fur:0xffbb88,0,1.405,0,.834,.753,.748)
    if(animal){
      if(bird){
        for(const s of signs) soft(milk,s*.16,1.427,.253,.371,.431,.229,0,s*.293)
        cone(brass,0,1.324,.435,.241,.287,.139,pi/2)
        for(let i=0;i<3;i++) orb(i===1?color:teal,(i-1)*.119,1.758,-.08,.136,.346,.176,-.67,0,(1-i)*.54)
      }else{
        for(const s of signs){
          orb(cat?0x9673b3:0xffae51,s*.166,1.441,.255,.222,.261,.162,0,s*.392,-s*.235)
          soft(milk,s*.108,1.293,.292,.321,.225,.208,0,s*.308)
          orb(cat?0xff94af:0xe0503d,s*.254,1.345,.295,.14,.065,.044,0,s*.59)
          for(const j of [0,1]) orb(cocoa,s*(.123+j*.035),1.323-j*.025,.392-j*.009,.019,.019,.017)
        }
        orb(cat?pink:coal,0,1.351,.407,.124,.092,.088)
        if(fox)for(const s of signs){
          cone(fur,s*.358,1.328,.022,.303,.332,.323,0,0,-s*1.78)
          cone(milk,s*.346,1.299,.106,.166,.275,.232,0,0,-s*1.96)
        }
        if(cat)for(const s of [-1,0,1])orb(0x392859,s*.077,1.63,.285,.044,.153,.049,-.69,0,-s*.23)
      }
    }else{
      for(const s of signs){
        soft(skin,s*.396,1.38,0,.134,.173,.108)
        orb(0xdd735f,s*.413,1.379,.032,.073,.10,.079)
        orb(0xf77a6d,s*.241,1.341,.293,.147,.061,.041,0,s*.59)
      }
      orb(0xf28b61,0,1.358,.367,.085,.065,.066)
      if(keeper||pilot||mech){
        // A swept fringe under the brim, short side locks and a tied ponytail.
        soft(hair,0,1.37,-.128,.889,.724,.677)
        for(const s of signs){
          soft(hair,s*.347,1.494,.086,.165,.33,.31,0,s*.19,-s*.22)
          orb(streak,s*.367,1.476,.165,.072,.237,.148,.08,s*.13,-s*.21)
          soft(hair,s*.196,1.611,.264,.344,.154,.145,0,s*.63,-s*.28)
          if(keeper){
            soft(hair,s*.357,1.22,-.089,.247,.272,.297)
            orb(brass,s*.414,1.294,.047,.061,.071,.061)
          }
        }
        orb(hair,-.083,1.602,.325,.322,.127,.158,.21,-.31,.29)
        orb(streak,-.103,1.613,.392,.179,.033,.036,.21,-.31,.29)
        if(keeper||mech){
          // La nuque reste lisible de dos, même sous le bord du casque.
          for(let j=-2;j<=2;j++){
            const x=j*.143,z=-.405+j*j*.022
            orb(j%2?hair:0x622838,x,1.338,z,.222,.373,.164,-.23,-j*.21,j*.12)
            orb(streak,x-.03,1.363,z-.077,.035,.16,.022,-.23,-j*.21,j*.12)
          }
          if(mech)for(const s of signs)orb(hair,s*.373,1.315,-.207,.235,.251,.235)
        }
        if(pilot){
          band(accent,0,1.351,-.462,.197,.193,.196,pi/2)
          for(let j=0;j<3;j++)
            orb(j===1?0x702e38:hair,(j-1)*.067,1.196+.043*j,-.538,.222,.435,.194,.318,0,.24-j*.19)
        }
      }
      if(mech) for(const s of signs) for(let j=0;j<3;j++)
        orb(cocoa,s*(.175+j*.039),1.345+.022*(j%2),.342-j*.019,.022,.021,.015)
    }
  }

  if((keeper&&!tailored)||mech){
    if(keeper&&elite){
      band(navy,0,1.676,0,.907,.146,.843)
      cap(milk,0,1.813,-.031,1.045,.279,.984,-.09,0,-.058)
      band(brass,0,1.665,0,.925,.029,.87)
      soft(navy,0,1.626,.281,.766,.089,.581,.088)
      orb(brass,0,1.614,.314,.745,.059,.543,.088)
      band(navy,0,1.766,.456,.218,.063,.218,pi/2)
      rim(brass,0,1.766,.497,.196,.196,.233)
      rim(milk,0,1.805,.502,.041,.041,.156)
      box(milk,0,1.762,.502,.015,.082,.016)
      for(const s of signs)box(milk,s*.024,1.732,.502,.066,.016,.018,0,0,s*.439)
    }else if(mech){
      orb(elite?orange:color,0,1.665,-.043,.906,.555,.856)
      disc(elite?brass:color,0,1.586,.079,.967,.085,1.011)
      for(const s of [-1,0,1]) orb(s?brass:milk,s*.154,1.804,-.017,.087,.267,.607)
      for(const s of signs) box(cocoa,s*.378,1.47,-.058,.114,.268,.286)
    }else{
      orb(pro?navy:orange,0,1.671,0,.844,.53,.789)
      disc(pro?teal:0xff6937,0,1.642,0,.873,.147,.798)
      disc(milk,0,1.657,0,.886,.042,.802)
      orb(pro?mint:orange,0,1.952,0,.184,.174,.18)
    }
  }
  if(pilot){
    cap(pro?color:cocoa,0,1.745,-.047,.931,.51,.898)
    for(const s of signs){
      orb(navy,s*.41,1.429,-.042,.228,.413,.382)
      band(deep,s*.488,1.433,-.046,.322,.082,.322,0,0,pi/2)
      band(accent,s*.526,1.433,-.046,.234,.054,.234,0,0,pi/2)
      band(navy,s*.55,1.433,-.046,.147,.042,.147,0,0,pi/2)
      band(mint,s*.565,1.433,-.046,.083,.022,.083,0,0,pi/2)
      if(elite&&!tailored)for(let j=0;j<3;j++)
        orb(j===0?milk:trim,s*(.441+.016*j),1.702-.067*j,-.098,.097,.117,.376-.042*j,.52-.10*j,0,0)
    }
  }
  if(pilot||(!tailored&&(fox&&pro||cat&&stage===1))){
    const y=animal?1.691:1.703
    band(navy,0,y,animal?.079:-.021,animal?.69:.929,.107,animal?.586:.855)
    box(brass,0,y,.407,.22,.053,.064)
    for(const s of signs){
      band(cocoa,s*.169,y,.327,.302,.138,.302,pi/2)
      band(navy,s*.169,y,.398,.237,.044,.237,pi/2)
      rim(accent,s*.169,y,.413,.277,.277,.472)
      soft(0x0b526a,s*.169,y,.422,.218,.218,.066)
      soft(0x38c6cd,s*.169,y-.033,.428,.182,.128,.055)
      orb(ice,s*.169-.031,y+.042,.45,.102,.028,.016,0,0,.48)
      orb(milk,s*.169+.034,y+.065,.448,.026,.026,.019)
    }
  }
  if(pro&&!tailored&&(diver||keeper&&!elite||mech)){
    disc(navy,0,1.714,.318,.242,.226,.242,pi/2)
    disc(accent,0,1.714,.432,.178,.035,.178,pi/2)
    disc(ice,0,1.714,.459,.124,.033,.124,pi/2)
  }
  if(elite&&animal&&!tailored){
    disc(brass,0,1.728,.073,.483,.121,.443)
    for(const i of [-1,0,1]) cone(brass,i*.164,1.848,.11,.196,i?.243:.346,.202,0,0,-i*.209)
    orb(mint,0,1.754,.291,.094,.116,.064)
  }
  for(const s of signs){
    const side=s<0?'right':'left'
    if(fox||cat){
      joint(side+'Ear',s*.238,1.568,-.044)
      cone(fur,s*.27,1.711,-.044,.327,fox?.523:.386,.316,-.119,0,-s*.326)
      cone(pink,s*.284,1.749,.019,.185,fox?.328:.236,.232,-.119,0,-s*.326)
    }
    if(cat){
      joint(side+'Whisker',s*.036,1.312,.369)
      for(const dy of signs)box(milk,s*.326,1.304+dy*.049,.302,.277,.017,.022,0,s*.19,s*dy*.176)
    }
    const x=s*(diver?.155:.15), z=diver?.466:bird?.37:.352
    const eye=joint(side+'Eye',x,1.425,z)
    const iris=cat?0x6ae7a2:fox?brass:pilot?0x32d4b8:keeper?0x479bdb:mech?0xff9858:0x70bfe8
    orb(diver?mint:coal,x,1.429,z,.156,.174,.083,0,s*.27)
    orb(diver?0x0d7885:0xfff6df,x,1.421,z+.012,.145,.153,.082,0,s*.27)
    eye.focus=kit.cursor()
    orb(diver?mint:coal,x-s*.005,1.425,z+.038,.115,.149,.06,0,s*.27)
    orb(diver?ice:iris,x-s*.006,1.407,z+.056,.098,.101,.034,0,s*.27)
    orb(diver?mint:0x101226,x-s*.005,1.435,z+.064,cat?.058:.081,.095,.037,0,s*.27)
    orb(ice,x-.02,1.459,z+.082,.047,.046,.023)
    orb(milk,x+.019,1.401,z+.076,.022,.022,.014)
    joint(side+'Brow',x,1.53,z-.013)
    orb(diver?mint:cat?milk:bird?navy:0x4a2631,x,1.537,z-.012,.15,.035,.036,0,s*.34,-s*.062)
  }
  const mouthY=diver?1.311:bird?1.292:animal?1.264:1.291
  const mouthZ=diver?.474:bird?.499:animal?.412:.357
  joint('mouth',0,mouthY,mouthZ)
  orb(diver?mint:coal,0,mouthY,mouthZ,.151,.031,.029)
  if(!diver&&!bird)orb(0xe56870,0,mouthY-.007,mouthZ+.012,.077,.011,.008)
  if(bird){
    joint('beak',0,1.296,.361)
    cone(0xf48e20,0,1.272,.438,.178,.224,.089,pi/2)
  }
  // La coiffe cousue séparément fait partie du gabarit à tous les stades.
  return kit.finish(tailored&&!pilot&&!mech?2.135:0)
}

function dress(r,stage){
  r.tailored=!!r.mesh?.userData.headPose
  const {geo,parts,scale}=outfit(r.kind,r.color,stage,r.medal,r.tailored)
  r.scale=scale
  r.parts=parts
  r.stage=stage
  if(r.mesh){
    r.mesh.geometry.dispose()
    r.mesh.geometry=geo
  }else{
    r.mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.64}))
    r.mesh.castShadow=true
  }
  r.mesh.userData.unitScale=scale
  r.base=null
  r.normals=null
}
export function actor(kind='keeper',color='#fdac37',medal=null,phase){
  const group=new T.Group(), r={kind,color,medal}
  dress(r,0)
  r.phase=phase??(new T.Color(color).getHex()%101)*.046
  group.add(r.mesh)
  group.userData.speed=0
  group.userData.pose='stand'
  group.userData.mood='idle'
  rigs.set(group,r)
  return group
}

const m=new T.Matrix4(),head=new T.Matrix4(),rotation=new T.Euler()
// Each face keeps its own pivot under the head. Angles are in radians.
const expressions={
  idle:   {tilt:0,     nod:0,    brow:-.04, open:1,   bend:.014, jaw:1},
  listen: {tilt:-.145, nod:-.08, brow:-.19, open:1.16,bend:0,    jaw:2.1},
  glad:   {tilt:.08,   nod:-.12, brow:-.05, open:.27, bend:.054, jaw:2.9},
  doubt:  {tilt:.195,  nod:.05,  brow:-.34, open:.88, bend:-.02, jaw:1.17},
  brave:  {tilt:0,     nod:.112, brow:.52,  open:.82, bend:.006, jaw:1.03},
  hurt:   {tilt:-.115, nod:.224, brow:-.57, open:.18, bend:-.041,jaw:1.8}
}
export function animate(hero,stage,t){
  const r=rigs.get(hero)
  if(!r)return
  const level=stage>=2?2:stage>=1?1:0
  if(level!==r.stage||r.tailored!==!!r.mesh.userData.headPose) dress(r,level)
  const {pose,speed,mood}=hero.userData
  const face=Object.hasOwn(expressions,mood)?expressions[mood]:expressions.idle
  const glad=mood==='glad', hurt=mood==='hurt', doubt=mood==='doubt', brave=mood==='brave', listen=mood==='listen'
  const sit=pose==='sit', fly=pose==='fly', swim=pose==='swim', guard=pose==='guard', leap=pose==='leap'
  const k=Math.min(1,Math.max(0,speed||0)), walking=!sit&&!fly&&!swim&&!leap
  const reach=hero.userData.reach||0,brace=hero.userData.brace||0
  const cycle=t*9.6, swing=Math.sin(cycle)*k*(1-reach), breath=Math.sin(t*2.7)
  const lift=walking?Math.abs(swing)*.048:0
  // Blend out sole contact as the walk becomes a run.
  const walk=pose==='stand'&&k>0&&k<.75?Math.min(1,(.75-k)/.3):0
  const contact=walk*walk*(3-2*walk)*(1-reach)*(1-brace)
  const blink=glad||hurt?1:Math.min(1,.09+Math.abs((t+r.phase)%4.97-2.51)*13)
  const glance=glad||hurt||guard?0:.012*r.scale*blink*(1-k*.7)*Math.tanh(3*Math.sin(t*1.94+r.phase))
  const anchors=r.mesh.userData
  anchors.rise=lift+.009*breath
  const a=r.mesh.geometry.attributes.position
  const base=r.base??=a.array.slice()
  const out=a.array
  const normals=r.mesh.geometry.attributes.normal
  const src=r.normals??=normals.array.slice(), dst=normals.array
  let facial=false
  for(let i=0;i<r.parts.length;i++){
    const p=r.parts[i],end=r.parts[i+1]?.start??out.length
    const name=p.name,side=name.startsWith('left')?1:-1
    let rx=0,ry=0,rz=0,y=lift+.009*breath
    if(name.endsWith('Leg')){
      y=lift
      if(guard)rz=side*.19
      rx=sit?-1.31:leap?(side>0?-.95:.7):fly?.55+side*.22:swim?side*.47*Math.sin(cycle):side*swing*.72
      if(walking&&!guard)rx+=side*(.21*reach+.18*brace)
    }else if(name.endsWith('Arm')){
      if(guard){
        rx=-1.42+side*.17+.042*breath
        ry=-side*.44
        rz=side*.16
      }else if(leap){
        rx=-.5-side*.25
        rz=side*(1.75+.12*Math.sin(t*9))
      }else if(fly||swim){
        rz=side*((fly?1.19:1.55)+Math.sin(t*(fly?7:4))*.41)
        rx=swim?-.52+.47*Math.cos(t*4):-.16
      }else if(sit) rx=-1.24
      else{
        rx=-side*swing*.71-.079+.054*breath
        rz=side*(.04+k*.103)
        if(glad)rz+=side*(.83+.18*Math.sin(t*7))
        else if(brave)rx-=.45
        else if(hurt)rz+=side*.24
        else if(!listen&&!doubt&&side<0&&k<.03&&t%8>6) rz-=Math.sin((t%8-6)*pi/2)*(1.95+.19*Math.sin(t*17))
      }
      if(walking&&!guard&&reach>0){
        const front=side===(hero.userData.hand||1)
        rx+=(front?-1.48:.58)*reach-rx*reach
        ry=front?-side*.37*reach:0
        rz+=side*.08*reach
      }
    }else if(name.endsWith('Wing')){
      const beat=fly?Math.sin(t*7):breath
      rz=side*(.053*beat+k*.17+.31*reach+(glad?.18:hurt?-.19:0))
      ry=side*(.055+.093*k)
    }else if(name==='tail'){
      ry=(glad?.5:.32)*Math.sin(t*3.48+r.phase)+.22*swing
      rx=.085*breath
    }else if(name==='ribbon'){
      rx=.26*k+.138*Math.sin(t*6)
      ry=.2*Math.cos(t*5)
    }else if(name==='head'){
      ry=.116*Math.sin(t*1.52)*(1-k*.7)
      rz=.038*breath+face.tilt
      rx=.048*Math.sin(t*2)-.13*(fly||swim)+face.nod
      if(glad)y+=.035*Math.abs(Math.sin(t*5))
      if(listen)rx+=.053*Math.sin(t*5.7)
      if(hurt)y-=.031
    }
    const eye=name.endsWith('Eye'), mouth=name==='mouth'
    let sx=1,sy=1,curve=0
    if(facial){
      y=0
      if(eye){
        sy=blink*face.open*(doubt&&side===1?.59:1)
        sx=listen?1.06:1
        curve=glad?-.036:hurt?.028:0
        rz=hurt?side*.25:brave?side*.11:0
      }else if(name.endsWith('Brow')){
        rz=doubt?.34:side*face.brow
        y=(doubt?-side*.031:listen?.023:brave?-.026:glad?.009:hurt?-.024:0)*r.scale
      }else if(mouth){
        sx=listen?.41:glad?1.25:doubt?.77:1
        sy=face.jaw*(listen?.84+.29*Math.sin(t*11):1)
        curve=face.bend
        rz=doubt?-.22:brave?.104:0
        y=(glad?-.024:hurt?.009:0)*r.scale
      }else if(name==='beak'){
        rx=glad?.32:listen?.189:0
      }else if(name.endsWith('Whisker')){
        rz=side*(glad?.246:brave?.103:hurt?-.21:.036*breath)
      }else if(name.endsWith('Ear')){
        rz=side*(hurt?-.93:brave?-.387:glad?.154:doubt&&side<0?-.63:listen?.139:0)
        rx=.07*Math.sin(t*3)*side+.21*Math.max(0,Math.sin(t*2.35+side+r.phase))**18
      }
    }
    const e=m.makeRotationFromEuler(rotation.set(rx,ry,rz)).elements
    e[12]=p.x-e[0]*p.x-e[4]*p.y-e[8]*p.z
    e[13]=p.y+y-e[1]*p.x-e[5]*p.y-e[9]*p.z
    e[14]=p.z-e[2]*p.x-e[6]*p.y-e[10]*p.z
    if(contact&&name.endsWith('Leg')){
      // The toe rotates below ground, especially with fins. Lift the rigid leg
      // by the measured penetration, keeping the resting sole clearance.
      let sole=Infinity
      for(let j=p.start;j<end;j+=3)sole=Math.min(sole,e[5]*base[j+1]+e[9]*base[j+2]+e[13])
      e[13]+=contact*Math.max(0,.004*r.scale-sole)
    }
    if(name==='head'){
      head.copy(m);facial=true
      anchors.headPose?.copy(m)
    }
    else if(facial)m.premultiply(head)
    const bend=curve/((mouth?.074:.057)**2*r.scale)
    for(let j=p.start;j<end;j+=3){
      let x=base[j],v=base[j+1]
      const z=base[j+2]
      if(eye||mouth){
        const dx=x-p.x
        x=p.x+sx*dx+(eye&&j>=p.focus?glance:0)
        v=p.y+sy*(v-p.y)+dx*dx*bend
      }
      const nx=src[j],ny=src[j+1],nz=src[j+2]
      dst[j]=e[0]*nx+e[4]*ny+e[8]*nz
      dst[j+1]=e[1]*nx+e[5]*ny+e[9]*nz
      dst[j+2]=e[2]*nx+e[6]*ny+e[10]*nz
      out[j]=e[0]*x+e[4]*v+e[8]*z+e[12]
      out[j+1]=e[1]*x+e[5]*v+e[9]*z+e[13]
      out[j+2]=e[2]*x+e[6]*v+e[10]*z+e[14]
    }
  }
  a.needsUpdate=true
  normals.needsUpdate=true
  r.mesh.geometry.boundingBox=null
}

// Export only. Keep the 3D animation intact and align the sprite head to whole texels.
export function sheetPose(hero,stage,t,texels){
  animate(hero,stage,t)
  const r=rigs.get(hero), pos=r.mesh.geometry.attributes.position.array
  const head=r.parts.find(part=>part.name==='head')
  const rise=hero.userData.speed?Math.round(.048*Math.abs(Math.sin(t*9.6))*texels):0
  if(hero.userData.speed){
    const norm=r.mesh.geometry.attributes.normal.array
    for(let i=head.start;i<pos.length;i+=3){
      pos[i]=r.base[i];pos[i+1]=r.base[i+1]+rise/texels;pos[i+2]=r.base[i+2]
      norm[i]=r.normals[i];norm[i+1]=r.normals[i+1];norm[i+2]=r.normals[i+2]
    }
  }
  const anchors=[]
  for(const [i,p] of r.parts.entries()){
    if(!p.name.endsWith('Eye')&&!p.name.endsWith('Brow'))continue
    const end=r.parts[i+1]?.start??pos.length
    if(p.name.endsWith('Eye')){
      let lo=Infinity,hi=-Infinity
      for(let j=p.start+1;j<end;j+=3){lo=Math.min(lo,pos[j]);hi=Math.max(hi,pos[j])}
      anchors.push({x:p.x,y:(lo+hi)/2,z:p.z})
    }
    // Eyes and brows are the only parts replaced by discrete marks in a sprite.
    pos.fill(0,p.start,end)
  }
  return anchors
}
