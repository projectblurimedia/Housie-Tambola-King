// Five different lion symbols as grey height maps (unit coords, white = raised), lit as gold relief.
const g=v=>{const c=Math.max(0,Math.min(255,Math.round(v*255)));return `rgb(${c},${c},${c})`};
const n=v=>(+v).toFixed(3);
function rnd(s){return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646}}
const catmull=(p,closed=true)=>{const N=p.length;let d='M'+n(p[0][0])+' '+n(p[0][1]);const last=closed?N:N-1;for(let i=0;i<last;i++){const p0=p[(i-1+N)%N],p1=p[i],p2=p[(i+1)%N],p3=p[(i+2)%N];const q0=closed||i>0?p0:p1,q3=closed||i+2<N?p3:p2;d+=' C'+n(p1[0]+(p2[0]-q0[0])/6)+' '+n(p1[1]+(p2[1]-q0[1])/6)+' '+n(p2[0]-(q3[0]-p1[0])/6)+' '+n(p2[1]-(q3[1]-p1[1])/6)+' '+n(p2[0])+' '+n(p2[1]);}return d+(closed?'Z':'')};
// a flowing lock of mane from (x,y) heading at angle a
function lock(x,y,a,len,W,sw,val,R){const pts=[];const N=10;let d=a;for(let i=0;i<=N;i++){pts.push([x,y,d]);const t=i/N;d=a+sw*(Math.sin(t*Math.PI*1.3)-0.3);x+=Math.cos(d)*len/N;y+=Math.sin(d)*len/N;}
 const L=[],Rr=[];pts.forEach(([x,y,d],i)=>{const t=i/N;const w=W*(t<0.3?0.55+1.5*t:1-0.75*Math.pow((t-0.3)/0.7,1.5));const nx=-Math.sin(d),ny=Math.cos(d);L.push([x+nx*w,y+ny*w]);Rr.push([x-nx*w,y-ny*w]);});
 const P=L.concat(Rr.reverse());let s='<path d="M'+P.map(p=>n(p[0])+' '+n(p[1])).join(' L')+'Z" fill="'+g(val)+'" stroke="'+g(val*.45)+'" stroke-width=".006"/>';
 s+='<path d="M'+pts.slice(1,N).map(p=>n(p[0])+' '+n(p[1])).join(' L')+'" stroke="'+g(Math.min(1,val+.15))+'" stroke-width="'+n(W*.5)+'" fill="none" stroke-linecap="round"/>';return s;}
function relief(id,k,inner,mode){const sd=v=>(v*k).toFixed(2);
 const defs=`<defs><filter id="${id}hb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation=".04"/></filter>
 <filter id="${id}lt" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
  <feColorMatrix in="SourceGraphic" type="luminanceToAlpha" result="ht"/><feGaussianBlur in="ht" stdDeviation="${sd(.006)}" result="hs"/>
  <feDiffuseLighting in="hs" surfaceScale="${sd(.09)}" diffuseConstant="1.15" lighting-color="#F2C55C" result="df"><feDistantLight azimuth="235" elevation="48"/></feDiffuseLighting>
  <feSpecularLighting in="hs" surfaceScale="${sd(.09)}" specularConstant="1.1" specularExponent="22" lighting-color="#FFF4D2" result="sp"><feDistantLight azimuth="235" elevation="52"/></feSpecularLighting>
  <feComposite in="sp" in2="SourceAlpha" operator="in" result="sp2"/><feComposite in="df" in2="SourceAlpha" operator="in" result="df2"/>
  <feComposite in="df2" in2="sp2" operator="arithmetic" k2="1" k3=".9" result="lit"/>
  <feComponentTransfer in="lit" result="lit2"><feFuncR type="gamma" exponent="1.25"/><feFuncG type="gamma" exponent="1.3"/><feFuncB type="gamma" exponent="1.5"/></feComponentTransfer>
  <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 .36  0 0 0 0 .22  0 0 0 0 .04  -.9 0 0 0 .9" result="sh"/><feComposite in="sh" in2="SourceAlpha" operator="in" result="sh2"/>
  <feComposite in="sh2" in2="lit2" operator="arithmetic" k2=".55" k3="1"/></filter></defs>`;
 return `<g>${defs}<g filter="url(#${id}lt)"><g transform="scale(${k})">${inner(id)}</g></g></g>`;}

// 1 PROFILE: regal side head facing left, mane flowing back
function profile(id){const R=rnd(3);let h='';
 // mane: big mass from the brow over the crown, down the neck to the chest, locks flowing back
 h+='<path d="'+catmull([[-.3,-.42],[-.05,-.66],[.35,-.66],[.68,-.42],[.82,-.02],[.7,.4],[.42,.66],[.02,.68],[-.3,.5],[-.12,.3],[.02,0],[-.1,-.36]])+'" fill="'+g(.42)+'"/>';
 const roots=[];for(let i=0;i<=30;i++){const t=i/30;const ang=-2.3+t*3.9;roots.push([.06+Math.cos(ang)*.3,-.02+Math.sin(ang)*.42,ang]);}
 for(let L=0;L<4;L++)roots.forEach(([x,y,ang],i)=>{if(L===3&&i%2)return;const back=0.25;const dir=ang*0.55+back*0.45+(Math.sin(ang)>0?0.5:0)*0.4;const sh=[.12,.06,0,-.06][L];
  h+=lock(x+Math.cos(ang)*sh,y+Math.sin(ang)*sh,dir,[.42,.36,.3,.22][L]*(0.85+.3*R()),[.08,.075,.068,.06][L],.55,[.55,.66,.77,.86][L]*(0.95+.08*R()),R);});
 // head
 const head=[[-.02,-.42],[-.22,-.4],[-.36,-.32],[-.5,-.2],[-.66,-.1],[-.74,-.03],[-.73,.04],[-.66,.08],[-.58,.13],[-.62,.2],[-.56,.27],[-.4,.3],[-.22,.32],[-.05,.28],[.05,.1],[.06,-.15]];
 h+='<path d="'+catmull(head)+'" fill="'+g(.72)+'"/>';
 let s='';s+='<ellipse cx="-.48" cy="-.17" rx=".2" ry=".06" transform="rotate(25 -.48 -.17)" fill="'+g(1)+'"/>'; // bridge
 s+='<ellipse cx="-.3" cy="-.26" rx=".12" ry=".05" transform="rotate(-10 -.3 -.26)" fill="'+g(1)+'"/>'; // brow
 s+='<ellipse cx="-.3" cy="-.18" rx=".07" ry=".04" fill="'+g(.3)+'"/>'; // socket
 s+='<ellipse cx="-.55" cy=".07" rx=".12" ry=".08" fill="'+g(1)+'"/>'; // muzzle
 s+='<ellipse cx="-.2" cy=".05" rx=".16" ry=".14" fill="'+g(.9)+'"/>'; // cheek
 s+='<ellipse cx="-.45" cy=".24" rx=".12" ry=".05" fill="'+g(.85)+'"/>'; // chin
 h+='<g filter="url(#'+id+'hb)">'+s+'</g>';
 h+='<path d="M-.37 -.19 Q-.3 -.23 -.23 -.19 Q-.3 -.15 -.37 -.19Z" fill="'+g(.55)+'" stroke="'+g(.08)+'" stroke-width=".014"/><circle cx="-.3" cy="-.19" r=".017" fill="'+g(.1)+'"/>';
 h+='<path d="M-.38 -.22 Q-.3 -.27 -.21 -.21" stroke="'+g(.12)+'" stroke-width=".012" fill="none"/>';
 h+='<path d="M-.7 -.06 Q-.66 -.01 -.69 .02" stroke="'+g(.08)+'" stroke-width=".022" fill="none" stroke-linecap="round"/>'; // nostril
 h+='<path d="M-.68 .06 Q-.6 .1 -.5 .14 Q-.44 .17 -.4 .16" stroke="'+g(.1)+'" stroke-width=".016" fill="none" stroke-linecap="round"/>'; // mouth
 for(let i=0;i<6;i++)h+='<circle cx="'+n(-.6+(i%3)*.04)+'" cy="'+n(.03+Math.floor(i/3)*.035)+'" r=".006" fill="'+g(.35)+'"/>';
 for(let i=0;i<3;i++)h+='<path d="M-.56 '+n(.05+i*.02)+' Q-.75 '+n(.03+i*.04)+' -.9 '+n(.02+i*.07)+'" stroke="'+g(.7)+'" stroke-width=".005" fill="none"/>';
 h+='<path d="M-.4 -.2 Q-.38 -.05 -.3 .05" stroke="'+g(.4)+'" stroke-width=".01" fill="none"/>';
 for(let i=0;i<8;i++)h+='<path d="M'+n(-.15+i*.025)+' '+n(-.38+i*.01)+' q.05 .05 .06 .12" stroke="'+g(.55)+'" stroke-width=".006" fill="none"/>';
 return h;}

// 2 ROARING: front head, open mouth with fangs
function roar(id){const R=rnd(9);let h='';
 h+='<circle r=".9" fill="'+g(.4)+'"/>';
 for(let L=0;L<4;L++){const nn=[36,40,38,34][L];for(let i=0;i<nn;i++){const a=(i+R()*.5+L*.3)/nn*Math.PI*2;const r=[.62,.56,.5,.44][L];h+=lock(Math.cos(a)*r*.9,Math.sin(a)*r,a,[.34,.3,.24,.18][L]*(0.85+.3*R()),.075-L*.008,(Math.cos(a)>0?1:-1)*.5,[.55,.65,.76,.86][L],R);}}
 const half=[[0,-.48],[.22,-.46],[.38,-.34],[.42,-.12],[.46,.08],[.42,.28],[.3,.46],[.15,.56],[0,.58]];const P=half.concat(half.slice(1,-1).map(([x,y])=>[-x,y]).reverse());
 h+='<path d="'+catmull(P)+'" fill="'+g(.62)+'"/>';
 let s='<path d="M-.07 -.44 L.07 -.44 L.1 .02 L-.1 .02Z" fill="'+g(1)+'"/>';
 for(const m of [1,-1]){s+='<path d="M'+m*.05+' -.2 Q'+m*.2+' -.3 '+m*.36+' -.2 L'+m*.34+' -.14 Q'+m*.2+' -.22 '+m*.07+' -.12Z" fill="'+g(1)+'"/>';s+='<ellipse cx="'+m*.18+'" cy="-.1" rx=".1" ry=".05" fill="'+g(.25)+'"/>';s+='<ellipse cx="'+m*.2+'" cy=".12" rx=".15" ry=".12" fill="'+g(1)+'"/>';
  for(let i=0;i<3;i++)s+='<path d="M'+m*.04+' '+n(-.05+i*.04)+' Q'+m*.08+' '+n(-.07+i*.04)+' '+m*.12+' '+n(-.04+i*.04)+'" stroke="'+g(.3)+'" stroke-width=".02" fill="none"/>';}
 h+='<g filter="url(#'+id+'hb)">'+s+'</g>';
 for(const m of [1,-1]){h+='<path d="M'+m*.09+' -.08 Q'+m*.18+' -.15 '+m*.28+' -.13 Q'+m*.2+' -.06 '+m*.09+' -.08Z" fill="'+g(.5)+'" stroke="'+g(.08)+'" stroke-width=".016"/><circle cx="'+m*.18+'" cy="-.1" r=".016" fill="'+g(.1)+'"/>';
  h+='<path d="M'+m*.08+' -.12 Q'+m*.19+' -.2 '+m*.32+' -.16" stroke="'+g(.1)+'" stroke-width=".016" fill="none"/>';}
 h+='<path d="M-.13 .02 Q0 0 .13 .02 Q.12 .08 .03 .11 L0 .13 L-.03 .11 Q-.12 .08 -.13 .02Z" fill="'+g(.85)+'" stroke="'+g(.12)+'" stroke-width=".012"/>';
 // open mouth
 h+='<path d="M-.24 .2 Q-.12 .15 0 .18 Q.12 .15 .24 .2 Q.22 .4 .12 .5 Q0 .55 -.12 .5 Q-.22 .4 -.24 .2Z" fill="'+g(.08)+'"/>';
 h+='<path d="M-.12 .44 Q0 .38 .12 .44 Q0 .52 -.12 .44Z" fill="'+g(.4)+'"/>';
 for(const m of [1,-1]){h+='<path d="M'+m*.16+' .2 L'+m*.12+' .34 L'+m*.09+' .19Z" fill="'+g(1)+'"/><path d="M'+m*.13+' .5 L'+m*.11+' .4 L'+m*.07+' .51Z" fill="'+g(.95)+'"/>';}
 for(let i=-3;i<=3;i++)h+='<path d="M'+n(i*.025)+' .185 l0 .03" stroke="'+g(.95)+'" stroke-width=".018"/>';
 return h;}

// 3 RAMPANT: full-body heraldic lion standing on hind legs, facing left
function rampant(id){let h='';
 const body=[[-.18,-.62],[-.32,-.66],[-.44,-.6],[-.52,-.5],[-.5,-.42],[-.42,-.4],[-.38,-.34],[-.56,-.3],[-.72,-.36],[-.8,-.28],[-.7,-.2],[-.5,-.18],[-.36,-.12],[-.5,-.02],[-.66,.02],[-.7,.12],[-.58,.1],[-.36,.02],[-.2,.08],[-.1,.25],[-.18,.42],[-.34,.56],[-.44,.66],[-.38,.74],[-.18,.68],[.02,.48],[.06,.32],[.14,.42],[.2,.62],[.14,.76],[.3,.8],[.38,.66],[.32,.4],[.22,.12],[.14,-.12],[.04,-.36],[-.02,-.5]];
 h+='<path d="'+catmull(body)+'" fill="'+g(.7)+'"/>';
 // tail curling up with tuft
 h+='<path d="M.24 .3 C.5 .3 .62 .05 .5 -.15 C.42 -.3 .55 -.45 .66 -.4" stroke="'+g(.7)+'" stroke-width=".05" fill="none" stroke-linecap="round"/>';
 h+='<path d="'+catmull([[.62,-.42],[.7,-.56],[.82,-.5],[.78,-.38],[.86,-.3],[.72,-.3]])+'" fill="'+g(.85)+'"/>';
 // mane around head + neck
 const R=rnd(5);for(let i=0;i<30;i++){const a=-2.6+i/29*3.0;const x=-.24+Math.cos(a)*.16,y=-.48+Math.sin(a)*.14;h+=lock(x,y,a,.18+.06*R(),.05,.5,.82,R);}
 for(let i=0;i<10;i++)h+=lock(-.14+i*.01,-.36+i*.04,-0.2+i*.12,.16,.04,.4,.78,R);
 let s='<ellipse cx="-.1" cy=".05" rx=".18" ry=".26" fill="'+g(.95)+'"/><ellipse cx=".18" cy=".4" rx=".1" ry=".18" fill="'+g(.95)+'"/><ellipse cx="-.36" cy="-.54" rx=".12" ry=".08" fill="'+g(1)+'"/>';
 h+='<g filter="url(#'+id+'hb)">'+s+'</g>';
 // face details: eye, mouth, claws
 h+='<path d="M-.42 -.56 Q-.38 -.59 -.33 -.56" stroke="'+g(.08)+'" stroke-width=".016" fill="none"/><circle cx="-.38" cy="-.555" r=".012" fill="'+g(.1)+'"/>';
 h+='<path d="M-.52 -.47 Q-.46 -.44 -.4 -.44" stroke="'+g(.1)+'" stroke-width=".014" fill="none"/><path d="M-.5 -.44 L-.47 -.41" stroke="'+g(.95)+'" stroke-width=".012"/>';
 for(const [x,y,a] of [[-.8,-.28,180],[-.7,.12,170],[-.4,.72,120],[.15,.78,100]])for(let i=-1;i<=1;i++)h+='<path d="M'+n(x)+' '+n(y+i*.02)+' l'+n(Math.cos(a*Math.PI/180)*.05)+' '+n(.012*i)+'" stroke="'+g(.95)+'" stroke-width=".012" stroke-linecap="round"/>';
 h+='<path d="M-.22 -.1 Q-.12 .05 -.18 .25" stroke="'+g(.45)+'" stroke-width=".01" fill="none"/><path d="M.08 .3 Q.18 .35 .22 .55" stroke="'+g(.45)+'" stroke-width=".01" fill="none"/>';
 return h;}

// 4 GEOMETRIC: faceted low-poly front head
function geo(id){let h='';const tri=(a,b,c,v)=>h+='<path d="M'+[a,b,c].map(p=>n(p[0])+' '+n(p[1])).join(' L')+'Z" fill="'+g(v)+'" stroke="'+g(v*.5)+'" stroke-width=".008"/>';
 // mane: two rings of facets
 const ring=(r0,r1,N,off,vs)=>{for(let i=0;i<N;i++){const a0=(i+off)/N*Math.PI*2,a1=(i+1+off)/N*Math.PI*2,am=(a0+a1)/2;const p=(a,r)=>[Math.cos(a)*r*.95,Math.sin(a)*r+.03];tri(p(a0,r0),p(a1,r0),p(am,r1),vs[i%vs.length]);tri(p(a1,r0),p(am,r1),p(a1+(a1-a0)*.5,r1*.92),vs[(i+1)%vs.length]*.85);}};
 ring(.62,.94,18,0,[.32,.44,.28,.4]);ring(.5,.76,18,.5,[.46,.56,.4,.52]);
 // face mesh (half, mirrored)
 const F=(a,b,c,v)=>{tri(a,b,c,v);tri([-a[0],a[1]],[-b[0],b[1]],[-c[0],c[1]],v*0.86);};
 const p={top:[0,-.5],t1:[.2,-.46],t2:[.38,-.3],br:[.15,-.2],brc:[0,-.24],eo:[.3,-.1],ei:[.08,-.08],ch:[.44,.05],cb:[.36,.28],mz:[.2,.24],ns:[0,.12],nl:[.12,.1],mb:[0,.34],ml:[.18,.4],chn:[0,.55],jl:[.25,.48]};
 F(p.top,p.t1,p.brc,.86);F(p.t1,p.br,p.brc,.78);F(p.t1,p.t2,p.br,.7);F(p.t2,p.eo,p.br,.62);F(p.br,p.eo,p.ei,.4);F(p.br,p.ei,p.brc,.9);F(p.brc,p.ei,[0,.0],.96);F(p.ei,p.nl,[0,0],.92);
 F(p.t2,p.ch,p.eo,.6);F(p.eo,p.ch,p.nl,.74);F(p.ei,p.eo,p.nl,.68);F(p.ch,p.cb,p.mz,.66);F(p.ch,p.mz,p.nl,.8);F(p.nl,p.mz,p.ns,.88);F(p.ns,p.mz,p.mb,.94);F(p.mz,p.ml,p.mb,.78);F(p.mz,p.cb,p.ml,.6);F(p.cb,p.jl,p.ml,.5);F(p.ml,p.jl,p.chn,.62);F(p.ml,p.chn,p.mb,.7);
 h+='<path d="M0 -.5 L.2 -.46 L.38 -.3 L.44 .05 L.36 .28 L.25 .48 L0 .55 L-.25 .48 L-.36 .28 L-.44 .05 L-.38 -.3 L-.2 -.46Z" fill="none" stroke="'+g(.15)+'" stroke-width=".02"/>';
 // eyes + nose
 for(const m of [1,-1])h+='<path d="M'+m*.1+' -.1 L'+m*.2+' -.15 L'+m*.28+' -.12 L'+m*.19+' -.07Z" fill="'+g(.1)+'"/><circle cx="'+m*.19+'" cy="-.11" r=".012" fill="'+g(.9)+'"/>';
 h+='<path d="M-.12 .08 L.12 .08 L.03 .18 L0 .2 L-.03 .18Z" fill="'+g(.2)+'"/><path d="M0 .2 V.3 M-.16 .36 L0 .3 L.16 .36" stroke="'+g(.15)+'" stroke-width=".016" fill="none"/>';
 return h;}

// 5 LINE ART: engraved luxury lion head, flowing mane lines
function line(id){let h='';const st=(d,w,v)=>h+='<path d="'+d+'" stroke="'+g(v)+'" stroke-width="'+w+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
 h+='<circle r=".92" fill="'+g(.5)+'"/>'; // flat field; lines raised
 const R=rnd(11);
 for(let L=0;L<5;L++){const N=22+L*2;for(let i=0;i<N;i++){const a=(i+L*.5)/N*Math.PI*2;const r0=.44+L*.085,r1=r0+.13;const sw=(Math.cos(a)>0?1:-1)*.35;
   const x0=Math.cos(a)*r0*.92,y0=Math.sin(a)*r0,xm=Math.cos(a+sw*.3)*(r0+.08)*.92,ym=Math.sin(a+sw*.3)*(r0+.08),x1=Math.cos(a+sw*.55)*r1*.92,y1=Math.sin(a+sw*.55)*r1;
   st('M'+n(x0)+' '+n(y0)+' Q'+n(xm)+' '+n(ym)+' '+n(x1)+' '+n(y1),'.022',1);}}
 const half=[[0,-.48],[.22,-.46],[.38,-.34],[.42,-.12],[.46,.08],[.4,.28],[.3,.44],[.15,.54],[0,.56]];const P=half.concat(half.slice(1,-1).map(([x,y])=>[-x,y]).reverse());
 st(catmull(P),'.03',1);
 for(const m of [1,-1]){st('M'+m*.06+' -.2 Q'+m*.2+' -.3 '+m*.36+' -.2','.03',1);st('M'+m*.09+' -.08 Q'+m*.18+' -.15 '+m*.28+' -.12 Q'+m*.19+' -.05 '+m*.09+' -.08Z','.022',1);h+='<circle cx="'+m*.18+'" cy="-.1" r=".018" fill="'+g(1)+'"/>';
  st('M'+m*.07+' -.06 Q'+m*.1+' .04 '+m*.12+' .1','.02',1);st('M'+m*.02+' .28 Q'+m*.12+' .22 '+m*.26+' .3','.022',1);st('M'+m*.2+' .14 Q'+m*.34+' .12 '+m*.42+' .02','.018',1);}
 st('M-.07 -.4 L-.09 .02 M.07 -.4 L.09 .02','.022',1);
 st('M-.14 .06 Q0 .02 .14 .06 Q.12 .14 0 .19 Q-.12 .14 -.14 .06Z','.026',1);
 st('M0 .19 V.27 M-.1 .42 Q0 .47 .1 .42','.022',1);
 return h;}
module.exports={relief,profile,roar,rampant,geo,line};
