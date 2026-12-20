// Better roses. Unit = R (head radius). Every gradient is in user space so shading follows the real petal shape.
let G=0;
const f2=v=>(+v).toFixed(2);
const PAL={
 dark:['#140103','#4a0610','#7d0c1c','#b52438','#e86478'],
 velvet:['#1e0207','#650a1a','#9e1328','#d22a44','#ff8a9a'],
 black:['#020001','#120205','#300610','#5e0c1c','#b02a40'],
 wine:['#120108','#3e051c','#6a0d30','#9c2752','#d6648a'],
 ruby:['#260006','#7a0012','#c00a22','#f0304a','#ffb0bb'],
 garnet:['#160003','#520008','#88101c','#bd2a36','#f08a90'],
};
function rgrad(id,R,c,stops){return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${f2(R)}">${stops.map(([o,k])=>`<stop offset="${o}" stop-color="${c[k]}"/>`).join('')}</radialGradient>`;}
function lgrad(id,x1,y1,x2,y2,c,stops){return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}">${stops.map(([o,k])=>`<stop offset="${o}" stop-color="${c[k]}"/>`).join('')}</linearGradient>`;}

// ---------- TOP VIEW layered rose ----------
// o: {rings:[[n,rIn,rOut,w,rot],...], core, lip (colour), lipW, gold (edge in gold)}
function topRose(R,col,o={}){const c=PAL[col]||col,id='t'+(G++);let d='',s='';
 const rings=o.rings||[[5,.22,1,.5,0],[5,.16,.8,.42,36],[5,.1,.6,.34,10],[4,.06,.42,.27,50]];
 const lip=o.lip||c[4],lw=(o.lipW||.035)*R;
 rings.forEach(([n,ri,ro,w],k)=>{d+=rgrad(id+'r'+k,ro*R,c,[[0,0],[Math.min(.9,ri/ro+.08),1],[.78,2],[.94,3],[1,3]]);});
 rings.forEach(([n,ri,ro,w,rot],k)=>{const rIn=ri*R,rOut=ro*R,W=w*R,L=rOut-rIn;
  for(let i=0;i<n;i++){const a=rot+i*360/n;
   const p=`M${f2(-.3*W)},${f2(-rIn)} C${f2(-1.05*W)},${f2(-(rIn+.3*L))} ${f2(-1.02*W)},${f2(-(rIn+.95*L))} ${f2(-.42*W)},${f2(-rOut)} C${f2(-.16*W)},${f2(-(rOut+.05*L))} ${f2(.16*W)},${f2(-(rOut+.05*L))} ${f2(.42*W)},${f2(-rOut)} C${f2(1.02*W)},${f2(-(rIn+.95*L))} ${f2(1.05*W)},${f2(-(rIn+.3*L))} ${f2(.3*W)},${f2(-rIn)} Z`;
   s+=`<g transform="rotate(${f2(a)})"><path d="${p}" fill="url(#${id}r${k})" stroke="${c[0]}" stroke-width="${f2(R*.012)}"/>`+
    `<path d="M${f2(-.62*W)},${f2(-(rOut-.06*L))} C${f2(-.3*W)},${f2(-(rOut+.02*L))} ${f2(.3*W)},${f2(-(rOut+.02*L))} ${f2(.62*W)},${f2(-(rOut-.06*L))}" fill="none" stroke="${o.gold?'url(#'+id+'gd)':lip}" stroke-width="${f2(lw)}" stroke-linecap="round" opacity=".95"/>`+
    `<path d="M0,${f2(-(rIn+.15*L))} L0,${f2(-(rIn+.6*L))}" stroke="${c[0]}" stroke-width="${f2(R*.012)}" opacity=".35"/></g>`;}
  // shadow cast by the next ring onto this one
  if(k<rings.length-1){const nr=rings[k+1][2]*R;s+=`<circle r="${f2(nr*1.04)}" fill="${c[0]}" opacity=".45" filter="url(#${id}bl)"/>`;}});
 // spiral core
 const cr=(o.core||.3)*R;d+=rgrad(id+'c',cr,c,[[0,0],[.5,1],[1,3]]);
 s+=`<circle r="${f2(cr)}" fill="url(#${id}c)"/>`;
 for(let k=0;k<3;k++){const r=cr*(1-k*.27),a0=k*115*Math.PI/180,a1=a0+4.3,ri=r*.3;
  const p1=[Math.cos(a0)*r,Math.sin(a0)*r],p2=[Math.cos(a1)*r,Math.sin(a1)*r],q=[Math.cos((a0+a1)/2)*ri,Math.sin((a0+a1)/2)*ri];
  s+=`<path d="M${f2(p1[0])},${f2(p1[1])} A${f2(r)} ${f2(r)} 0 1 1 ${f2(p2[0])},${f2(p2[1])} Q${f2(q[0])},${f2(q[1])} ${f2(p1[0])},${f2(p1[1])}Z" fill="${c[2]}" stroke="${c[0]}" stroke-width="${f2(R*.01)}"/>`;
  s+=`<path d="M${f2(p1[0]*.97)},${f2(p1[1]*.97)} A${f2(r*.97)} ${f2(r*.97)} 0 1 1 ${f2(p2[0]*.97)},${f2(p2[1]*.97)}" fill="none" stroke="${o.gold?'url(#'+id+'gd)':lip}" stroke-width="${f2(lw*.85)}" stroke-linecap="round"/>`;}
 s+=`<circle r="${f2(cr*.12)}" fill="${c[0]}"/>`;
 d+=`<filter id="${id}bl" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${f2(R*.03)}"/></filter>`+
   `<linearGradient id="${id}gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF3B8"/><stop offset=".35" stop-color="#F2C553"/><stop offset=".6" stop-color="#B07C1E"/><stop offset="1" stop-color="#F6D77B"/></linearGradient>`;
 // soft top-left sheen
 s+=`<ellipse cx="${f2(-.3*R)}" cy="${f2(-.35*R)}" rx="${f2(.45*R)}" ry="${f2(.3*R)}" fill="#fff" opacity=".06" transform="rotate(-30 ${f2(-.3*R)} ${f2(-.35*R)})"/>`;
 return {defs:d,g:s};}

// ---------- 3/4 VIEW cupped rose ----------
// head ~ 2R wide, opening at top. o:{open:0..1, gold, lip}
function cupRose(R,col,o={}){const c=PAL[col]||col,id='c'+(G++),op=o.open||0;let d='',s='';const P=(x,y)=>`${f2(x*R)},${f2(y*R)}`;
 const lip=o.gold?`url(#${id}gd)`:(o.lip||c[4]),lw=f2((o.lipW||.04)*R);
 d+=`<linearGradient id="${id}gd" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF3B8"/><stop offset=".35" stop-color="#F2C553"/><stop offset=".6" stop-color="#B07C1E"/><stop offset="1" stop-color="#F6D77B"/></linearGradient>`;
 d+=lgrad(id+'v',0,-.9*R,0,.7*R,c,[[0,3],[.45,2],[.8,1],[1,0]]);
 d+=lgrad(id+'l',-1*R,-.6*R,.2*R,.7*R,c,[[0,3],[.4,2],[.85,1],[1,0]]);
 d+=lgrad(id+'r',1*R,-.6*R,-.2*R,.7*R,c,[[0,2],[.45,1],[1,0]]);
 d+=lgrad(id+'b',0,-1*R,0,-.2*R,c,[[0,2],[1,0]]);
 d+=`<radialGradient id="${id}in" gradientUnits="userSpaceOnUse" cx="0" cy="${f2(-.52*R)}" r="${f2(.5*R)}"><stop offset="0" stop-color="${c[0]}"/><stop offset=".7" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`;
 d+=`<filter id="${id}bl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${f2(R*.035)}"/></filter>`;
 const L=(p,w=lw,a=.95)=>`<path d="${p}" fill="none" stroke="${lip}" stroke-width="${w}" stroke-linecap="round" opacity="${a}"/>`;
 const S=(p,w=.07,a=.5)=>`<path d="${p}" fill="none" stroke="#000" stroke-width="${f2(w*R)}" stroke-linecap="round" opacity="${a}" filter="url(#${id}bl)"/>`;
 const fx=.08*op; // flare
 // back petals peeking over the top (3 scallops)
 s+=`<path d="M${P(-.78,-.42)} C${P(-.86,-.8)} ${P(-.5,-.98)} ${P(-.28,-.86)} C${P(-.16,-1.02)} ${P(.16,-1.02)} ${P(.28,-.86)} C${P(.5,-.98)} ${P(.86,-.8)} ${P(.78,-.42)} Z" fill="url(#${id}b)"/>`;
 s+=L(`M${P(-.78,-.46)} C${P(-.86,-.8)} ${P(-.5,-.98)} ${P(-.28,-.86)} C${P(-.16,-1.02)} ${P(.16,-1.02)} ${P(.28,-.86)} C${P(.5,-.98)} ${P(.86,-.8)} ${P(.78,-.46)}`,lw,.7);
 // the opening: dark cup with a spiral (seen from a little above)
 s+=`<ellipse cx="0" cy="${f2(-.56*R)}" rx="${f2(.56*R)}" ry="${f2(.24*R)}" fill="url(#${id}in)"/>`;
 const sp=(rx,ry,a0,sw)=>{const pts=[];for(let k=0;k<=20;k++){const a=a0+k/20*sw;pts.push(P(Math.cos(a)*rx,-.56+Math.sin(a)*ry));}return 'M'+pts.join(' L');};
 s+=`<path d="${sp(.5,.2,-2.6,4.2)}" fill="none" stroke="${c[2]}" stroke-width="${f2(.1*R)}" stroke-linecap="round"/>`+L(sp(.5,.2,-2.6,4.2).replace(/(-?[\d.]+),(-?[\d.]+)/g,(m,x,y)=>`${x},${f2(+y-.035*R)}`),lw);
 s+=`<path d="${sp(.32,.13,-1.2,4.4)}" fill="none" stroke="${c[3]}" stroke-width="${f2(.08*R)}" stroke-linecap="round"/>`+L(sp(.32,.13,-1.2,4.4).replace(/(-?[\d.]+),(-?[\d.]+)/g,(m,x,y)=>`${x},${f2(+y-.03*R)}`),lw);
 s+=`<path d="${sp(.15,.06,.4,4.6)}" fill="none" stroke="${c[3]}" stroke-width="${f2(.06*R)}" stroke-linecap="round"/>`;
 // outer side petals with tips curling outward
 s+=`<path d="M${P(-.06,.62)} C${P(-.7,.6)} ${P(-1.02,.1)} ${P(-.96-fx,-.46-fx)} C${P(-1.02-fx,-.58-fx)} ${P(-.86,-.66)} ${P(-.74,-.56)} C${P(-.6,-.2)} ${P(-.3,.1)} ${P(-.06,.62)} Z" fill="url(#${id}l)"/>`;
 s+=`<path d="M${P(.06,.62)} C${P(.7,.6)} ${P(1.02,.1)} ${P(.96+fx,-.46-fx)} C${P(1.02+fx,-.58-fx)} ${P(.86,-.66)} ${P(.74,-.56)} C${P(.6,-.2)} ${P(.3,.1)} ${P(.06,.62)} Z" fill="url(#${id}r)"/>`;
 s+=L(`M${P(-.96-fx,-.46-fx)} C${P(-1.02-fx,-.58-fx)} ${P(-.86,-.66)} ${P(-.74,-.56)}`,f2(.05*R));
 s+=L(`M${P(.96+fx,-.46-fx)} C${P(1.02+fx,-.58-fx)} ${P(.86,-.66)} ${P(.74,-.56)}`,f2(.05*R));
 // left wrap petal (rises to the opening rim, front-left)
 s+=S(`M${P(-.62,-.5)} C${P(-.5,-.1)} ${P(-.2,.3)} ${P(.04,.5)}`,.09,.55);
 s+=`<path d="M${P(-.74,-.52)} C${P(-.86,.06)} ${P(-.46,.54)} ${P(.04,.58)} C${P(.08,.2)} ${P(.06,-.2)} ${P(-.08,-.36)} C${P(-.3,-.44)} ${P(-.56,-.5)} ${P(-.74,-.52)} Z" fill="url(#${id}l)"/>`;
 s+=L(`M${P(-.74,-.52)} C${P(-.56,-.5)} ${P(-.3,-.44)} ${P(-.08,-.36)}`);
 // right wrap petal overlapping it
 s+=S(`M${P(.08,-.34)} C${P(.2,0)} ${P(.18,.3)} ${P(.02,.56)}`,.1,.6);
 s+=`<path d="M${P(.76,-.5)} C${P(.88,.08)} ${P(.48,.56)} ${P(.0,.6)} C${P(-.1,.42)} ${P(-.14,.2)} ${P(-.1,.02)} C${P(.06,.0)} ${P(.18,-.2)} ${P(.12,-.36)} C${P(.34,-.42)} ${P(.58,-.48)} ${P(.76,-.5)} Z" fill="url(#${id}r)"/>`;
 s+=L(`M${P(.12,-.36)} C${P(.34,-.42)} ${P(.58,-.48)} ${P(.76,-.5)}`);
 s+=L(`M${P(-.1,.02)} C${P(.06,0)} ${P(.18,-.2)} ${P(.12,-.36)}`,f2(.03*R),.55);
 // front bowl petal with rolled lip
 s+=S(`M${P(-.62,.02)} C${P(-.3,.2)} ${P(.3,.2)} ${P(.62,.02)}`,.1,.55);
 s+=`<path d="M${P(-.68,-.02)} C${P(-.62,.66)} ${P(.62,.66)} ${P(.68,-.02)} C${P(.42,.16)} ${P(-.42,.16)} ${P(-.68,-.02)} Z" fill="url(#${id}v)"/>`;
 s+=L(`M${P(-.68,-.02)} C${P(-.42,.16)} ${P(.42,.16)} ${P(.68,-.02)}`,f2(.055*R));
 // sheen
 s+=`<path d="M${P(-.56,.14)} C${P(-.48,.36)} ${P(-.26,.46)} ${P(-.04,.48)}" fill="none" stroke="#fff" stroke-width="${f2(.035*R)}" opacity=".18" stroke-linecap="round"/>`;
 s+=`<ellipse cx="${f2(-.5*R)}" cy="${f2(-.1*R)}" rx="${f2(.12*R)}" ry="${f2(.26*R)}" fill="#fff" opacity=".07"/>`;
 return {defs:d,g:s};}

// ---------- gold sepals + stem + leaves (no green)
function stem(R,id,o={}){const P=(x,y)=>`${f2(x*R)},${f2(y*R)}`;const g=`url(#${id})`;let s='';
 s+=`<path d="M${P(0,.5)} C${P(.06,1.0)} ${P(-.08,1.5)} ${P(.02,2.0)}" fill="none" stroke="${g}" stroke-width="${f2(.07*R)}" stroke-linecap="round"/>`;
 const leaf=(x,y,a,sc)=>`<g transform="translate(${f2(x*R)},${f2(y*R)}) rotate(${a}) scale(${sc})"><path d="M0,0 C${P(.14,-.2)} ${P(.46,-.22)} ${P(.62,0)} C${P(.46,.2)} ${P(.14,.2)} 0,0Z" fill="${g}" stroke="#5a3a08" stroke-width="${f2(.012*R)}"/><path d="M${P(.03,0)} L${P(.56,0)}" stroke="#7A5210" stroke-width="${f2(.015*R)}"/></g>`;
 if(o.leaves!==0){s+=leaf(.02,1.15,-30,1);s+=leaf(-.02,1.5,210,.9);}
 if(o.thorn)s+=`<path d="M${P(.03,1.75)} l${f2(.1*R)},${f2(-.03*R)} l${f2(-.09*R)},${f2(-.05*R)}Z" fill="${g}"/>`;
 return s;}
function sepals(R,id){const P=(x,y)=>`${f2(x*R)},${f2(y*R)}`;return `<path d="M${P(-.5,.42)} C${P(-.3,.56)} ${P(-.12,.52)} ${P(0,.66)} C${P(.12,.52)} ${P(.3,.56)} ${P(.5,.42)} C${P(.26,.5)} ${P(.12,.48)} ${P(0,.56)} C${P(-.12,.48)} ${P(-.26,.5)} ${P(-.5,.42)}Z" fill="url(#${id})" stroke="#5a3a08" stroke-width="${f2(.01*R)}"/>`;}

module.exports={topRose,cupRose,stem,sepals,PAL};
