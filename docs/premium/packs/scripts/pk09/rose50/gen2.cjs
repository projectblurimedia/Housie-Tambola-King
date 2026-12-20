const fs=require('fs');const {topRose,cupRose,stem,sepals}=require('./roses.cjs');
const f2=v=>(+v).toFixed(2);
let D='';const L=[];
const GOLD=id=>`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF3B8"/><stop offset=".3" stop-color="#F2C553"/><stop offset=".55" stop-color="#A8741A"/><stop offset=".8" stop-color="#F6D77B"/><stop offset="1" stop-color="#7A5210"/></linearGradient>`;
D+=GOLD('gg')+`<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".65"/></filter>
<radialGradient id="crim" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#8a0f22"/><stop offset="1" stop-color="#2a0309"/></radialGradient>`;
const R=46;
// frames
const medal=r=>`<circle r="${r+6}" fill="url(#gg)" filter="url(#sh)"/><circle r="${r+2}" fill="none" stroke="#5a3a08" stroke-width="1.2"/><circle r="${r}" fill="#0c0204"/>`;
const beads=(r,n)=>{let s='';for(let i=0;i<n;i++){const a=i/n*6.283;s+=`<circle cx="${f2(Math.cos(a)*r)}" cy="${f2(Math.sin(a)*r)}" r="1.7" fill="#FFE9A6"/>`;}return s;};
const coin=(r,fill)=>`<circle r="${r}" fill="${fill||'#0c0204'}" stroke="url(#gg)" stroke-width="5" filter="url(#sh)"/>${beads(r-6,44)}`;
const leafG=(x,y,a,sc=1)=>`<g transform="translate(${f2(x)},${f2(y)}) rotate(${f2(a)}) scale(${sc})"><path d="M0,0 C4,-6 13,-6 17,0 C13,6 4,6 0,0Z" fill="url(#gg)" stroke="#5a3a08" stroke-width=".5"/><path d="M1,0 L15,0" stroke="#7A5210" stroke-width=".6"/></g>`;
// laurel: leaves climb both sides from the bottom
const laurel=r=>{let s='';for(const sd of[-1,1])for(let i=0;i<7;i++){const a=(100+i*20)*Math.PI/180;const x=sd*Math.sin(a)*r,y=-Math.cos(a)*r;const ang=sd>0?(a*57.3-180+90+180):(180-a*57.3-90);s+=leafG(x,y,sd>0?(a*57.3-90-200):(-(a*57.3-90)+20),1);}
 return `<path d="M${f2(-Math.sin(100*Math.PI/180)*r)},${f2(-Math.cos(100*Math.PI/180)*r)} A${r} ${r} 0 0 0 ${f2(Math.sin(100*Math.PI/180)*r)},${f2(-Math.cos(100*Math.PI/180)*r)}" fill="none" stroke="url(#gg)" stroke-width="1.6" opacity="0"/>`+s;};
const wingArc=r=>{let s="";for(const sd of[-1,1])for(let i=0;i<6;i++){const a=(48+i*11)*Math.PI/180,deg=a*57.2958;const x=sd*Math.sin(a)*r,y=-Math.cos(a)*r;s+=leafG(x,y,sd>0?deg-180-12:-deg+12,1.05-i*.07);}return s;};
const halo=r=>`<circle r="${r}" fill="none" stroke="url(#gg)" stroke-width="2.4"/><circle r="${r+5}" fill="none" stroke="url(#gg)" stroke-width=".8" opacity=".7"/>`;
const heart=s=>`<path d="M0,${f2(s*.9)} C${f2(-s*1.3)},${f2(s*.1)} ${f2(-s*1.1)},${f2(-s*1)} 0,${f2(-s*.45)} C${f2(s*1.1)},${f2(-s*1)} ${f2(s*1.3)},${f2(s*.1)} 0,${f2(s*.9)}Z" fill="#0c0204" stroke="url(#gg)" stroke-width="4" filter="url(#sh)"/>`;
const octa=r=>{const p=[];for(let i=0;i<8;i++){const a=(i+.5)/8*6.283;p.push(f2(Math.cos(a)*r)+','+f2(Math.sin(a)*r));}return `<polygon points="${p.join(' ')}" fill="#0c0204" stroke="url(#gg)" stroke-width="5" filter="url(#sh)"/>`;};
const dew=(pts)=>pts.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".22"/><circle cx="${x-r*.3}" cy="${y-r*.3}" r="${r*.4}" fill="#fff" opacity=".9"/>`).join('');
const spark=(pts)=>pts.map(([x,y,s])=>`<path d="M${x},${y-s} L${x+s*.2},${y-s*.2} L${x+s},${y} L${x+s*.2},${y+s*.2} L${x},${y+s} L${x-s*.2},${y+s*.2} L${x-s},${y} L${x-s*.2},${y-s*.2}Z" fill="#FFF3C4"/>`).join('');
const rubyHeart=`<circle r="5.5" fill="#d40f2b" stroke="url(#gg)" stroke-width="1.6"/><circle cx="-1.6" cy="-1.6" r="1.6" fill="#fff" opacity=".85"/>`;

const RINGS={
 std:null,
 bloom:[[6,.24,1,.44,0],[6,.18,.84,.38,30],[5,.12,.66,.33,12],[5,.08,.5,.28,48],[4,.05,.36,.22,20]],
 tight:[[5,.25,.9,.5,0],[4,.18,.66,.44,40]],
 narrow:[[7,.22,1,.32,0],[7,.16,.8,.28,25],[6,.1,.6,.24,8],[5,.06,.42,.2,40]],
};
const T=(name,col,opt,wrap,sc=1)=>L.push({name,draw:()=>{const r=topRose(R*sc,col,{...opt,rings:RINGS[opt.shape||'std']||undefined,core:opt.shape==='tight'?.42:undefined});D+=r.defs;return wrap(`<g filter="url(#sh)">${r.g}</g>`);}});
const Cp=(name,col,opt,wrap,sc=1)=>L.push({name,draw:()=>{const r=cupRose(R*sc,col,opt);D+=r.defs;return wrap(`<g filter="url(#sh)">${r.g}</g>`);}});
const bare=x=>x;
const inMedal=x=>medal(50)+`<g transform="scale(.82)">${x}</g>`;
const inCoin=x=>coin(52)+`<g transform="scale(.78)">${x}</g>`;
const inCrimCoin=x=>coin(52,'url(#crim)')+`<g transform="scale(.78)">${x}</g>`;
const withLaurel=x=>laurel(56)+`<g transform="scale(.86)">${x}</g>`;
const withHalo=x=>halo(54)+`<g transform="scale(.9)">${x}</g>`;
const withWings=x=>wingArc(46)+`<g transform="scale(.8)">${x}</g>`;
const onStem=(x,o={})=>`<g transform="translate(0,-22) scale(.62)">${stem(R,'gg',o)}${sepals(R,'gg')}${x}</g>`;
const inHeart=x=>heart(46)+`<g transform="translate(0,-4) scale(.62)">${x}</g>`;
const inOcta=x=>octa(54)+`<g transform="scale(.8)">${x}</g>`;

// 1–12 top view
T('Velvet rose','velvet',{},bare);
T('Gold-edged rose','dark',{gold:1},bare);
T('Black rose · crimson edge','black',{lip:'#e0405a'},bare);
T('Ruby rose','ruby',{},bare);
T('Wine rose · gold edge','wine',{gold:1},bare);
T('Garnet rose','garnet',{},bare);
T('Full bloom velvet','velvet',{shape:'bloom'},bare);
T('Full bloom black · gold','black',{shape:'bloom',gold:1},bare);
T('Tight bud dark','dark',{shape:'tight'},bare);
T('Tight bud ruby · gold','ruby',{shape:'tight',gold:1},bare);
T('Star petals dark','dark',{shape:'narrow'},bare);
T('Star petals black · gold','black',{shape:'narrow',gold:1},bare);
// 13–20 top view framed
T('Velvet rose · gold medal','velvet',{},inMedal);
T('Black gold rose · medal','black',{gold:1},inMedal);
T('Dark rose · beaded coin','dark',{},inCoin);
T('Ruby rose · laurel','ruby',{},withLaurel);
T('Wine rose · halo','wine',{gold:1},withHalo);
T('Black rose · ruby heart','black',{gold:1},x=>inMedal(x+rubyHeart)+laurel(64));
T('Rose with dew','velvet',{},x=>x+dew([[-16,-20,4],[18,10,3],[-4,22,2.5]]));
T('Full bloom ruby · medal','ruby',{shape:'bloom'},inMedal);
// 21–32 cupped 3/4 view
Cp('Cupped velvet','velvet',{},bare);
Cp('Cupped · gold edge','dark',{gold:1},bare);
Cp('Cupped black · crimson','black',{lip:'#e0405a'},bare);
Cp('Cupped ruby','ruby',{},bare);
Cp('Cupped wine · gold','wine',{gold:1},bare);
Cp('Cupped garnet','garnet',{},bare);
Cp('Half-open velvet','velvet',{open:1},bare);
Cp('Half-open black · gold','black',{open:1,gold:1},bare);
Cp('Velvet on gold stem','velvet',{},onStem);
Cp('Gold-edged on gold stem','dark',{gold:1},onStem);
Cp('Black rose on gold stem','black',{lip:'#e0405a'},onStem);
Cp('Ruby on stem · thorn','ruby',{},x=>onStem(x,{thorn:1}));
// 33–40 cupped framed
Cp('Cupped velvet · medal','velvet',{},inMedal);
Cp('Cupped black gold · medal','black',{gold:1},inMedal);
Cp('Cupped dark · beaded coin','dark',{gold:1},inCoin);
Cp('Cupped ruby · laurel','ruby',{},withLaurel);
Cp('Cupped wine · halo','wine',{gold:1},withHalo);
Cp('Cupped with dew','velvet',{},x=>x+dew([[-20,-6,4],[16,8,3],[6,-30,2.5]]));
Cp('Half-open ruby on stem','ruby',{open:1},onStem);
Cp('Cupped garnet · medal','garnet',{gold:1},inMedal);
// 41–50 special
L.push({name:'Rose pair · crossed stems',draw:()=>{const a=cupRose(R*.62,'dark',{gold:1}),b=cupRose(R*.62,'velvet',{});D+=a.defs+b.defs;
 return `<g transform="translate(-16,-8) rotate(-18)"><g transform="translate(0,-6)">${stem(R*.62,'gg',{leaves:0})}${sepals(R*.62,'gg')}</g><g filter="url(#sh)" transform="translate(0,-6)">${a.g}</g></g><g transform="translate(16,-8) rotate(18)"><g transform="translate(0,-6)">${stem(R*.62,'gg',{leaves:0})}${sepals(R*.62,'gg')}</g><g filter="url(#sh)" transform="translate(0,-6)">${b.g}</g></g>${leafG(-4,40,200)}${leafG(4,40,-20)}`;}});
L.push({name:'Bouquet of three',draw:()=>{const a=cupRose(R*.48,'dark',{gold:1}),b=cupRose(R*.48,'velvet',{}),c=cupRose(R*.48,'black',{lip:'#e0405a'});D+=a.defs+b.defs+c.defs;
 return `<path d="M-6,8 L-2,52 M0,6 L0,52 M6,8 L2,52" stroke="url(#gg)" stroke-width="2.6"/><path d="M-12,40 L12,40 L8,48 L-8,48Z" fill="url(#gg)"/><g filter="url(#sh)"><g transform="translate(-22,-4)">${c.g}</g><g transform="translate(22,-4)">${b.g}</g><g transform="translate(0,-20)">${a.g}</g></g>`;}});
T('Rose · gold leaf wings','dark',{gold:1},withWings);
Cp('Cupped · gold leaf wings','velvet',{},withWings);
T('Black rose · crimson coin','black',{gold:1},inCrimCoin);
Cp('Cupped rose · gold heart','dark',{gold:1},inHeart);
T('Rose · gold heart','velvet',{},inHeart);
T('Gold-tipped rose · beaded','velvet',{gold:1},x=>coin(52)+`<g transform="scale(.8)">${x}</g>`+spark([[30,-34,5],[-34,30,4]]));
Cp('Black rose · gold sparkles','black',{gold:1},x=>x+spark([[-40,-34,6],[38,-40,5],[44,20,4]]));
T('Garnet rose · octagon','garnet',{gold:1},inOcta);

const COLS=10,TW=200,TH=236;let body='';
L.forEach((it,i)=>{const g=it.draw();const x=(i%COLS)*TW,y=Math.floor(i/COLS)*TH;
 body+=`<g transform="translate(${x},${y})"><rect x="6" y="6" width="${TW-12}" height="${TH-12}" rx="14" fill="#14060a" stroke="#3a1a22"/><g transform="translate(${TW/2},${TH/2-16}) scale(1.3)">${g}</g>
 <text x="${TW/2}" y="${TH-38}" text-anchor="middle" font-family="Georgia,serif" font-size="22" font-weight="700" fill="#F2C553">${i+1}</text>
 <text x="${TW/2}" y="${TH-17}" text-anchor="middle" font-family="Segoe UI,sans-serif" font-size="12.5" fill="#e9cdd3">${it.name}</text></g>`;});
const W=COLS*TW,H=Math.ceil(L.length/COLS)*TH;
fs.writeFileSync(__dirname+'/sheet3.html',`<html><body style="margin:0;background:#0a0204"><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>${D}</defs>${body}</svg></body></html>`);
console.log(L.length,W,H);
