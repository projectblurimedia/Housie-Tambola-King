// Many premium lion symbols: mane styles × face styles, drawn as grey height maps (unit coords) and lit as metal relief.
const fs=require('fs');const B=require('./lions.cjs');
const g=v=>{const c=Math.max(0,Math.min(255,Math.round(v*255)));return `rgb(${c},${c},${c})`};
const n=v=>(+v).toFixed(3);
function rnd(s){return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646}}
const pol=(a,r,sx=.94,dy=0)=>[Math.cos(a)*r*sx,Math.sin(a)*r+dy];
// ---------- relief with a chosen metal colour
function relief(id,k,inner,metal){const sd=v=>(v*k).toFixed(2);const M=metal||{d:'#F2C55C',s:'#FFF4D2',sh:[.36,.22,.04],gm:[1.25,1.3,1.5]};
 return `<g><defs><filter id="${id}hb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=".04"/></filter>
 <radialGradient id="${id}ns" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${g(.6)}"/></radialGradient>
 <filter id="${id}lt" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
  <feColorMatrix in="SourceGraphic" type="luminanceToAlpha" result="ht"/><feGaussianBlur in="ht" stdDeviation="${sd(.006)}" result="hs"/>
  <feDiffuseLighting in="hs" surfaceScale="${sd(.09)}" diffuseConstant="1.15" lighting-color="${M.d}" result="df"><feDistantLight azimuth="235" elevation="48"/></feDiffuseLighting>
  <feSpecularLighting in="hs" surfaceScale="${sd(.09)}" specularConstant="1.1" specularExponent="22" lighting-color="${M.s}" result="sp"><feDistantLight azimuth="235" elevation="52"/></feSpecularLighting>
  <feComposite in="sp" in2="SourceAlpha" operator="in" result="sp2"/><feComposite in="df" in2="SourceAlpha" operator="in" result="df2"/>
  <feComposite in="df2" in2="sp2" operator="arithmetic" k2="1" k3=".9" result="lit"/>
  <feComponentTransfer in="lit" result="lit2"><feFuncR type="gamma" exponent="${M.gm[0]}"/><feFuncG type="gamma" exponent="${M.gm[1]}"/><feFuncB type="gamma" exponent="${M.gm[2]}"/></feComponentTransfer>
  <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 ${M.sh[0]}  0 0 0 0 ${M.sh[1]}  0 0 0 0 ${M.sh[2]}  -.9 0 0 0 .9" result="sh"/><feComposite in="sh" in2="SourceAlpha" operator="in" result="sh2"/>
  <feComposite in="sh2" in2="lit2" operator="arithmetic" k2=".55" k3="1"/></filter></defs><g filter="url(#${id}lt)"><g transform="scale(${k})">${inner(id)}</g></g></g>`;}
const SILVER={d:'#E4E8EE',s:'#FFFFFF',sh:[.16,.18,.22],gm:[1.2,1.2,1.15]};
const ROSE={d:'#F0B08A',s:'#FFF0E6',sh:[.36,.16,.1],gm:[1.2,1.35,1.45]};
// ---------- MANES (each fills to ~0.95)
const M={};
M.locks=(R)=>{let h='<circle r=".55" fill="'+g(.4)+'"/>';for(let L=0;L<4;L++){const N=[34,38,36,32][L];for(let i=0;i<N;i++){const a=(i+R()*.5+L*.3)/N*Math.PI*2;const r=[.62,.56,.5,.44][L];const [x,y]=pol(a,r);h+=lockS(x,y,a,[.34,.3,.24,.18][L]*(.85+.3*R()),.075-L*.008,(Math.cos(a)>0?1:-1)*.5,[.55,.65,.76,.86][L]);}}return h;};
function lockS(x,y,a,len,W,sw,val){const pts=[];const N=10;let d=a;for(let i=0;i<=N;i++){pts.push([x,y,d]);const t=i/N;d=a+sw*(Math.sin(t*Math.PI*1.3)-0.3);x+=Math.cos(d)*len/N;y+=Math.sin(d)*len/N;}
 const L=[],Rr=[];pts.forEach(([x,y,d],i)=>{const t=i/N;const w=W*(t<0.3?0.55+1.5*t:1-0.75*Math.pow((t-0.3)/0.7,1.5));const nx=-Math.sin(d),ny=Math.cos(d);L.push([x+nx*w,y+ny*w]);Rr.push([x-nx*w,y-ny*w]);});
 const P=L.concat(Rr.reverse());return '<path d="M'+P.map(p=>n(p[0])+' '+n(p[1])).join(' L')+'Z" fill="'+g(val)+'" stroke="'+g(val*.45)+'" stroke-width=".006"/><path d="M'+pts.slice(1,N).map(p=>n(p[0])+' '+n(p[1])).join(' L')+'" stroke="'+g(Math.min(1,val+.15))+'" stroke-width="'+n(W*.5)+'" fill="none" stroke-linecap="round"/>';}
// baroque scroll curls
M.curls=(R)=>{let h='<circle r=".55" fill="'+g(.4)+'"/>';const spiral=(cx,cy,a,s,dir,val)=>{let d='';const T=2.2*Math.PI;for(let i=0;i<=40;i++){const t=i/40*T;const r=s*(1-t/T*.85);const x=cx+Math.cos(a+dir*t)*r,y=cy+Math.sin(a+dir*t)*r;d+=(i?' L':'M')+n(x)+' '+n(y);}
  const tail='M'+n(cx+Math.cos(a)*s)+' '+n(cy+Math.sin(a)*s)+' Q'+n(cx+Math.cos(a-dir*.8)*s*2)+' '+n(cy+Math.sin(a-dir*.8)*s*2)+' '+n(cx+Math.cos(a-dir*.3)*s*3.2)+' '+n(cy+Math.sin(a-dir*.3)*s*3.2);
  return '<path d="'+tail+'" stroke="'+g(val*.5)+'" stroke-width="'+n(s*.7)+'" fill="none" stroke-linecap="round"/><path d="'+tail+'" stroke="'+g(val)+'" stroke-width="'+n(s*.45)+'" fill="none" stroke-linecap="round"/><path d="'+d+'" stroke="'+g(val*.5)+'" stroke-width="'+n(s*.55)+'" fill="none" stroke-linecap="round"/><path d="'+d+'" stroke="'+g(val)+'" stroke-width="'+n(s*.34)+'" fill="none" stroke-linecap="round"/>';};
 [[.82,20,.075,.6],[.68,18,.07,.75],[.55,16,.06,.9]].forEach(([r,N,s,v],L)=>{for(let i=0;i<N;i++){const a=(i+L*.5)/N*Math.PI*2;const [x,y]=pol(a,r);const dir=Math.cos(a)>0?1:-1;h+=spiral(x,y,a+Math.PI,s,dir,v);}});return h;};
// art deco sunburst: stepped chevrons and rays
M.deco=(R)=>{let h='<circle r=".55" fill="'+g(.4)+'"/>';const N=24;for(let i=0;i<N;i++){const a=i/N*Math.PI*2,da=Math.PI/N;
  for(const [r0,r1,v,w] of [[.46,.95,.55,.9],[.46,.82,.75,.6],[.46,.68,.92,.35]]){const p=[pol(a-da*w,r0),pol(a,r1),pol(a+da*w,r0),pol(a,r0+(r1-r0)*.35)];h+='<path d="M'+p.map(q=>n(q[0])+' '+n(q[1])).join(' L')+'Z" fill="'+g(v)+'" stroke="'+g(.15)+'" stroke-width=".008"/>';}
  const q=pol(a+da,.5),q2=pol(a+da,.93);h+='<path d="M'+n(q[0])+' '+n(q[1])+' L'+n(q2[0])+' '+n(q2[1])+'" stroke="'+g(.75)+'" stroke-width=".012"/>';}
 for(let i=0;i<48;i++){const [x,y]=pol(i/48*Math.PI*2,.9);h+='<circle cx="'+n(x)+'" cy="'+n(y)+'" r=".012" fill="'+g(1)+'"/>';}return h;};
// flame tongues
M.flames=(R)=>{let h='<circle r=".55" fill="'+g(.4)+'"/>';for(let L=0;L<3;L++){const N=[22,22,20][L];for(let i=0;i<N;i++){const a=(i+L*.5)/N*Math.PI*2;const r0=[.5,.48,.44][L],len=[.46,.36,.26][L];const W=[.11,.1,.09][L];const sw=(Math.cos(a)>0?1:-1)*.35;
  const tip=pol(a+sw*.35,r0+len),b1=pol(a-W,r0),b2=pol(a+W,r0),c1=pol(a-W*.3+sw*.15,r0+len*.6),c2=pol(a+W*.6+sw*.25,r0+len*.55);const v=[.55,.72,.88][L];
  h+='<path d="M'+n(b1[0])+' '+n(b1[1])+' Q'+n(c1[0])+' '+n(c1[1])+' '+n(tip[0])+' '+n(tip[1])+' Q'+n(c2[0])+' '+n(c2[1])+' '+n(b2[0])+' '+n(b2[1])+'Z" fill="'+g(v)+'" stroke="'+g(v*.4)+'" stroke-width=".008"/>';
  const m=pol(a+sw*.1,r0+len*.45);h+='<path d="M'+n(pol(a,r0)[0])+' '+n(pol(a,r0)[1])+' Q'+n(m[0])+' '+n(m[1])+' '+n(tip[0]*.97)+' '+n(tip[1]*.97)+'" stroke="'+g(Math.min(1,v+.15))+'" stroke-width=".014" fill="none"/>';}}return h;};
// lotus petals / feathers
M.petals=(R)=>{let h='<circle r=".55" fill="'+g(.4)+'"/>';[[.6,.34,.075,20,.55],[.52,.3,.07,18,.72],[.44,.26,.062,16,.88]].forEach(([r0,len,w,N,v],L)=>{for(let i=0;i<N;i++){const a=(i+L*.5)/N*Math.PI*2;const [x,y]=pol(a,r0+len/2);const deg=a*180/Math.PI;
  h+='<g transform="translate('+n(x)+' '+n(y)+') rotate('+n(deg)+')"><path d="M'+n(-len/2)+' 0 Q0 '+n(-w*1.6)+' '+n(len/2)+' 0 Q0 '+n(w*1.6)+' '+n(-len/2)+' 0Z" fill="'+g(v)+'" stroke="'+g(v*.4)+'" stroke-width=".008"/><path d="M'+n(-len/2.2)+' 0 L'+n(len/2.2)+' 0" stroke="'+g(v*.6)+'" stroke-width=".008"/>';
  for(let j=1;j<5;j++)h+='<path d="M'+n(-len/2+j*len/5)+' 0 l'+n(len*.08)+' '+n(-w*.9)+' M'+n(-len/2+j*len/5)+' 0 l'+n(len*.08)+' '+n(w*.9)+'" stroke="'+g(v*.75)+'" stroke-width=".005"/>';h+='</g>';}});return h;};
// sun rays + bead ring
M.rays=(R)=>{let h='<circle r=".55" fill="'+g(.4)+'"/>';const N=36;for(let i=0;i<N;i++){const a=i/N*Math.PI*2,da=Math.PI/N*.7;const long=i%2===0;const r1=long?.95:.8;const p=[pol(a-da,.46),pol(a,r1),pol(a+da,.46)];
  h+='<path d="M'+p.map(q=>n(q[0])+' '+n(q[1])).join(' L')+'Z" fill="'+g(long?.85:.62)+'" stroke="'+g(.2)+'" stroke-width=".006"/><path d="M'+n(pol(a,.46)[0])+' '+n(pol(a,.46)[1])+' L'+n(pol(a,r1)[0])+' '+n(pol(a,r1)[1])+'" stroke="'+g(1)+'" stroke-width=".008"/>';}
 h+='<circle r=".5" fill="'+g(.6)+'"/>';for(let i=0;i<40;i++){const [x,y]=pol(i/40*Math.PI*2,.5,1);h+='<circle cx="'+n(x)+'" cy="'+n(y)+'" r=".02" fill="'+g(1)+'"/>';}return h;};
// braided locks: chains of ovals
M.braids=(R)=>{let h='<circle r=".55" fill="'+g(.4)+'"/>';const N=26;for(let L=0;L<2;L++)for(let i=0;i<N;i++){const a=(i+L*.5)/N*Math.PI*2;const sw=(Math.cos(a)>0?1:-1)*.25;for(let j=0;j<5;j++){const t=j/4;const r=.48+t*.42-L*.04;const aa=a+sw*t;const [x,y]=pol(aa,r);const s=.055*(1-t*.4);const v=(L?.88:.62)-t*.12;
  h+='<ellipse cx="'+n(x)+'" cy="'+n(y)+'" rx="'+n(s)+'" ry="'+n(s*.6)+'" transform="rotate('+n(aa*180/Math.PI+90)+' '+n(x)+' '+n(y)+')" fill="'+g(v)+'" stroke="'+g(v*.4)+'" stroke-width=".007"/>';}}return h;};
M.lines=(R)=>{let h='<circle r=".55" fill="'+g(.4)+'"/>';for(let L=0;L<5;L++){const N=22+L*2;for(let i=0;i<N;i++){const a=(i+L*.5)/N*Math.PI*2;const r0=.44+L*.085,r1=r0+.13;const sw=(Math.cos(a)>0?1:-1)*.35;const p0=pol(a,r0),pm=pol(a+sw*.3,r0+.08),p1=pol(a+sw*.55,r1);h+='<path d="M'+n(p0[0])+' '+n(p0[1])+' Q'+n(pm[0])+' '+n(pm[1])+' '+n(p1[0])+' '+n(p1[1])+'" stroke="'+g(1)+'" stroke-width=".022" fill="none" stroke-linecap="round"/>';}}return h;};
M.facets=(R)=>{let h='';const tri=(a,b,c,v)=>h+='<path d="M'+[a,b,c].map(p=>n(p[0])+' '+n(p[1])).join(' L')+'Z" fill="'+g(v)+'" stroke="'+g(v*.5)+'" stroke-width=".008"/>';
 const ring=(r0,r1,N,off,vs)=>{for(let i=0;i<N;i++){const a0=(i+off)/N*Math.PI*2,a1=(i+1+off)/N*Math.PI*2,am=(a0+a1)/2;const p=(a,r)=>[Math.cos(a)*r*.95,Math.sin(a)*r+.03];tri(p(a0,r0),p(a1,r0),p(am,r1),vs[i%vs.length]);tri(p(a1,r0),p(am,r1),p(a1+(a1-a0)*.5,r1*.92),vs[(i+1)%vs.length]*.85);}};
 ring(.62,.94,18,0,[.32,.44,.28,.4]);ring(.5,.76,18,.5,[.46,.56,.4,.52]);return h;};
// ---------- FACES
const F={};
const realSrc=fs.readFileSync(__dirname+'/lion3.cjs','utf8');const rs=realSrc.slice(realSrc.indexOf(' // ---- face: sculpted'),realSrc.indexOf(' // ---- defs + lighting'));
F.real=new Function('id','R',"const g="+g.toString()+";const f=v=>(+v).toFixed(3);let h='';"+rs+";return h;");
F.real.eyes=[[-.18,-.11],[.18,-.11]];
// heraldic: bold, stylised, symmetric
F.heraldic=(id)=>{let h='';const half=[[0,-.5],[.24,-.48],[.4,-.34],[.44,-.12],[.48,.1],[.42,.3],[.3,.46],[.14,.56],[0,.58]];const P=half.concat(half.slice(1,-1).map(([x,y])=>[-x,y]).reverse());
 h+='<path d="M'+P.map(p=>n(p[0])+' '+n(p[1])).join(' L')+'Z" fill="'+g(.6)+'" stroke="'+g(.15)+'" stroke-width=".02" stroke-linejoin="round"/>';
 let s='<path d="M-.09 -.46 L.09 -.46 L.12 .06 L-.12 .06Z" fill="'+g(1)+'"/>';
 for(const m of [1,-1]){s+='<ellipse cx="'+m*.2+'" cy=".27" rx=".17" ry=".14" fill="'+g(1)+'"/><ellipse cx="'+m*.18+'" cy="-.1" rx=".11" ry=".05" fill="'+g(.25)+'"/><ellipse cx="'+m*.33+'" cy=".08" rx=".1" ry=".14" fill="'+g(.85)+'"/>';}
 s+='<ellipse cx="0" cy="-.33" rx=".26" ry=".1" fill="'+g(.9)+'"/>';h+='<g filter="url(#'+id+'hb)">'+s+'</g>';
 for(const m of [1,-1]){h+='<path d="M'+m*.04+' -.2 C'+m*.14+' -.3 '+m*.3+' -.3 '+m*.4+' -.18 C'+m*.3+' -.24 '+m*.16+' -.22 '+m*.06+' -.14Z" fill="'+g(1)+'" stroke="'+g(.15)+'" stroke-width=".012"/>';
  h+='<path d="M'+m*.08+' -.08 L'+m*.2+' -.15 L'+m*.3+' -.13 L'+m*.2+' -.06Z" fill="'+g(.1)+'"/><circle cx="'+m*.2+'" cy="-.11" r=".018" fill="'+g(.85)+'"/>';
  h+='<path d="M'+m*.03+' .22 C'+m*.12+' .18 '+m*.28+' .2 '+m*.36+' .32 C'+m*.38+' .38 '+m*.32+' .42 '+m*.28+' .38" stroke="'+g(.15)+'" stroke-width=".02" fill="none" stroke-linecap="round"/>';
  for(let i=0;i<3;i++)h+='<circle cx="'+n(m*(.12+i*.06))+'" cy="'+n(.28+i*.01)+'" r=".01" fill="'+g(.2)+'"/>';
  h+='<path d="M'+m*.1+' -.04 Q'+m*.14+' .06 '+m*.18+' .14" stroke="'+g(.2)+'" stroke-width=".016" fill="none"/>';}
 h+='<path d="M-.16 .06 L.16 .06 L.05 .19 L0 .22 L-.05 .19Z" fill="url(#'+id+'ns)" stroke="'+g(.12)+'" stroke-width=".014"/><path d="M0 .22 V.3 M-.08 .4 Q0 .44 .08 .4" stroke="'+g(.12)+'" stroke-width=".018" fill="none"/>';
 h+='<path d="M-.06 .48 L0 .62 L.06 .48" fill="'+g(.85)+'" stroke="'+g(.2)+'" stroke-width=".01"/>';
 for(let i=-2;i<=2;i++)h+='<path d="M'+n(i*.05)+' -.48 l'+n(i*.01)+' .09" stroke="'+g(.4)+'" stroke-width=".008"/>';return h;};
F.heraldic.eyes=[[-.2,-.11],[.2,-.11]];
F.roar=(id)=>{const src=B.roar.toString();let h='';const half=[[0,-.48],[.22,-.46],[.38,-.34],[.42,-.12],[.46,.08],[.42,.28],[.3,.46],[.15,.56],[0,.58]];const P=half.concat(half.slice(1,-1).map(([x,y])=>[-x,y]).reverse());
 const full=B.roar(id);const cut=full.indexOf('<path d="M0 -.48');return full.slice(full.indexOf('<path',full.lastIndexOf('fill="rgb(140,140,140)"')>0?0:0)).replace(/^[\s\S]*?(<path d="M0\.000 -0\.480|<path d="M0 -\.48)/,'$1');};
F.roar=(id)=>{const full=B.roar(id);const i=full.indexOf('<path d="M0.000 -0.480');return i>=0?full.slice(i):full;};
F.roar.eyes=[[-.18,-.1],[.18,-.1]];
F.line=(id)=>{const full=B.line(id);const i=full.indexOf('<path d="M0.000 -0.480');return '<circle r=".5" fill="'+g(.45)+'"/>'+(i>=0?full.slice(i):'');};
F.line.eyes=[[-.18,-.1],[.18,-.1]];
F.geo=(id)=>{const parts=require('./lions.cjs').geo(id).split('<path');return parts.slice(73).map(p=>'<path'+p).join('');};
F.geo.eyes=[[-.19,-.11],[.19,-.11]];
module.exports={relief,M,F,SILVER,ROSE,rnd,g,n};
// realistic hair: each flame tongue / petal is a cluster of fine strands with dark gaps
function strand(x,y,a,len,W,sw,val){const pts=[];const N=14;let d=a;for(let i=0;i<=N;i++){pts.push([x,y,d]);const t=i/N;d=a+sw*(Math.sin(t*Math.PI*1.1)-0.25);x+=Math.cos(d)*len/N;y+=Math.sin(d)*len/N;}
 const L=[],Rr=[];pts.forEach(([x,y,d],i)=>{const t=i/N;const w=W*Math.pow(1-t,0.8)*(t<.12?.6+t*3.3:1);const nx=-Math.sin(d),ny=Math.cos(d);L.push([x+nx*w,y+ny*w]);Rr.push([x-nx*w,y-ny*w]);});
 const P=L.concat(Rr.reverse());return '<path d="M'+P.map(p=>n(p[0])+' '+n(p[1])).join(' L')+'Z" fill="'+g(val)+'" stroke="'+g(val*.35)+'" stroke-width=".004"/><path d="M'+pts.slice(1,N-2).map(p=>n(p[0])+' '+n(p[1])).join(' L')+'" stroke="'+g(Math.min(1,val+.18))+'" stroke-width="'+n(W*.35)+'" fill="none" stroke-linecap="round"/>';}
M.flamesHair=(R)=>{let h='<circle r=".52" fill="'+g(.35)+'"/>';
 [[.5,.48,24,.62],[.47,.4,24,.74],[.44,.3,22,.86]].forEach(([r0,len,N,v],L)=>{for(let i=0;i<N;i++){const a=(i+L*.5+R()*.3)/N*Math.PI*2;const sw=(Math.cos(a)>0?1:-1)*(.35+.15*R());
  const K=9;for(let j=0;j<K;j++){const u=(j/(K-1)-.5);const aa=a+u*.18;const [x,y]=pol(aa,r0);const l=len*(1-Math.abs(u)*.7)*(.9+.2*R());h+=strand(x,y,a+u*.08,l,.016,sw*(1+u*.4),v*(0.9+.15*R()));}}});return h;};
M.petalsHair=(R)=>{let h='<circle r=".52" fill="'+g(.35)+'"/>';
 [[.62,.34,18,.58],[.55,.32,18,.68],[.48,.3,16,.78],[.42,.26,16,.88]].forEach(([r0,len,N,v],L)=>{for(let i=0;i<N;i++){const a=(i+L*.5)/N*Math.PI*2;
  const K=13;for(let j=0;j<K;j++){const u=(j/(K-1)-.5);const [x,y]=pol(a+u*.22,r0);const l=len*(1-u*u*1.8)*(.92+.16*R());h+=strand(x,y,a+u*.7,l,.018,-u*1.3,v*(0.9+.15*R()));}}});return h;};
// generic strand following an angle function dir(t)
function strandF(x,y,dir,len,W,val){const pts=[];const N=16;for(let i=0;i<=N;i++){const t=i/N;const d=dir(t);pts.push([x,y,d]);x+=Math.cos(d)*len/N;y+=Math.sin(d)*len/N;}
 const L=[],Rr=[];pts.forEach(([x,y,d],i)=>{const t=i/N;const w=W*Math.pow(1-t,0.8)*(t<.12?.6+t*3.3:1);const nx=-Math.sin(d),ny=Math.cos(d);L.push([x+nx*w,y+ny*w]);Rr.push([x-nx*w,y-ny*w]);});
 const P=L.concat(Rr.reverse());return '<path d="M'+P.map(p=>n(p[0])+' '+n(p[1])).join(' L')+'Z" fill="'+g(val)+'" stroke="'+g(val*.35)+'" stroke-width=".004"/><path d="M'+pts.slice(1,N-3).map(p=>n(p[0])+' '+n(p[1])).join(' L')+'" stroke="'+g(Math.min(1,val+.18))+'" stroke-width="'+n(W*.35)+'" fill="none" stroke-linecap="round"/>';}
const hairRing=(R,rings,per,fn)=>{let h='<circle r=".5" fill="'+g(.35)+'"/>';rings.forEach(([r0,len,N,v],L)=>{for(let i=0;i<N;i++){const a=(i+L*.5+R()*.4)/N*Math.PI*2;for(let j=0;j<per;j++){const u=j/(per-1)-.5;const aa=a+u*(Math.PI*2/N)*1.1;const [x,y]=pol(aa,r0+R()*.02);h+=fn(x,y,aa,u,len*(.85+.3*R()),v*(.9+.15*R()),L);}}});return h;};
const R4=[[.5,.44,30,.6],[.47,.36,30,.72],[.44,.28,28,.84]];
M.windHair=(R)=>hairRing(R,R4,6,(x,y,a,u,len,v)=>{const toR=Math.atan2(Math.sin(a),Math.cos(a)+0.9);let df=toR-a;while(df>Math.PI)df-=2*Math.PI;while(df<-Math.PI)df+=2*Math.PI;return strandF(x,y,t=>a+df*t*.8+.25*Math.sin(t*3+u),len*(.9+.25*Math.max(0,Math.cos(a))),.016,v);});
M.curlyHair=(R)=>hairRing(R,R4,5,(x,y,a,u,len,v)=>{const s=Math.cos(a)>0?1:-1;return strandF(x,y,t=>a+s*(t>.55?(t-.55)*7:0),len*.9,.018,v);});
M.longHair=(R)=>hairRing(R,[[.5,.5,30,.6],[.47,.42,30,.72],[.44,.32,28,.84]],6,(x,y,a,u,len,v)=>{const down=Math.PI/2;let df=down-a;while(df>Math.PI)df-=2*Math.PI;while(df<-Math.PI)df+=2*Math.PI;return strandF(x,y,t=>a+df*t*.75,len*(1+.5*Math.max(0,Math.sin(a))),.016,v);});
M.spikeHair=(R)=>hairRing(R,[[.5,.46,36,.65],[.46,.34,34,.8]],5,(x,y,a,u,len,v)=>strandF(x,y,t=>a+u*.15,len,.014,v));
M.waveHair=(R)=>hairRing(R,R4,5,(x,y,a,u,len,v)=>strandF(x,y,t=>a+.45*Math.sin(t*Math.PI*2.4+u*2),len,.017,v));
M.shortHair=(R)=>hairRing(R,[[.48,.22,40,.68],[.45,.18,40,.82],[.42,.14,36,.92]],5,(x,y,a,u,len,v)=>strandF(x,y,t=>a+u*.6*t,len,.016,v));
M.denseHair=(R)=>hairRing(R,[[.52,.44,34,.5],[.5,.4,34,.6],[.47,.34,32,.7],[.45,.28,30,.8],[.43,.2,28,.9]],5,(x,y,a,u,len,v)=>{const s=Math.cos(a)>0?1:-1;return strandF(x,y,t=>a+s*.35*Math.sin(t*Math.PI),len,.015,v);});
M.swirlHair=(R)=>hairRing(R,R4,6,(x,y,a,u,len,v)=>strandF(x,y,t=>a+1.1*t,len,.016,v));
