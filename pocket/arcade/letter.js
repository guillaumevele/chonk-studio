import {fox} from './fox.js';

// A souvenir of this run. Its random stream never touches the cartridge.
export function drawLetter(canvas,{en,day,level,name='',score}){
  canvas.width=1200;canvas.height=720;
  const c=canvas.getContext('2d'),cream='#fff0cc',ink='#302036',rose='#b4443b';
  const date=String(day),yy=date.slice(0,4),mm=date.slice(4,6),dd=date.slice(6);
  const i=new Date(Date.UTC(+yy,+mm-1,+dd)).getUTCDay();
  const reply=(en?[
    ['I saved you a seat','on the moon.'],
    ['I wore my crown','to breakfast.'],
    ['One crown for me,','one for you.'],
    ['I kept your letter','under my pillow.'],
    ['My crown jingles','when I purr.'],
    ['Let’s meet again','on the rooftops.'],
    ['Your letter made','my whiskers curl.']
  ]:[
    ['Je te garde une place','sur la lune.'],
    ['Je porte ma couronne','même au réveil.'],
    ['Une couronne pour toi,','une pour moi.'],
    ['Je garde ta lettre','sous mon oreiller.'],
    ['Ma couronne tinte','quand je ronronne.'],
    ['On se retrouve','sur les toits ?'],
    ['Ta lettre fait friser','mes moustaches.']
  ])[i];
  let seed=day;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const oval=(x,y,w,h,color)=>{
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fillStyle=color;c.fill()
  };
  function path(d,fill,line,width=5){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(line){c.lineWidth=width;c.strokeStyle=line;c.stroke(p)}
  }
  function text(s,x,y,size,color,style='800',limit=475){
    c.fillStyle=color;
    c.font=style+' '+size+'px '+(style.includes('italic')?'Georgia,serif':'Pocket,Arial,sans-serif');
    c.fillText(s,x,y,limit)
  }
  function star(x,y,r){
    c.save();c.translate(x,y);c.scale(r,r);
    path('M0 -1Q.08 -.08 .7 0Q.08 .08 0 1Q-.08 .08 -.7 0Q-.08 -.08 0 -1',cream);
    c.restore()
  }
  function crown(x,y,angle){
    c.save();c.translate(x,y);c.rotate(angle);
    path('M-34 -29L-16 -13 0 -36 16 -13 34 -29 26 5 -26 5Z','#ffbf48',ink);
    path('M-28 -19L-15 -8 0 -29 16 -8 28 -19',null,'#fff093',4);
    path('M-25 -1H25',null,'#c86427',4);
    for(const u of [-34,0,34])oval(u,u?-29:-36,5,5,'#ffec92');
    oval(0,-10,5,6,'#dd3351');
    c.restore()
  }
  c.lineCap=c.lineJoin='round';
  rect(0,0,1200,720,'#f8eaca');
  // Full-bleed illustration inside a cream paper margin.
  c.save();c.beginPath();c.rect(25,25,568,670);c.clip();
  const sky=c.createLinearGradient(0,25,0,520);
  sky.addColorStop(0,'#1c1c47');sky.addColorStop(.38,['#6d458b','#404e89','#804683','#57549b','#3e7093','#654294','#754979'][i]);
  sky.addColorStop(.76,'#fc9789');sky.addColorStop(1,'#ffdb85');
  rect(25,25,568,670,sky);
  for(let n=0;n<100;n++)star(rand()*600,rand()*300,rand()**3*9+1);
  const mx=311+35*Math.cos(i),my=167;
  const halo=c.createRadialGradient(mx,my,76,mx,my,235);
  halo.addColorStop(0,'#ffe09e98');halo.addColorStop(1,'#f6837b00');
  oval(mx,my,235,235,halo);oval(mx,my,84,84,'#fff0bb');
  for(const [x,y,r] of [[-53,21,11],[-36,33,7],[37,-43,12],[53,-22,4]])oval(mx+x,my+y,r,r,'#f9d59988');
  path('M0 209H271 Q244 189 211 192 Q181 165 150 184 Q88 105 0 147 M620 162H394 Q418 139 460 146 Q479 127 515 132 Q544 82 620 88','#f2afd66b');
  path('M68 219H178 M462 175H556 M237 267H376',null,'#ffe6c369',3);
  for(let row=0;row<2;row++){
    const color=row?'#392448':'#774273';
    for(let x=-15;x<600;){
      const w=48+Math.floor(rand()*45),y=305+row*85+Math.floor(rand()*70);
      rect(x,y,w,600-y,color);rect(x+9,y-30,10,35,color);
      path('M'+(x-3)+' '+y+'l14 -23h'+(w-22)+'l14 23Z',color);
      for(let a=x+8;a<x+w-8;a+=18)for(let b=y+10;b<580;b+=24)
        if(rand()<.48)rect(a,b,7,12,rand()<.4?'#eb8b78':'#ffe19f');
      x+=w+1
    }
  }
  path('M83 420V239L122 153L161 239V420Z','#462953');
  for(let n=0;n<3;n++)rect(97+n*21,323,8,24,'#f8aa72');
  path('M70 239H174L145 215L122 153L99 215Z','#281a41');
  path('M122 153V124 M85 246H158',null,'#ffbd79',3);
  oval(122,277,25,25,'#271a37');oval(122,277,21,21,'#ffd77c');
  path('M122 261V277L134 270',null,ink,4);
  for(let n=0;n<2;n++){
    const x=n?613:-30;
    c.save();c.translate(x,267);if(n)c.scale(-1,1);
    path('M0 0Q86 111 195 85',null,ink,4);
    for(let k=1;k<11;k++){
      const t=k/11,u=172*t+23*t*t,v=222*t-137*t*t;
      oval(u,v+5,11,11,'#ffcf6a42');oval(u,v+5,5,7,k%2?'#ff8b67':'#ffdf84')
    }
    c.restore()
  }
  rect(0,568,600,160,'#1d1a37');rect(0,567,600,12,'#db6862');rect(0,567,600,5,'#ffd689');
  for(let y=588;y<700;y+=34)for(let x=y===622?-34:6;x<600;x+=80){
    rect(x,y,77,30,'#372844');rect(x,y,77,5,'#554063')
  }
  oval(301,566,245,8,ink);
  c.save();c.translate(207,565);c.scale(2.75,2.75);fox(c,{x:0,y:0,t:0,quiet:true,cheer:1});c.restore();
  crown(232,381,.08);
  // A sleepy cat with the same cream paws and ink outline as the claw machine.
  c.save();c.translate(461,469);
  path('M-69 82Q-103 7 -55 -13L53 -16Q112 41 80 90L-69 90Z','#453052',ink,8);
  path('M58 78C139 67 72 -5 109 -6C146 -6 157 119 58 89Z','#664671',ink,7);
  path('M-84 -4Q-88 -77 -76 -108Q-72 -119 -32 -76Q0 -85 32 -75Q73 -120 77 -108Q89 -77 84 -5C84 49 -88 51 -84 -4','#59426c',ink,8);
  path('M-76 -53L-70 -95L-43 -69 M76 -53L70 -95L43 -69','#f88b8f');
  oval(-6,13,39,22,'#ffdbba');
  path('M-58 -16Q-45 -34 -31 -16 M18 -16Q32 -34 46 -16 M-24 13Q-18 25 -6 10Q4 25 11 13',null,ink,6);
  oval(-6,4,8,6,ink);oval(-57,4,12,5,'#b96378');oval(48,4,12,5,'#b96378');
  for(const d of [-1,1]){
    c.save();c.scale(d,1);
    path('M56 1L96 -9M56 9L93 15',null,'#ffdbba',3);
    oval(35,83,27,15,cream);c.restore()
  }
  crown(-1,-78,-.13);
  c.restore();
  c.save();c.translate(344,535);c.rotate(-.16);
  path('M-52 -34H52V34H-52Z',cream,ink,6);
  path('M-49 -30L0 8L49 -30',null,'#d68967',5);
  oval(0,8,12,12,rose);star(0,8,8);
  c.restore();
  for(let j=0;j<12;j++){const x=37+j*49;oval(x,646,14,14,'#ffc05629');oval(x,646,6,7,'#ffdc84')}
  c.restore();
  // Perforated paw stamp and hand-cancelled postmark.
  const coral=['#ab4548','#416c79','#cb5541','#5f538b','#217c76','#993662','#a66038'][i];
  c.save();c.translate(1072,129);c.rotate(.085);
  rect(-71,-79,142,158,coral);
  for(let u=-64;u<71;u+=16)for(const d of [-1,1])oval(u,79*d,5,5,'#f8eaca');
  for(let u=-72;u<79;u+=16)for(const d of [-1,1])oval(71*d,u,5,5,'#f8eaca');
  path('M-59 -67H59V67H-59Z',null,cream,2);
  for(const d of [-1,1]){oval(35*d,-10,9,13,cream);oval(13*d,-27,10,14,cream)}
  path('M-29 24Q0 -28 29 24Q37 43 0 36Q-37 43 -29 24',cream);
  c.restore();
  c.save();c.translate(980,149);c.rotate(-.24);c.globalAlpha=.75;
  for(const r of [56,48]){
    c.strokeStyle=ink;c.lineWidth=3;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke()
  }
  for(const y of [-16,0,16])path('M-182 '+y+'q28 -14 60 0t66 0',null,ink,3);
  c.textAlign='center';text('Nº '+(i+1),0,10,29,ink);c.restore();
  text(en?'Night post':'Poste de nuit',645,94,35,ink,'850',313);
  text(name?(en?'For ':'Pour ')+name:(en?'Dear friend,':'Cher ami,'),645,290,48,rose,'800');
  const size=Math.min(53,...reply.map(line=>{c.font='bold italic 53px Georgia,serif';return 53*480/c.measureText(line).width}));
  reply.forEach((s,j)=>text(s,645,375+j*63,size,ink,'bold italic'));
  path('M645 536H1135',null,'#b26f56',2);
  text(score+' pts',644,610,61,ink,'900',300);
  c.textAlign='right';
  text([en?'Easy':'Détente','Normal','Expert'][level-1],1136,606,33,rose,'800',165);
  c.textAlign='left';
  text([dd,mm,yy].join(' · '),645,663,32,ink,'700');
  text('Pocket Studio',918,663,32,ink,'700',224);
  const pixels=c.getImageData(0,0,1200,720);
  for(let k=0;k<pixels.data.length;k+=4){
    const n=(rand()-.5)*19;
    for(let v=k;v<k+3;v++)pixels.data[v]+=n
  }
  c.putImageData(pixels,0,0);
  return [name?(en?'For ':'Pour ')+name:'',reply.join(' '),score+' pts',[dd,mm,yy].join('/')].filter(Boolean).join(' · ')
}
