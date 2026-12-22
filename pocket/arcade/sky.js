// Order of lights along the sail, the ray and the whale. Each costs six stars.
const signs=[
 [[-100,34],[-53,61],[68,61],[105,32],[17,32],[17,-55]],
 [[-122,-21],[-42,-4],[0,-43],[43,-4],[122,-21],[0,38]],
 [[-116,5],[-90,-35],[11,-42],[67,1],[110,-25],[-20,40]]
];
const edges=[
 [[0,1],[1,2],[2,3],[3,4],[4,0],[4,5],[5,0],[5,3]],
 [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[1,5],[3,5]],
 [[0,1],[1,2],[2,3],[3,4],[3,5],[5,0]]
];
const {sin,cos,PI}=Math;
export function night(c,s,k,quiet,{dot,path,line,star,glow}){
  const n=s.sunlight;
  c.save();
  if(n>.12){
    // Soft curtains over the horizon. No canvas filters or pixel reads.
    c.globalCompositeOperation='screen';
    for(let i=0;i<3;i++){
      const g=c.createLinearGradient(0,-12,0,179);
      g.addColorStop(0,'#705bf700');g.addColorStop(.47,i===0?'#ab69f5':'#35e3c2');g.addColorStop(1,'#95faff00');
      c.beginPath();c.moveTo(-5,-12);
      for(let x=-5;x<=816;x+=12)c.lineTo(x,99+i*17+26*sin(x*.016+k*.34+i*.31)+20*sin(x*.009-k*.42));
      c.lineTo(816,-16);c.closePath();c.fillStyle=g;c.globalAlpha=(n-.12)*.21;c.fill()
    }
    for(let i=0;i<88;i++){
      const x=i*9.35,y=101+25*sin(x*.016+k*.34)+20*sin(x*.009-k*.42);
      c.globalAlpha=n*.11*(.6+.4*sin(i*.8+k));
      path([x-24,y-74,x,y]);line('#89fff4',4+2*sin(i*.17))
    }
    c.globalCompositeOperation='source-over'
  }
  c.globalAlpha=1;
  if(!s.stars&&!s.bestSky){c.restore();return}
  // Keep the finished figure in view until the next pearl arrives.
  const unveiling=s.litAge<2.1&&s.stars%6===1;
  const page=Math.floor(Math.max(0,s.stars-1)/6)-(unveiling?1:0);
  const sign=page%3,shape=signs[sign],lit=Math.min(6,s.stars-page*6);
  const x0=369,y0=86;
  const at=i=>[x0+shape[i][0],y0+shape[i][1]];
  const completed=lit===6;
  const strength=i=>{
    const f=s.sky.find(a=>a.index===page*6+i);
    return !f||quiet?1:Math.min(1,Math.max(0,(f.age-.43)*5))
  }
  if(completed){
    c.globalAlpha=.62;
    glow(x0,y0,133,'#6ddddb9a');
    c.globalAlpha=1
  }
  for(const [a,b] of edges[sign]){
    const L=at(a),R=at(b),on=a<lit&&b<lit;
    const u=on?Math.min(strength(a),strength(b)):1;
    path([...L,L[0]+(R[0]-L[0])*u,L[1]+(R[1]-L[1])*u]);
    if(on){line('#25357769',5);line(completed?'#abfffa':'#ffeba0',2.4)}
    else if(s.bestSky>page*6+Math.max(a,b))line('#e6f4ff4a',1.7)
  }
  for(let i=0;i<6;i++){
    const [x,y]=at(i);
    if(i<lit){
      const f=strength(i);
      if(!f)continue;
      glow(x,y,28*f,completed?'#77ffebce':'#ffc361cb');
      star(x,y,f*(11+1.6*sin(i*.8+3*k)),completed?'#b3fff5':'#ffe693');
      dot(x,y,3.8*f,'#fff')
    }else{
      dot(x,y,4.2,s.bestSky>page*6+i?'#c3effc92':'#eef8ff50');
      if(i===lit){c.beginPath();c.arc(x,y,8+1.35*sin(4*k),0,2*PI);line('#fff1bd9c',1.5)}
    }
  }
  if(!quiet)for(const p of s.sky){
    if(p.age<0||p.age>.77||p.index>=6*(page+1))continue;
    const shape=signs[Math.floor(p.index/6)%3][p.index%6];
    for(let j=7;j>=0;j--){
      const t=Math.max(0,Math.min(1,(p.age-j*.024)/.52));
      if(t===0||t===1)continue;
      const x=p.x+(x0+shape[0]-p.x)*t+46*sin(t*PI),y=p.y+(y0+shape[1]-p.y)*t-68*sin(t*PI);
      if(j===0){glow(x,y,30,'#ffd04bd7');star(x,y,14,'#fffad4')}
      else dot(x,y,(8-j)*.67,'#ffecabb8')
    }
  }
  c.restore()
}
export function guardian(c,s,k,{dot,line,paint,glow,star,grad}){
  if(s.stars<6)return;
  // A whale comes up from the drop-off as the lanterns light.
  const cycle=(s.travel*.32)%1980;
  const x=1170-((cycle+1130)%1980),y=437+22*sin(k*.65);
  c.save();c.translate(x,y);c.rotate(-.05+.048*sin(k*.78));
  c.globalAlpha=.38*Math.min(1,(s.stars-5)*.49);
  const dy=24*sin(k*1.35);
  c.beginPath();c.moveTo(212,-6+dy);
  c.bezierCurveTo(170,-8,146,-30,42,-61);
  c.bezierCurveTo(-40,-83,-190,-73,-216,-31);
  c.bezierCurveTo(-238,11,-164,59,-89,58);
  c.bezierCurveTo(35,67,113,9,212,7+dy);
  c.quadraticCurveTo(247,46+dy,295,25+dy);c.quadraticCurveTo(273,-3+dy,238,-4+dy);
  c.quadraticCurveTo(268,-37+dy,267,-70+dy);c.quadraticCurveTo(218,-64+dy,212,-6+dy);
  paint(grad(-70,62,'#75e0df','#163277','#0d1942'));line('#62e6ec',2.4);
  c.beginPath();c.moveTo(-209,-3);c.quadraticCurveTo(-147,25,-67,6);line('#8ef7ed',3);
  c.beginPath();c.moveTo(-57,4);c.quadraticCurveTo(-19,78,94,105+dy);c.quadraticCurveTo(29,25,-2,9);paint('#13295a');line('#56bdd4',2);
  glow(-86,0,16,'#7bf8ffdd');dot(-86,0,4,'#a8ffff');
  for(let i=0;i<16;i++)star(-122+i*12,-34+10*sin(i*.68)+i*.45,3+1.4*cos(i),'#8dfcf8');
  c.restore()
}
