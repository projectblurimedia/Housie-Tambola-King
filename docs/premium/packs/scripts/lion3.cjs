// Realistic gold relief lion: a grey height map (white = raised) lit by SVG lighting filters.
// lionHead(k, id) → <g> centred at 0,0, k = radius of the face area (mane reaches ~1.0 k).
function rnd(s){return ()=>{s=(s*16807)%2147483647;return (s-1)/2147483646}}
function lionHead(k,id,opt){opt=opt||{};id=id||'L'+Math.round(k*10);const R=rnd(7);const f=v=>(v*k).toFixed(2);
 const g=v=>{const c=Math.max(0,Math.min(255,Math.round(v*255)));return `rgb(${c},${c},${c})`};
 let h='';
 // ---- mane: tapered strands in 4 layers, outer (low) to inner (high)
 const strand=(a,r0,len,W,sw,val,hair)=>{
   const pts=[];const N=12;let x=Math.cos(a)*r0*0.86,y=Math.sin(a)*r0;let dir=a;
   for(let i=0;i<=N;i++){const t=i/N;pts.push([x,y,dir]);const turn=sw*(Math.sin(t*Math.PI*1.3)-0.3);let dd=a+turn;const down=Math.PI/2;let diff=down-dd;while(diff>Math.PI)diff-=2*Math.PI;while(diff<-Math.PI)diff+=2*Math.PI;dir=dd+diff*0.45*t*Math.abs(Math.cos(a));const st=len/N;x+=Math.cos(dir)*st;y+=Math.sin(dir)*st;}
   const L=[],Rr=[];pts.forEach(([x,y,d],i)=>{const t=i/N;const w=W*(t<0.3?0.55+1.5*t:1-0.72*Math.pow((t-0.3)/0.7,1.6));const nx=-Math.sin(d),ny=Math.cos(d);L.push([x+nx*w,y+ny*w]);Rr.push([x-nx*w,y-ny*w]);});
   const P=L.concat(Rr.reverse());let d='M'+f(P[0][0])+' '+f(P[0][1]);for(let i=1;i<P.length;i++)d+=' L'+f(P[i][0])+' '+f(P[i][1]);
   h+=`<path d="${d}Z" fill="${g(val)}" stroke="${g(val*0.45)}" stroke-width="${f(.006)}"/>`;
   // ridge + fine hairs
   let c='M'+f(pts[1][0])+' '+f(pts[1][1]);for(let i=2;i<N;i++)c+=' L'+f(pts[i][0])+' '+f(pts[i][1]);
   h+=`<path d="${c}" stroke="${g(Math.min(1,val+0.16))}" stroke-width="${f(W*0.55)}" fill="none" stroke-linecap="round"/>`;
   if(hair)for(const o of [-0.55,0.5]){let q='';pts.slice(2,N).forEach(([x,y,d],i)=>{const nx=-Math.sin(d),ny=Math.cos(d);const w=W*o*(1-i/N);q+=(i?' L':'M')+f(x+nx*w)+' '+f(y+ny*w)});h+=`<path d="${q}" stroke="${g(val*0.7)}" stroke-width="${f(.005)}" fill="none"/>`;}
 };
 // mane reach: longer at cheeks + chin (beard), crest on top
 const reach=a=>{const s=Math.sin(a),c=Math.cos(a);return 0.42+0.16*Math.abs(c)+(s>0?0.22*s:0.06*-s)};
 {let bp='';for(let i=0;i<=72;i++){const a=i/72*Math.PI*2-Math.PI/2;const r=0.38+reach(a)*0.62;bp+=(i?' L':'M')+f(Math.cos(a)*r*0.95)+' '+f(Math.sin(a)*r+0.02);}h+=`<path d="${bp}Z" fill="url(#${id}mb)"/>`;}
 const layers=[[40,1.05,.5,.09,.95],[46,.95,.44,.085,.6],[44,.84,.36,.075,.72],[40,.74,.27,.065,.82]];
 layers.forEach(([n,rs,lf,W,val],li)=>{for(let i=0;i<n;i++){const a=(i+R()*0.6+(li%2)*0.5)/n*Math.PI*2-Math.PI/2;const r0=0.40*rs*(0.95+0.1*R());
   const side=Math.cos(a)>0?1:-1;const sw=(0.55+0.3*R())*side*(Math.sin(a)>0?-1:1);
   strand(a,r0,reach(a)*lf*(0.85+0.3*R())*1.55,W*(0.85+0.3*R()),sw*0.7,val*(0.95+0.08*R())*(li?1:0.55),li>0)}});
 // ---- face: sculpted as soft height forms (blurred), then crisp eyes, nose and mouth
 const P=(p)=>{const n=p.length;let d='M'+f(p[0][0])+' '+f(p[0][1]);for(let i=0;i<n;i++){const p0=p[(i-1+n)%n],p1=p[i],p2=p[(i+1)%n],p3=p[(i+2)%n];d+=' C'+f(p1[0]+(p2[0]-p0[0])/6)+' '+f(p1[1]+(p2[1]-p0[1])/6)+' '+f(p2[0]-(p3[0]-p1[0])/6)+' '+f(p2[1]-(p3[1]-p1[1])/6)+' '+f(p2[0])+' '+f(p2[1]);}return d+'Z'};
 // outline: broad brow, slight pinch at the eyes, wide cheek ruff, broad muzzle, short chin
 const half=[[0,-.5],[.2,-.5],[.36,-.42],[.4,-.28],[.43,-.15],[.4,-.05],[.44,.08],[.48,.2],[.4,.3],[.34,.42],[.25,.5],[.13,.57],[0,.58]];
 const mir=half.slice(0,-1).map(([x,y])=>[-x,y]).reverse();
 h+='<path d="'+P(half.concat(mir).slice(0,-1))+'" fill="'+g(.55)+'"/>';
 let s='';
 s+='<ellipse cx="0" cy="'+f(-.36)+'" rx="'+f(.3)+'" ry="'+f(.13)+'" fill="'+g(.85)+'"/>'; // forehead
 s+='<path d="M'+f(-.08)+' '+f(-.46)+' L'+f(.08)+' '+f(-.46)+' L'+f(.11)+' '+f(.1)+' L'+f(-.11)+' '+f(.1)+'Z" fill="'+g(.97)+'"/>'; // broad flat bridge
 for(const m of [1,-1]){
  s+='<ellipse cx="'+f(m*.18)+'" cy="'+f(-.11)+'" rx="'+f(.1)+'" ry="'+f(.055)+'" transform="rotate('+(m*-14)+' '+f(m*.18)+' '+f(-.11)+')" fill="'+g(.28)+'"/>'; // eye socket
  s+='<path d="M'+f(m*.06)+' '+f(-.2)+' Q'+f(m*.2)+' '+f(-.27)+' '+f(m*.36)+' '+f(-.22)+' L'+f(m*.34)+' '+f(-.17)+' Q'+f(m*.2)+' '+f(-.21)+' '+f(m*.08)+' '+f(-.14)+'Z" fill="'+g(.95)+'"/>'; // brow ridge
  s+='<ellipse cx="'+f(m*.32)+'" cy="'+f(.12)+'" rx="'+f(.12)+'" ry="'+f(.15)+'" fill="'+g(.78)+'"/>'; // cheek
  s+='<ellipse cx="'+f(m*.135)+'" cy="'+f(.3)+'" rx="'+f(.16)+'" ry="'+f(.13)+'" fill="'+g(1)+'"/>'; // muzzle pad
  s+='<path d="M'+f(m*.09)+' '+f(-.06)+' Q'+f(m*.15)+' '+f(.08)+' '+f(m*.2)+' '+f(.17)+'" stroke="'+g(.35)+'" stroke-width="'+f(.05)+'" fill="none"/>'; // groove beside the bridge
 }
 s+='<ellipse cx="0" cy="'+f(.47)+'" rx="'+f(.12)+'" ry="'+f(.08)+'" fill="'+g(.82)+'"/>'; // chin
 h+='<g filter="url(#'+id+'hb)">'+s+'</g>';
 // fur texture on brow, bridge sides and cheeks
 for(let i=0;i<26;i++){const t=i/25;const x=(t-.5)*.6,y=-.44+Math.abs(t-.5)*.18;h+='<path d="M'+f(x)+' '+f(y)+' q'+f((t-.5)*.06)+' '+f(-.04)+' '+f((t-.5)*.1)+' '+f(-.08)+'" stroke="'+g(.62)+'" stroke-width="'+f(.006)+'" fill="none"/>';}
 for(const m of [1,-1])for(let i=0;i<14;i++){const y=-.02+i*.035;const x=.3+(i%3)*.03+Math.sin(i)*.01;h+='<path d="M'+f(m*x)+' '+f(y)+' q'+f(m*.05)+' '+f(.01)+' '+f(m*.1)+' '+f(.04)+'" stroke="'+g(.6)+'" stroke-width="'+f(.006)+'" fill="none"/>';}
 for(const m of [1,-1]){
  // eye: almond, tilted up and out, dark rim, amber iris, round pupil, catch-light
  const ex=m*.18,ey=-.11,rot=m*-14;
  h+='<g transform="rotate('+rot+' '+f(ex)+' '+f(ey)+')">';
  h+='<path d="M'+f(ex-m*.085)+' '+f(ey+.005)+' Q'+f(ex)+' '+f(ey-.05)+' '+f(ex+m*.085)+' '+f(ey-.005)+' Q'+f(ex)+' '+f(ey+.04)+' '+f(ex-m*.085)+' '+f(ey+.005)+'Z" fill="'+g(.6)+'" stroke="'+g(.08)+'" stroke-width="'+f(.016)+'"/>';
  h+='<circle cx="'+f(ex)+'" cy="'+f(ey-.003)+'" r="'+f(.032)+'" fill="'+g(.72)+'" stroke="'+g(.3)+'" stroke-width="'+f(.006)+'"/><circle cx="'+f(ex)+'" cy="'+f(ey-.003)+'" r="'+f(.017)+'" fill="'+g(.1)+'"/><circle cx="'+f(ex-.009)+'" cy="'+f(ey-.014)+'" r="'+f(.007)+'" fill="'+g(1)+'"/>';
  h+='<path d="M'+f(ex-m*.09)+' '+f(ey-.012)+' Q'+f(ex)+' '+f(ey-.065)+' '+f(ex+m*.1)+' '+f(ey-.02)+'" stroke="'+g(.12)+'" stroke-width="'+f(.012)+'" fill="none"/>';
  h+='</g>';
  // dark tear line from the inner corner down the side of the bridge
  h+='<path d="M'+f(m*.1)+' '+f(-.09)+' Q'+f(m*.13)+' '+f(.02)+' '+f(m*.16)+' '+f(.15)+'" stroke="'+g(.2)+'" stroke-width="'+f(.014)+'" fill="none" stroke-linecap="round"/>';
  // whisker spots in rows + whiskers
  for(let r=0;r<3;r++)for(let c=0;c<3;c++)h+='<circle cx="'+f(m*(.08+c*.05+r*.015+(R()-.5)*.012))+'" cy="'+f(.255+r*.042+c*.01+(R()-.5)*.01)+'" r="'+f(.0055)+'" fill="'+g(.42)+'"/>';
  for(let i=0;i<4;i++)h+='<path d="M'+f(m*.24)+' '+f(.27+i*.03)+' Q'+f(m*.42)+' '+f(.25+i*.05)+' '+f(m*.58)+' '+f(.22+i*.08)+'" stroke="'+g(.7)+'" stroke-width="'+f(.005)+'" fill="none"/>';
 }
 // broad nose leather: wide flat top, T groove, nostrils curving round
 h+='<path d="M'+f(-.15)+' '+f(.09)+' Q0 '+f(.07)+' '+f(.15)+' '+f(.09)+' Q'+f(.16)+' '+f(.14)+' '+f(.09)+' '+f(.18)+' Q'+f(.04)+' '+f(.2)+' '+f(.025)+' '+f(.235)+' L0 '+f(.25)+' L'+f(-.025)+' '+f(.235)+' Q'+f(-.04)+' '+f(.2)+' '+f(-.09)+' '+f(.18)+' Q'+f(-.16)+' '+f(.14)+' '+f(-.15)+' '+f(.09)+'Z" fill="url(#'+id+'ns)" stroke="'+g(.15)+'" stroke-width="'+f(.012)+'"/>';
 for(const m of [1,-1])h+='<path d="M'+f(m*.02)+' '+f(.19)+' Q'+f(m*.08)+' '+f(.185)+' '+f(m*.11)+' '+f(.14)+'" stroke="'+g(.08)+'" stroke-width="'+f(.024)+'" fill="none" stroke-linecap="round"/>';
 h+='<path d="M0 '+f(.09)+' V'+f(.2)+'" stroke="'+g(.5)+'" stroke-width="'+f(.008)+'"/>';
 // mouth: line down from the nose, lips curving out and down under the pads
 h+='<path d="M0 '+f(.25)+' V'+f(.36)+' M'+f(-.24)+' '+f(.43)+' Q'+f(-.13)+' '+f(.38)+' 0 '+f(.365)+' Q'+f(.13)+' '+f(.38)+' '+f(.24)+' '+f(.43)+'" stroke="'+g(.1)+'" stroke-width="'+f(.017)+'" fill="none" stroke-linecap="round"/>';
 h+='<path d="M'+f(-.07)+' '+f(.5)+' Q0 '+f(.53)+' '+f(.07)+' '+f(.5)+'" stroke="'+g(.35)+'" stroke-width="'+f(.01)+'" fill="none"/>';
 // ---- defs + lighting
 const d=k;
 const defs=`<defs>
 <radialGradient id="${id}mb" cx=".5" cy=".48" r=".5"><stop offset=".5" stop-color="${g(.7)}"/><stop offset="1" stop-color="${g(.12)}"/></radialGradient>
 <radialGradient id="${id}fc" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="${g(.82)}"/><stop offset=".7" stop-color="${g(.7)}"/><stop offset="1" stop-color="${g(.5)}"/></radialGradient>
 <radialGradient id="${id}ns" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="${g(1)}"/><stop offset="1" stop-color="${g(.6)}"/></radialGradient>
 <filter id="${id}hb" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${(d*.045).toFixed(2)}"/></filter>
 <filter id="${id}lt" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
  <feColorMatrix in="SourceGraphic" type="luminanceToAlpha" result="ht"/>
  <feGaussianBlur in="ht" stdDeviation="${(d*.006).toFixed(2)}" result="hs"/>
  <feDiffuseLighting in="hs" surfaceScale="${(d*.09).toFixed(2)}" diffuseConstant="1.15" lighting-color="#F2C55C" result="df"><feDistantLight azimuth="235" elevation="48"/></feDiffuseLighting>
  <feSpecularLighting in="hs" surfaceScale="${(d*.09).toFixed(2)}" specularConstant="1.1" specularExponent="22" lighting-color="#FFF4D2" result="sp"><feDistantLight azimuth="235" elevation="52"/></feSpecularLighting>
  <feComposite in="sp" in2="SourceAlpha" operator="in" result="sp2"/>
  <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 .36  0 0 0 0 .22  0 0 0 0 .04  -.9 0 0 0 .9" result="sh"/>
  <feComposite in="df" in2="SourceAlpha" operator="in" result="df2"/>
  <feComposite in="df2" in2="sp2" operator="arithmetic" k2="1" k3=".9" result="lit"/>
  <feComponentTransfer in="lit" result="lit2"><feFuncR type="gamma" exponent="1.25"/><feFuncG type="gamma" exponent="1.3"/><feFuncB type="gamma" exponent="1.5"/></feComponentTransfer>
  <feComposite in="sh" in2="SourceAlpha" operator="in" result="sh2"/>
  <feComposite in="sh2" in2="lit2" operator="arithmetic" k2=".55" k3="1"/>
 </filter>
 <filter id="${id}tn" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".33 .33 .33 0 0 .33 .33 .33 0 0 .33 .33 .33 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="table" tableValues=".14 .42 .78 .96 1"/><feFuncG type="table" tableValues=".07 .25 .54 .8 .97"/><feFuncB type="table" tableValues=".02 .05 .14 .38 .82"/></feComponentTransfer></filter></defs>`;
 return `<g>${defs}<g filter="url(#${id}${opt.mode==='tone'?'tn':'lt'})">${h}</g></g>`;}
module.exports={lionHead};
