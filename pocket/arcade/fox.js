const paths = new Map();
const ink = '#321c39', cream = '#fff2cd', fur = '#ff8535', rust = '#cd4622';

export function fox(c,{x,y,t=0,charge=0,air=0,landing=0,rebound=0,vy=0,quiet=false,cheer=0}) {
  c.save();
  c.translate(x,y);
  c.lineCap = c.lineJoin = 'round';
  function draw(d,fill,stroke,width=2.4) {
    let p = paths.get(d);
    if (!p) {
      p = new Path2D(d);
      paths.set(d,p);
    }
    if (fill) { c.fillStyle=fill; c.fill(p); }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p); }
  }
  function oval(u,v,w,h,color) {
    c.beginPath();
    c.ellipse(u,v,w,h,0,0,Math.PI*2);
    c.fillStyle=color;
    c.fill();
  }
  const bend=Math.min(1,charge+landing*.8);
  const pitch=air*Math.tanh(vy/630);
  const wave=quiet ? 0 : Math.sin(t*5);
  const lift=quiet ? 0 : Math.sin(t*3.6)*(1-bend)*(1-air)+rebound*3;
  const bx=3*landing-3*charge, by=-22+8*bend-lift;
  const wind=quiet?0:air*Math.sin(t*14);

  // La queue pivote à la hanche et suit le mouvement du saut.
  c.save();
  c.translate(bx-12,by);
  c.rotate(.07*wave+.21*bend-.34*pitch-.23*air+.06*wind-.08*rebound);
  c.scale(1+.14*air,1-.10*air);
  draw('M4 3 C-12 22 -41 12 -51 -18 Q-45 -15 -41 -16 L-45 -23 C-24 -25 -20 -6 -2 -10 Z',fur,ink);
  draw('M-42 -7 Q-26 8 -5 -5 L1 4 Q-23 21 -42 -7',rust);
  draw('M-49 -16 L-39 -14 L-43 -22 Q-32 -22 -26 -15 L-32 -11 L-27 -9 L-34 -6 L-31 2 Q-43 -5 -49 -16',cream);
  draw('M-26 -13 Q-20 -7 -12 -7','#ffcf69','#ffbd5a',2);
  c.restore();

  // Genoux mobiles, coussinets ancrés au sol tant que le renard est posé.
  function paw(side,far) {
    const root=bx+side*9;
    const foot=side*((far?5:13)+air*(far?8:15))+pitch*(far?7:4);
    const bottom=air*(far?-7:-3)+pitch*side*6;
    const knee=(root+foot)/2-side*(3+bend*4+air*(far?4:0));
    const mid=(by+bottom)/2;
    function leg(color,width) {
      c.beginPath();
      c.moveTo(root,by);
      c.lineTo(knee,mid);
      c.lineTo(foot-1,bottom-4);
      c.lineTo(foot+2,bottom-4);
      c.strokeStyle=color;
      c.lineWidth=width;
      c.stroke();
    }
    leg(ink,8);
    leg(far ? '#643143' : '#873744',4);
    if (!far) {
      oval(foot+2,bottom-4,2,1.3,'#d77951');
      oval(root,by+5,6,7,rust);
    }
  }
  paw(-1,true);
  paw(1,true);
  paw(-1,false);
  paw(1,false);
  c.translate(bx,by);
  c.rotate(pitch*.19);
  draw('M-20 1 Q-20 -15 4 -19 L15 -18 Q26 5 9 10 Q-18 17 -20 1Z',fur,ink);
  draw('M2 -13 L15 -15 Q23 4 8 9 L2 8 L6 4 L1 3 Q7 -3 2 -13',cream);
  draw('M-12 5 L5 -15',null,'#542b3e',5);

  // Besace bleu pétrole, rabat en enveloppe et bouton de laiton.
  c.save();
  c.translate(-10,0);
  c.rotate(-.16+pitch*.24+.05*wave+.12*landing-.09*rebound);
  draw('M-11 -7 H11 V5 Q11 9 7 9 H-7 Q-11 9 -11 5Z','#22516a',ink);
  draw('M-11 -7 H11 L2 1 Q0 3 -2 1Z','#7fcbcd',ink,1.6);
  oval(0,2,2.7,2.7,'#ffc450');
  c.restore();

  c.save();
  c.translate(-4,-15);
  c.rotate(.1*wave+.16*pitch-.09*bend+.18*air+.09*wind+.12*landing);
  c.scale(1+.22*air,1-.15*air);
  draw('M0 0 Q-13 -6 -30 4 L-24 10 Q-10 3 0 6Z','#b81848',ink,2);
  draw('M0 0 C-20 7 -24 -15 -45 -6 L-39 -2 L-43 4 C-23 -2 -19 17 0 6Z','#f32d55',ink);
  draw('M-36 -5 C-23 -6 -19 5 -10 4',null,'#ff8480',2);
  c.restore();

  c.translate(11+3*bend,-23+4*bend);
  c.rotate(.11*bend+.08*pitch-.11*cheer);
  // Oreille éloignée, joue, museau et grande oreille au premier plan.
  const ear=-.28*air-.10*charge+.18*landing-.08*rebound+.04*wind;
  c.save();
  c.translate(10,-12);c.rotate(ear*.8);c.translate(-10,12);
  draw('M1 -15 Q8 -29 17 -33 Q21 -30 20 -9Z',rust,ink);
  draw('M10 -24 L17 -31 L18 -19Z',ink);
  c.restore();
  draw('M-21 -4 C-19 -25 17 -26 22 -6 Q23 -2 33 -2 C34 13 13 21 -5 16 L-22 10 L-17 8 L-26 2Z',fur,ink);
  draw('M-22 2 L-14 3 Q-5 -2 5 6 Q12 11 19 3 L32 -1 Q29 17 1 16 L-18 10 L-13 8Z',cream);
  c.save();
  c.translate(-14,-12);c.rotate(ear);c.translate(14,12);
  draw('M-18 -5 Q-27 -17 -23 -34 Q-12 -33 -2 -17',fur,ink);
  draw('M-23 -32 Q-17 -31 -12 -26 L-23 -21Z',ink);
  draw('M-18 -11 L-20 -24 Q-14 -22 -9 -15Z','#a73540');
  draw('M-18 -11 L-18 -17 L-15 -15 L-14 -19 L-10 -14Z','#ffb18a');
  c.restore();
  draw('M-4 -16 Q6 -21 14 -16 Q6 -17 -4 -13','#ffbd57');
  oval(3,3,4,2,'#ff6050');
  if (cheer>.3 || (!quiet && !air && t%4.3>4.17)) {
    draw('M6 -3 Q10 -10 15 -4',null,ink,3);
  } else {
    const gaze=1.6*pitch+.7*bend;
    oval(10,-4+gaze,4.7,6,ink);
    oval(11.5,-6+gaze,1.65,1.8,'#fff');
  }
  draw('M5 -12 Q9 -15 13 -13',null,ink,2);
  oval(31,-1,4.5,3.7,ink);
  oval(32,-2.4,1.5,.8,'#fff');
  draw('M15 7 Q19 12 25 6',null,ink,1.9);
  draw('M-19 11 Q-6 17 10 16 Q13 20 8 23 Q-6 25 -20 18 Q-23 15 -19 11Z','#ed1649',ink);
  draw('M-16 14 Q-6 18 5 18',null,'#ff7770',2);
  c.restore();
}
