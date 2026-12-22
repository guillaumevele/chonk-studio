// The mail plane faces -Z. Keep wing tips and float centres aligned with the
// contrails and contact shadows in soar-view, including during aerobatics.
export function airframe({batch,group,c,bone,gold,blue,wood,white}){
  const paint=parseInt(c.color.slice(1),16);
  const brass=0xcb8134,leather=0x663428,glass=0x468ba7;
  const dihedral=.053,halfTurn=Math.PI/2;
  const aircraft=batch(group(),p=>{
    p('shell',paint,0,0,0,1.66,1.6,5.6);
    p('shell',bone,0,-.22,.14,1.63,1.34,5.45);
    // Radial engine, copper rim and exhausts.
    p('disc',blue,0,.06,-2.16,1.45,.64,1.45,0,halfTurn);
    p('disc',brass,0,.06,-2.43,1.49,.11,1.49,0,halfTurn);
    p('disc',paint,0,.06,-2.09,1.51,.49,1.51,0,halfTurn);
    for(let i=0;i<9;i++){
      const a=i*Math.PI*2/9;
      p('b',0x708796,.47*Math.sin(a),.06+.47*Math.cos(a),-2.49,.12,.32,.045,-a);
    }
    // Open cockpit with a raised padded rim, headrest and a brass windscreen.
    p('shell',leather,0,.65,-.31,1.37,.54,2.1);
    p('egg',blue,0,.71,-.31,1.24,.46,1.93);
    p('egg',wood,0,.93,.19,.91,.84,.42);
    p('egg',glass,0,.81,-1.03,1.07,.61,.41);
    p('b',bone,0,1.07,-1.04,.95,.065,.09);
    // Strapped leather mail pouch with an ivory envelope on the turtledeck.
    p('b',leather,0,.72,.92,.78,.21,.56,0,.11);
    p('b',bone,0,.842,.91,.53,.025,.36,0,.11);
    p('egg',paint,0,.868,.91,.105,.04,.105);
    p('shell',paint,0,.19,2.23,3.98,.24,1.32);
    p('shell',paint,0,.64,2.33,.24,1.84,1.48,0,.26);
    p('b',bone,0,1.02,2.43,.245,.21,1.25,0,-.12);
    p('b',gold,0,.834,2.40,.25,.085,1.33,0,-.12);
    for(const side of [-1,1]){
      p('b',gold,side*.49,.91,-1,.056,.41,.09);
      p('b',brass,side*.32,.832,.92,.065,.035,.56,0,.11);
      p('b',wood,side*.119,.869,.89,.28,.018,.024,0,.11,-side*.52);
      p('disc',leather,side*.58,-.32,-1.77,.16,.53,.16,0,1.06);
      // Cambered leading edge, enamel cuffs and a recessed hinge line.
      const wing=(col,x,w,z,d,h)=>p('b',col,side*x,.11+x*dihedral,z,w,h,d,side*dihedral);
      wing(paint,2.56,4.7,-.654,1.452,.22);
      wing(paint,1.17,1.6,.18,.255,.19);
      wing(blue,3.33,2.72,.085,.075,.103);
      p('shell',paint,side*4.86,.367,-.53,1.32,.245,1.76);
      p('egg',paint,side*2.7,.254,-1.31,4.86,.28,.37,side*dihedral);
      wing(bone,3.96,.6,-.659,1.476,.244);
      wing(gold,3.43,.158,-.659,1.476,.244);
      // The mail insignia sits flush with each wing, including on the loop.
      // Use the existing box and cylinder batches, no decals or alpha sorting.
      const badge=2.48,tilt=side*dihedral;
      const badgeY=.11+badge*dihedral+.114;
      p('disc',blue,side*badge,badgeY,-.69,1.02,.024,1.02,tilt);
      p('disc',bone,side*badge,badgeY+.016,-.69,.89,.018,.89,tilt);
      for(const winglet of [-1,1]){
        p('b',blue,side*badge+winglet*.147,badgeY+.032+winglet*.147*tilt,-.7,
          .39,.016,.135,tilt,0,-winglet*.57);
      }
      // Small recessed service hatches and navigation lamps.
      p('disc',brass,side*1.27,.291,-.78,.24,.028,.24,side*dihedral);
      p('disc',blue,side*1.27,.312,-.78,.153,.022,.153,side*dihedral);
      p('egg',blue,side*5.36,.37,-.5,.27,.25,.55);
      p('egg',side<0?0xff492b:0x42dbac,side*5.41,.4,-.5,.192,.22,.38);
      // Cross braces meet both wing spars and the upper float shells.
      const x=side*1.14;
      for(const z of [-1,.56]){
        p('rod',blue,side*.795,-.666,z,.11,1.28,.13,side*.55);
        p('b',brass,x,-.89,z,.23,.18,.25);
      }
      p('rod',blue,side*2.37,-.344,-.84,.1,2.73,.13,side*.414-halfTurn);
      p('rod',blue,side*2.37,-.36,.1,.09,2.7,.11,side*.41-halfTurn);
      p('shell',blue,x,-1.2,0,.68,.53,4.9);
      p('shell',bone,x,-1.1,0,.69,.45,4.95);
      p('shell',paint,x,-1.02,-1.87,.48,.36,1.32);
      p('shell',paint,x,-1.13,1.96,.45,.34,1.01);
      p('egg',white,x,-1.108,2.32,.16,.14,.27);
    }
  });
  const prop=batch(group(aircraft,0,.06,-2.63),p=>{
    p('egg',wood,0,0,0,.21,3.12,.12);
    for(const i of [-1,1])p('egg',gold,0,1.4*i,0,.15,.37,.14);
    p('egg',gold,0,0,-.04,.56,.56,.71);
  });
  // Deflections are rebuilt from the flight state on every frame, so seeking
  // or restoring an input log cannot accumulate an extra rotation.
  const ailerons=[-1,1].map(side=>batch(group(aircraft,side*3.33,.286,.105),p=>{
    p('b',paint,0,0,.101,2.66,.14,.21);
    p('b',bone,side*.63,0,.103,.6,.151,.22);
    p('b',gold,side*.1,0,.103,.158,.151,.22);
  }));
  const elevator=batch(group(aircraft,0,.19,2.61),p=>{
    for(const side of [-1,1])p('egg',bone,side*.899,0,.138,1.32,.112,.44);
  });
  function trim(s,t,pitch){
    const bank=Math.max(-.32,Math.min(.32,s.roll*.51));
    ailerons[0].rotation.set(-bank,0,-dihedral,'ZXY');
    ailerons[1].rotation.set(bank,0,dihedral,'ZXY');
    elevator.rotation.x=-Math.max(-.42,Math.min(.42,s.vy*.03+.31*(1-Math.cos(pitch))));
  }
  return {aircraft,prop,trim};
}
