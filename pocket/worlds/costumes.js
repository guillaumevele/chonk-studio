// Deux pièces rigides par tenue. Les volumes, les filets et la broderie partagent
// les mêmes attributs de couleur, sans modifier la géométrie animée du personnage.
import {eased,softBox,softRod} from './soft.js';
export function outfit(T,hero,c){
  if(c.id!=='village'&&c.id!=='escale')return;
  const garden=c.id==='village',basile=c.hero==='Basile',cat=c.kind==='cat',bird=c.kind==='bird';
  const train=c.kind==='fox'&&!garden,flight=c.kind==='pilot',work=c.kind==='mechanic';
  const pi=Math.PI,ivory=0xffefc4,ink=0x232340,brass=0xf9ae35,leather=0x833e28;
  const jade=0x126b53,sea=0x166480,berry=0xc52c47,violet=0x6a3b91,leaf=0x80b930;
  const fabric=garden?jade:basile?sea:cat?violet:train?ink:work?0x2d4556:flight?berry:0x154e84;
  const trim=garden?0xffcc48:basile?0x66e4cd:cat?0xffad83:train?brass:work?0x48ded0:ivory;
  const shapes={
    box:softBox(T),oval:new T.SphereGeometry(.5,18,12),
    band:softRod(T,.5,.5,1,32),ring:new T.TorusGeometry(.466,.034,10,36),
    dome:new T.LatheGeometry([[0,-.5],[.49,-.5],[.5,-.35],[.48,.21],[.42,.4],[.33,.5],[0,.5]]
      .map(([r,y])=>new T.Vector2(r,y)),36)
  };
  const matrix=new T.Matrix4(),normal=new T.Matrix3(),v=new T.Vector3(),e=new T.Euler(),tint=new T.Color();
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.72});
  const xyz=[],rgb=[],normals=[],indices=[];
  function put(shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const g=shapes[shape],start=xyz.length/3;
    matrix.makeRotationFromEuler(e.set(rx,ry,rz)).scale(v.set(w,h,d)).setPosition(x,y,z);
    normal.getNormalMatrix(matrix);tint.set(color);
    for(let i=0;i<g.attributes.position.count;i++){
      eased(v.fromBufferAttribute(g.attributes.position,i),g,i,matrix).applyMatrix4(matrix);
      xyz.push(v.x,v.y,v.z);rgb.push(tint.r,tint.g,tint.b);
      v.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(normal);
      normals.push(v.x,v.y,v.z);
    }
    for(const i of g.index.array)indices.push(i+start);
  }
  function sew(pivot){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.setIndex(indices.slice());geo.translate(0,-pivot,0);
    xyz.length=rgb.length=normals.length=indices.length=0;
    const mesh=new T.Mesh(geo,material);hero.add(mesh);return mesh;
  }
  function flower(x,y,z,size){
    for(let i=0;i<10;i++){
      const a=i*pi/5;
      put('oval',i%2?0xffcf22:0xff9f14,x+.31*size*Math.sin(a),y+.31*size*Math.cos(a),z,
        .235*size,.44*size,.17*size,.14,0,-a);
    }
    put('oval',leather,x,y,z+.04*size,.51*size,.51*size,.31*size);
    put('oval',brass,x-.07*size,y+.08*size,z+.18*size,.12*size,.1*size,.045*size);
  }
  function clock(x,y,z,r){
    put('band',ink,x,y,z,r,.082,r,pi/2);
    put('band',ivory,x,y,z+.045,r*.85,.025,r*.85,pi/2);
    put('ring',brass,x,y,z+.06,r,r,r);
    for(let i=0;i<4;i++){
      const a=i*pi/2;
      put('box',leather,x+Math.sin(a)*r*.339,y+Math.cos(a)*r*.339,z+.065,r*.049,r*.109,.012,0,0,-a);
    }
    put('box',ink,x-.063*r,y+.066*r,z+.075,r*.05,r*.23,.013,0,0,.78);
    put('box',ink,x+.107*r,y+.085*r,z+.08,r*.04,r*.32,.012,0,0,-.91);
    put('oval',berry,x,y,z+.091,r*.12,r*.12,.028);
  }

  // Tablier à double surpiqûre ou sacoche de tournée, au-dessous du médaillon de campagne.
  for(const sign of [-1,1]){
    put('box',garden?jade:leather,sign*.172,.82,.285,.074,.396,.061,0,sign*.23,-sign*.17);
    put('oval',brass,sign*.177,.91,.319,.049,.049,.025);
  }
  put('box',fabric,0,.633,.313,.475,.308,.085);
  put('box',trim,0,.521,.36,.47,.033,.016);
  for(let i=-3;i<=3;i++)put('box',ivory,i*.063,.56,.36,.032,.009,.012);
  if(garden){
    put('box',0x2d9273,0,.666,.366,.32,.151,.027);
    for(const sign of [-1,1])put('oval',leaf,sign*.05,.66,.388,.092,.04,.022,0,0,sign*.55);
    flower(0,.708,.391,.113);
  }else if(basile)clock(0,.662,.365,.216);
  else{
    put('box',ivory,0,.67,.366,.286,.15,.016);
    for(const sign of [-1,1])put('box',leather,sign*.065,.7,.381,.16,.012,.009,0,0,sign*.52);
    put('oval',berry,0,.665,.389,.072,.072,.023);
  }
  const bib=sew(0);
  if(bird)bib.position.z=.087;

  // Coordonnées locales de la tête, avant l’agrandissement appliqué par actor.js.
  if(garden){
    // Canotier de paille. Le bord avant remonté libère le regard en vue plongeante.
    put('band',0xc77a29,0,1.814,-.067,1.27,.052,1.012,-.11);
    put('band',0xffda73,0,1.844,-.067,1.247,.037,.997,-.11);
    for(let i=0;i<4;i++)put('ring',i%2?0xffe6a1:0xdf9937,0,1.869,-.067,1.245-i*.091,.996-i*.066,.305,pi/2-.11);
    put('dome',0xf3bd53,0,1.926,-.064,.71,.343,.702);
    for(let i=0;i<3;i++)put('ring',0xffdb79,0,2.095,-.064,.458-i*.119,.457-i*.119,.28,pi/2);
    put('band',jade,0,1.938,-.064,.724,.126,.72);
    put('band',0x4ab589,0,1.976,-.064,.729,.017,.727);
    for(const sign of [-1,1])put('oval',sign<0?leaf:jade,-.302+sign*.118,1.987,.239,.102,.287,.078,0,0,-sign*.92);
    flower(-.296,1.974,.29,.357);
    for(const sign of [-1,1])put('oval',jade,sign*.096,1.93,-.422,.242,.145,.108,0,0,sign*.35);
    put('oval',brass,0,1.929,-.467,.11,.117,.089);
    for(const sign of [-1,1]){
      put('box',jade,sign*.094,1.895,-.486,.084,.026,.188,-.13,-sign*.82);
      put('box',leaf,sign*.139,1.888,-.528,.088,.029,.03,-.13,-sign*.82);
    }
  }else if(work){
    // Lampe sur arceau et rosette dentée de cuivre.
    put('band',fabric,0,1.787,-.04,.92,.123,.865);
    for(let i=0;i<10;i++){
      const a=i*pi/5;
      put('box',brass,.156*Math.sin(a),1.812+.156*Math.cos(a),.413,.054,.072,.084,0,0,-a);
    }
    put('band',leather,0,1.812,.413,.303,.12,.303,pi/2);
    put('ring',brass,0,1.812,.482,.298,.298,.665);
    put('oval',trim,0,1.812,.478,.248,.248,.125);
    put('oval',ivory,-.033,1.858,.537,.098,.053,.019,0,0,.46);
  }else if(flight){
    // Deux plumes de métal émaillé fixées au-dessus des écouteurs.
    for(const sign of [-1,1]){
      for(let j=0;j<3;j++)put('oval',j===1?berry:ivory,sign*(.436+j*.046),1.805-j*.062,-.134,
        .13,.424-j*.056,.164,-.64,0,-sign*.6);
      put('oval',brass,sign*.473,1.694,.006,.136,.14,.121);
    }
  }else if(cat){
    // Bobine de Suie, fil détaché et aiguilles à tête de verre.
    for(const sign of [-1,1]){
      put('band',brass,sign*.186,1.929,-.008,.32,.048,.32,0,0,pi/2);
      put('box',ivory,sign*.073,2.035,-.028,.018,.388,.018,0,0,-sign*.55);
      put('oval',sign===1?berry:trim,sign*.17,2.194,-.028,.081,.081,.081);
    }
    for(let i=-4;i<=4;i++)put('band',i%2?0xe04d73:0xff7992,i*.037,1.929,-.008,.267,.038,.267,0,0,pi/2);
    put('ring',berry,.215,1.807,.126,.181,.227,.426,0,0,-.42);
  }else{
    const cap=train?ink:basile?sea:berry;
    const y=train?1.912:1.885;
    put('dome',cap,0,y,-.041,train?.663:1.006,.348,.922,0,0,train?0:-.068);
    put('band',fabric,0,y-.103,-.012,train?.653:.96,.132,.896);
    put('band',trim,0,y-.148,-.012,train?.663:.964,.024,.91);
    if(c.kind==='keeper'||train){
      put('oval',ink,0,y-.174,.34,.756,.068,.408,.075);
      put('oval',brass,0,y-.189,.353,.726,.041,.395,.075);
      for(const sign of [-1,1]){
        put('box',trim,sign*.102,y-.093,-.454,.209,.029,.039,0,sign*.24,-sign*.24);
        put('oval',brass,sign*.39,y-.109,.227,.072,.077,.071);
      }
      put('oval',brass,0,y-.116,-.472,.083,.086,.055);
    }
    if(basile)clock(-.12,y+.029,.426,.321);
    else if(train){
      for(const sign of [-1,1])for(let i=0;i<3;i++)
        put('box',brass,sign*(.132-.013*i),y+.079-i*.044,.403,.156-i*.028,.026,.043,0,sign*.48,sign*.15);
      put('oval',berry,0,y+.024,.44,.183,.183,.073);
      put('ring',brass,0,y+.024,.467,.186,.186,.429);
    }else{
      put('oval',ink,0,y+.036,.429,.355,.247,.067);
      put('box',ivory,0,y+.036,.469,.223,.126,.022);
      for(const sign of [-1,1])put('box',berry,sign*.052,y+.05,.485,.127,.016,.009,0,0,sign*.51);
      put('oval',brass,0,y+.192,-.041,.124,.087,.124);
    }
  }
  const hat=sew(1.116);
  // Pose exacte du cou, conservée quand le personnage change de stade.
  const anchors=hero.children[0].userData;
  anchors.headPose=new T.Matrix4();
  const crown=garden?1.005:cat?1.049:train?1.04:bird?1.02:c.kind==='keeper'?1.027:1.116;
  function update(){
    const {unitScale:scale,headPose,rise}=anchors;
    bib.scale.setScalar(scale);hat.scale.setScalar(scale*1.135);
    bib.position.y=rise||0;
    hat.position.set(0,crown*scale,0).applyMatrix4(headPose);
    hat.quaternion.setFromRotationMatrix(headPose);
  }
  update(0,false);
  return update;
}
