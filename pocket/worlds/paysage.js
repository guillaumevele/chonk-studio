// Les horizons sont peints une seule fois. Un même temps rejoue les mêmes pixels.
export function landscape(biome, seed) {
  const port = biome === 'harbor', wood = biome === 'grove', snow = biome === 'summit';
  const layer = typeof OffscreenCanvas === 'function'
    ? new OffscreenCanvas(320,200) : document.createElement('canvas');
  layer.width = 320;
  layer.height = 200;
  let c = layer.getContext('2d'), state = 137;
  for (const ch of String(seed)) state = Math.imul(state ^ ch.charCodeAt(0),16777619);
  const rnd = n => ((state = Math.imul(state,1664525)+1013904223 >>> 0) / 4294967296*n)|0;
  const {sin,cos,round,floor,abs,sqrt} = Math;
  const ink = '#21233e', gold = '#ffcb74', light = '#fff5c3', ice = '#deffff';
  function r(x,y,w,h,color) {
    c.fillStyle=color;
    c.fillRect(round(x),round(y),round(w),round(h));
  }
  function line(x,y,a,b,color,w=1) {
    const n=Math.max(1,Math.ceil(Math.max(abs(a-x),abs(b-y))));
    for(let i=0;i<=n;i++) r(x+(a-x)*i/n,y+(b-y)*i/n,w,w,color);
  }
  function oval(x,y,u,v,color) {
    for(let i=-v;i<=v;i++) {
      const d=round(u*sqrt(1-i*i/((v+.3)**2)));
      r(x-d,y+i,2*d+1,1,color);
    }
  }
  function wash(y,h,palette) {
    for(let i=0;i<h;i++) {
      const k=i*palette.length/h, j=floor(k);
      r(0,y+i,320,1,palette[j]);
      if(j+1<palette.length && k-j>.68)
        for(let x=i%2;x<320;x+=2) r(x,y+i,1,1,palette[j+1]);
    }
  }
  function pine(x,y,h,color,cap) {
    r(x,y-h,1,h,color);
    for(let i=2;i<h;i++) {
      const d=floor(i*.29*(.7+(i%6)/14));
      r(x-d,y-h+i,2*d+1,1,color);
      if(cap && i%6===3) r(x-d,y-h+i,d+1,1,cap);
    }
  }
  function lamp(x,y) {
    oval(x,y,7,6,'#ffb4511f');
    r(x-2,y-3,5,7,ink);
    r(x-1,y-2,3,5,gold);
    r(x-1,y-2,2,3,light);
    r(x-1,y,3,1,'#bd6b47');
  }
  function cloud(x,y,color) {
    for(let i=0;i<8;i++) {
      const d=rnd(28);
      r(x+d,y-rnd(4),5+rnd(14),1+rnd(2),color);
    }
    r(x-6,y,48,1,color);
  }
  if(port) {
    wash(0,93,['#4c4a83','#785988','#ac698a','#df7b83','#ff9476','#ffb772','#ffd68a','#ffdf9a']);
    oval(135,74,31,31,'#ffef9f32');
    oval(135,74,24,24,'#ffef9f61');
    oval(135,74,19,19,light);
    for(let i=0;i<21;i++) cloud(rnd(354)-34,19+rnd(61),'#ffdfb169');
    for(let x=0;x<320;x++) {
      const y=round(84+4*sin(x/19)+2*cos(x/6)-abs(x-150)/18)+rnd(2);
      r(x,y,1,93-y,'#bf7987');
      if(abs(x-150)>58) r(x,y+5,1,93-y,'#936689');
    }
    wash(92,30,['#ffc19a','#c8909e','#858da7','#6397ad','#478a9e','#39748f']);
    for(let i=0;i<310;i++) {
      const x=rnd(320), y=92+rnd(30);
      r(x,y,rnd(9)+1,1,abs(x-132)<rnd(30)?'#ffde94':'#bdf6eb45');
    }
    // Éperon basaltique et maison du gardien
    for(let x=143;x<221;x+=3) {
      const y=82+floor(abs(177-x)*.45)+rnd(4);
      r(x,y,3,104-y,'#514c70');
      r(x,y,2,3,'#9b6273');
    }
    r(182,76,15,12,'#af7072');
    for(let i=0;i<8;i++) r(180+i,76-i,19-2*i,1,'#743e5b');
    lamp(190,82);
    for(let i=0;i<30;i++) {
      const d=6+floor(i/8), stripe=i>=9 && i<=16;
      r(174-d,57+i,2*d+1,1,stripe?'#903c59':'#a77078');
      r(174-d,57+i,d+2,1,stripe?'#f25948':'#ffe6b0');
      r(174-d,57+i,2,1,stripe?'#ff8b57':light);
    }
    r(172,61,3,4,'#604263');
    r(171,77,4,9,'#694358');
    r(166,46,16,10,'#553852');
    r(168,47,12,7,'#ffb54d');
    r(170,47,6,6,light);
    for(let i=0;i<8;i++) r(164+i,46-i,21-i*2,1,i<2?'#593653':'#c44c51');
    r(174,35,1,6,'#593653');
    for(let x=164;x<186;x+=4) r(x,52,1,5,ink);
    r(163,52,23,1,ink);
    r(163,56,23,2,ink);
    // Bac à vapeur et gant au hublot
    r(33,73,4,10,'#5b4761');
    r(33,74,4,2,'#dd665e');
    r(24,81,24,7,'#ffd397');
    r(22,80,28,2,'#744760');
    for(let x=26;x<=44;x+=6) r(x,83,4,4,'#584364');
    r(45,83,2,3,'#ff413c');
    r(44,84,1,1,'#ff413c');
    for(let i=0;i<6;i++) r(16+i,88+i,40-2*i,1,i===5?'#eb7356':'#463d60');
  } else if(wood) {
    wash(0,122,['#398473','#639e79','#9fbc79','#d4d480','#ffe4a0','#fbd188','#c9c376']);
    for(let i=0;i<100;i++) pine(rnd(320),105,24+rnd(42),'#83a46e');
    for(let i=0;i<70;i++) pine(rnd(320),115,17+rnd(35),'#568775');
    function crown(x,y,d) {
      oval(x,y,d,round(d*.61),'#205654');
      for(let i=0;i<32;i++) {
        const a=i*2.4, u=x+d*.8*cos(a), v=y+d*.49*sin(a);
        oval(u,v,8,6,v>y?'#286655':'#408350');
        if(v<=y) oval(u-1,v-4,6,3,'#79ab52');
        for(let j=0;j<7;j++) r(u+rnd(14)-8,v-rnd(7),2,1,v>y?'#478453':'#b9cb59');
      }
    }
    for(const x of [25,131,304]) {
      for(let i=0;i<82;i++) {
        const d=7+floor((i/30)**2), u=x+round(4*sin(i/17));
        r(u-d,i+27,d*2,1,'#493f44');
        r(u-d+1,i+27,d-2,1,'#82513e');
        r(u-d+2+rnd(2),i+27,2,1,'#ae7343');
      }
      line(x,68,x-30,38,'#54433d',6);
      line(x,60,x+30,29,'#54433d',5);
      crown(x-23,36,33);
      crown(x+19,22,44);
      crown(x,13,35);
    }
    for(const x of [42,254,271,102]) {
      r(x,89,22,18,'#8e6246');
      for(let i=0;i<14;i++) r(x-4+i,89-i,30-2*i,1,i%4?'#693c43':'#a64f3b');
      lamp(x+8,97);
    }
    // Moulin en colombages
    r(184,53,6,18,'#663d3f');
    r(183,52,8,3,'#a0533a');
    for(let i=0;i<39;i++) {
      const d=10+floor(i/6);
      r(172-d,65+i,2*d,1,'#734644');
      r(173-d,65+i,d+6,1,'#e6aa63');
    }
    for(let i=0;i<21;i++) {
      const d=round(17*(1-i/22)**1.4);
      r(172-d,66-i,2*d+1,1,i%5?'#ad4434':'#78353b');
      r(172-d,66-i,3,1,'#ec7840');
    }
    r(154,67,36,2,ink);
    r(159,84,27,2,'#743d36');
    lamp(165,90);
    lamp(178,90);
    r(169,94,6,10,'#593544');
    for(let i=0;i<72;i++) {
      const x=rnd(320), y=103+rnd(17);
      oval(x,y,10,5,y>111?'#245650':'#377053');
      r(x,y-5,4,1,'#85a847');
    }
    for(let i=0;i<130;i++) r(rnd(320),111+rnd(11),2,1,i%3?'#68954f':'#e9ad46');
  } else {
    wash(0,122,['#222955','#2a396d','#305186','#457da0','#849dc3','#d29ec1','#fec6ba']);
    for(let x=0;x<320;x++) {
      const y=round(39+11*sin(x/38)+6*sin(x/17)), h=17+rnd(16);
      for(let j=0;j<h;j++) r(x,y-j,1,1,'rgba(87,255,194,'+(.55*(1-j/h)**2)+')');
      r(x,y,1,1,'#97ffea78');
    }
    for(let i=0;i<114;i++) r(rnd(320),rnd(68),1,1,ice);
    for(const [x,y,w] of [[6,48,47],[96,53,48],[189,58,51],[273,42,49],[52,60,54],[227,67,51]]) {
      for(let i=-w;i<=w;i++) {
        const top=y+floor(abs(i)*1.13+3*sin(i/4))+rnd(3);
        r(x+i,top,1,126-top,i<0?'#889ace':'#54649e');
        r(x+i,top,1,6+rnd(7)+6*cos(i/3),i<0?'#ffe0db':'#aecced');
        if(i%5===0) line(x+i,top,x+i*1.35,top+14,'#dcdaef');
      }
    }
    for(let i=0;i<100;i++) pine(rnd(320),122,10+rnd(26),'#415b87','#9bbde2');
    // The snow follows the ledges and the stone below shows through in steps.
    for(let x=104;x<208;x++){
      const d=abs(x-156), y=round(94+Math.max(0,d-14)*.51+sin(x*.5)+sin(x*.23));
      r(x,y,1,122-y,'#3b527e');
      r(x,y,1,3+floor(3*(1+sin(x*.55))),'#93aed4');
      r(x,y,1,2,ice);
      if(x%4===0)r(x,y+9,3,5+rnd(6),'#293e67');
    }
    for(const x of [114,124,187,194])pine(x,108,9+rnd(10),'#334967','#d7ecf8');
    r(139,74,38,23,'#44466a');
    r(140,76,12,21,'#8386ae');
    oval(158,74,18,18,'#626099');
    oval(154,71,13,14,'#93b7d4');
    oval(150,68,7,8,ice);
    line(158,57,167,74,'#34385f',3);
    line(165,67,184,49,'#272e53',7);
    line(165,67,184,49,'#8596bf',3);
    line(181,48,191,58,'#303558',3);
    r(136,74,44,5,'#2d385c');
    r(136,74,44,2,ice);
    for(let i=144;i<176;i+=9) lamp(i,86);
    for(let j=0;j<7;j++){
      const x=156+j*3,y=98+j*2;
      r(x,y,8,2,'#8596bf');r(x,y,8,1,ice);
    }
    r(205,55,2,48,'#465079');
    line(206,55,304,33,'#465079');
    r(202,55,8,2,ice);
  }
  // Entre les piles, la lumière se perd dans le contrebas.
  wash(122,78,port?['#456692','#335882','#254269','#1d3654','#162944']:
    snow?['#889ac8','#6079a6','#465887','#364372','#2a335a']:
    ['#436e61','#336052','#254745','#173340','#142639']);
  for(let i=0;i<190;i++) {
    const x=rnd(320), y=141+rnd(59);
    if(snow) pine(x,y+30,10+rnd(18),'#24335e99');
    else r(x,y,2+rnd(14),1,'#93ecdb20');
  }
  for(let x=-8;x<340;x+=56) {
    for(const dir of [-1,1]) {
      line(x+6,164,x+6+dir*25,135,ink,6);
      line(x+6,162,x+6+dir*25,133,'#734354',2);
    }
    r(x,130,16,70,ink);
    r(x+2,130,6,67,'#543649');
    r(x+2,146,1,39,'#9b554c');
    for(let i=0;i<3;i++) r(x-1,141+2*i,18,1,'#a57554');
    if(wood) for(let j=0;j<4;j++) {
      const h=7+rnd(24);
      line(x+16+j*3,138,x+16+j*3,138+h,'#335242');
      for(let k=0;k<h;k+=4) r(x+14+j*3+rnd(3),138+k,3,2,'#609046');
    }
  }
  r(0,122,320,18,ink);
  for(let x=-7;x<320;x+=24) {
    r(x,122,23,5,snow?'#a1cce3':wood?'#c98647':'#db9060');
    r(x,127,23,7,snow?'#53668b':'#89504a');
    r(x,127,23,1,snow?'#93a2ca':'#ba6d47');
    for(let j=0;j<6;j++) r(x+1+rnd(14),128+rnd(6),2+rnd(6),1,'#271b443d');
    for(const u of [x+2,x+19]) {
      r(u,129,2,2,ink);
      r(u,129,1,1,gold);
    }
    if(snow) {
      const n=rnd(9);
      for(let i=0;i<n;i++) r(x+4,134+i,i<n/2?2:1,1,'#98def4');
    }
  }
  r(0,122,320,2,snow?ice:gold);
  r(0,136,320,1,'#624055');
  const motes=Array.from({length:64},()=>[rnd(320),rnd(200),rnd(5)+1]);
  return (ctx,t,flags={}) => {
    c=ctx;
    c.save();
    c.imageSmoothingEnabled=false;
    c.drawImage(layer,0,0);
    const {first,second,peace}=flags;
    if(port) {
      const glow=.5+.5*cos(t*1.6);
      c.globalAlpha=.38*glow;
      for(let i=0;i<94;i++) {
        const d=2+floor(i/11);
        r(168-i,50-d,1,2*d,light);
      }
      c.globalAlpha=1;
      oval(173,50,5+round(6*glow),5+round(6*glow),'#fff79053');
      if(first) {
        const x=121+round(3*sin(t)), y=107+round(sin(t*3));
        r(x,y,19,2,light);
        r(x+2,y+2,15,3,'#a04342');
        r(x+4,y+5,11,1,ink);
        line(x+10,y-4,x+14,y+3,'#804247');
      }
      if(second) for(const [x,h] of [[peace?267:197,9],[peace?287:218,5]]) {
        oval(x,105,round(h*1.2),3,'#3b5376');
        r(x-12,106,24,3,'#74adba');
        for(let i=0;i<12;i++) {
          const s=(t*.68+i/24)%1;
          if(s<.7) r(x+sin(i*4)*s*8,102-h*sin(3.9*s),1,2,ice);
        }
      }
      for(let i=0;i<3;i++) {
        const x=106+i*11+round(5*sin(t*.4)), y=48+abs(i-1)*5;
        const dy=round(2*cos(t*4+i));
        line(x,y,x-3,y+dy,'#6d5066');
        line(x,y,x+3,y+dy,'#6d5066');
      }
    } else if(wood) {
      for(let i=0;i<4;i++) {
        const a=t*.31+i*Math.PI/2, u=cos(a), v=sin(a);
        for(let d=0;d<=23;d++) {
          const x=172+d*u, y=69+d*v;
          if(d>6) line(x,y,x-4*v,y+4*u,d%5?'#ffcf80':'#b26e42',2);
          r(x,y,2,2,'#60363b');
        }
      }
      oval(172,69,3,3,ink);
      oval(172,69,1,1,gold);
      if(first) for(let i=0;i<5;i++) {
        const s=(t*.36+i/5)%1;
        oval(187+round(s*10+2*sin(t+s*5)),49-round(s*21),2+i,2+i,'#fff6bb62');
      }
      if(second) for(let x=129;x<=191;x+=12) {
        r(x,113,1,7,'#acc843');
        oval(x-2,113,2,1,'#beeb56');
        oval(x+2,115,2,1,'#77c743');
        if(peace) oval(x,111,2,2,gold);
      }
    } else {
      const x=peace?211:second?237:260, y=42+round(2*sin(t));
      line(x,y+8,206,56,'#eed5b3');
      for(let i=-6;i<=9;i++) {
        const d=6-abs(i)*(i<0?1:.66);
        r(x-d,y+i,d+1,1,'#ffb243');
        r(x+1,y+i,d,1,'#d94f53');
      }
      for(let i=0;i<11;i++) r(x+sin(t*3+i*.55)*2,y+9+i,2,1,i%4?gold:'#cb4858');
      if(first) {
        const u=peace?118+round(sin(t*.4)*24):36, v=peace?53:92;
        r(u,v,19,4,gold);
        r(u+2,v-5,3,6,'#e95943');
        r(u+11,v-3,5,3,ice);
        line(u+8,v+2,u+4,v+6,'#b45b49',3);
        r(u+20,v-3,1,9,ice);
      }
    }
    for(const [x,y,k] of motes) {
      if(port) {
        const v=y%2?95+y%26:150+y%49;
        r(x+5*sin(t*k*.6+y),v,4+3*sin(t*2+x),1,v<122?'#ffe9b791':'#93ceeb57');
      } else if(snow) {
        r(x+4*sin(t+y),(y+t*(4+k*2))%200,1,k===1?2:1,'#efffffbc');
      } else if(cos(t*1.7+x)>.26) {
        const u=x+4*sin(t+y), v=y+3*sin(t*.7+x);
        oval(round(u),round(v),2,2,'#ffed641e');
        r(u,v,1,1,light);
      }
    }
    c.restore();
  };
}
