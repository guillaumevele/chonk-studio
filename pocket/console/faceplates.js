// Front artwork in millimetres, relative to the centre of the Pocket 01 display.
// The same vector faces are sampled on the moving model in the product film.
const navy='#182d39',cream='#f4ecda',orange='#ff6427',honey='#ffb53b'
export const collection=[
 ['Corniche','#f1e8d6',navy,orange,honey],
 ['Lagon','#82d8d1','#124453','#188a94','#fff3ce'],
 ['Verger','#305950',cream,'#94bf72','#ffd787'],
 ['Minuit','#282541',cream,'#6654a6','#f88575'],
 ['Circuit','#f5753e','#222835','#ffb254','#fff3d4']
]
const fill=(d,color)=>'<path d="'+d+'" fill="'+color+'"/>'
const line=(d,color,w)=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" fill="none" stroke-linecap="round"/>'
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
function icon(x,y,rows,colors,k=1){
 const runs=rows.map((row,i)=>[...row].map((s,j)=>s==='.'?'':fill('M'+j+' '+i+'h1v1h-1z',colors[s])).join('')).join('')
 return '<g shape-rendering="crispEdges" transform="translate('+x+' '+y+') scale('+k+')">'+runs+'</g>'
}
const grove=['...1...','..111..','.11111.','1112111','1211111','.11121.','...3...','...3...']
function motif(id,a,b,ink){
 if(id===0)return fill('M-51 -58h8l-24 116h-8z',a)+fill('M-41 -58h3l-24 116h-3z',b)+
   fill('M-68 56h45l-4-3h-4v-3h-7v-2h-5v-2h-7v-2h-9z',a)+
   icon(-51,40,['1......','111.11.','112121.','121.21.','1......','1......'],{1:ink,2:cream},1.20)
 if(id===1)return circle(-43,-47,4.6,b)+
   fill('M-92 32Q-84 26-75 31T-57 30T-39 32T-21 32T-3 31L-8 56H-92Z',a)+
   line('M-91 35Q-84 30-75 35T-57 35T-39 35T-21 35T-3 35',b,1.4)+
   line('M-70 45Q-67 47-64 45T-59 45M-37 47h8M-31 50h6',b,1.2)+
   icon(-57,41,['..1........','..11.....1.','.1111....11','1122111111.','.11111111..','..1..1....1'],{1:ink,2:b},1.45)+
   [0,1,2].map(n=>circle(-66-n*3,27-n*3,1.22-n*.24,b)).join('')
 if(id===2)return circle(-45,-47,5,b)+fill('M-87 58Q-70 35-51 42T-8 43V58Z',a)+
  icon(-59,40,grove,{1:b,2:'#fa8653',3:ink},1.54)+icon(-44,42,grove,{1:'#f39a70',2:b,3:ink},1.31)+
  line('M-80 -25l3 3 3-3M-73 -32l2.4 2.4 2.4-2.4',ink,1)
 if(id===3)return circle(-44,-47,4.8,b)+[[-74,-23,1],[-69,23,1],[-64,-31,1.3],[70,-34,.9],[78,27,1.15],[-25,-49,.9],[-58,28,.8]].map(([x,y,r])=>fill('M'+x+' '+(y-r*2)+'l'+[r*.55,r*1.45,r*1.45,r*.55,-r*1.45,r*.55,-r*.55,r*1.45,-r*.55,-r*1.45,-r*1.45,-r*.55,r*1.45,-r*.55].join(' ')+'Z',ink)).join('')+
   fill('M-76 56v-7h6v-8h6v5h5v-5h3v-2h5v6h4v-4h7v7h6v-5h5v5h6v-2h5v10z',a)+
   line('M-54 42h.5m-.5 3h.5m9 -2h2m12 3h.1m-36-2h.1',b,1.15)
 // One uninterrupted racing stripe. The checks stay on the straight part
 // of the frame, away from both the corner radius and the display cutout.
 return fill('M-51 -56h16V56h-16zM-33 -56h2V56h-2Z',b)+
  Array.from({length:5},(_,i)=>fill('M'+(-51+4*(i%2))+' '+(36+4*i)+'h4v4h-4zM'+(-43+4*(i%2))+' '+(36+4*i)+'h4v4h-4z',ink)).join('')
}
function face([name,bg,ink,a,b],idx){
 const led=idx===1||idx===2?'#bafd88':'#80f1b3'
 const speaker=Array.from({length:5},(_,i)=>line('M'+(64+i*2.6)+' 36l1.5 -4',ink,1.26)).join('')
 const screws=[-81,81].map(x=>[-40,40].map(y=>circle(x,y,3,'#151920')+circle(x,y-.2,2.4,'#364047')+circle(x,y,.94,'#11171d')).join('')).join('')
 const badge=fill('M-6 55v-2h2v-2h2v-2h4v2h2v2h2v2Z',idx===0?orange:b)

 return '<svg xmlns="http://www.w3.org/2000/svg" width="1840" height="1120" viewBox="-92 -56 184 112">'+
  '<defs><linearGradient id="grain" x2="0.5" y2="1"><stop stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#10121b" stop-opacity=".05"/></linearGradient></defs>'+
  '<rect x="-92" y="-56" width="184" height="112" fill="'+bg+'"/>'+motif(idx,a,b,ink)+badge+
  '<g opacity=".8">'+speaker+'</g>'+screws+'<rect x="-70" y="-52" width="9" height="3.1" rx="1.55" fill="#192635"/>'+line('M-68 -50.45h3.5',led,1.35)+
  '<rect x="-92" y="-56" width="184" height="112" fill="url(#grain)"/></svg>'
}
export const plates=collection.map(face)
