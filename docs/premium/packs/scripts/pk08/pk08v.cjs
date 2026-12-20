// PK08 Brushed Steel — luxury watch look: brushed stainless, carbon fibre, hex bolts, amber lume
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const OUT=path.join(__dirname,'pk08v');fs.mkdirSync(OUT,{recursive:true});
const F='Segoe UI, Arial, sans-serif',FN='Cambria, serif';
const DEFS=`
<filter id="brush" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".002 .9" numOctaves="2" seed="3"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .9 -.25"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="brushR" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .002" numOctaves="2" seed="5"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .9 -.25"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4F5F7"/><stop offset=".25" stop-color="#B8BDC5"/><stop offset=".5" stop-color="#E9EBEE"/><stop offset=".75" stop-color="#8E949D"/><stop offset="1" stop-color="#D7DADF"/></linearGradient>
<linearGradient id="steelV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7F8FA"/><stop offset=".45" stop-color="#C3C7CE"/><stop offset=".55" stop-color="#A9AEB6"/><stop offset="1" stop-color="#7C828B"/></linearGradient>
<linearGradient id="steelD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6B717A"/><stop offset="1" stop-color="#2B2F36"/></linearGradient>
<radialGradient id="cone" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#D9DCE1"/><stop offset=".7" stop-color="#AEB3BB"/><stop offset="1" stop-color="#7C828B"/></radialGradient>
<pattern id="carbon" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#111316"/><rect width="4" height="4" fill="#24272C"/><rect x="4" y="4" width="4" height="4" fill="#24272C"/><rect width="4" height="2" fill="#30343A"/><rect x="4" y="4" width="4" height="2" fill="#30343A"/></pattern>
<linearGradient id="cfShade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
<radialGradient id="amber" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#FDE68A"/><stop offset=".55" stop-color="#F59E0B"/><stop offset="1" stop-color="#B45309"/></radialGradient>
<radialGradient id="amberGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#F59E0B" stop-opacity=".55"/><stop offset="1" stop-color="#F59E0B" stop-opacity="0"/></radialGradient>
<radialGradient id="chrome" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".3" stop-color="#D5D9DF"/><stop offset=".6" stop-color="#6B717A"/><stop offset=".8" stop-color="#C9CDD3"/><stop offset="1" stop-color="#3B4048"/></radialGradient>
<linearGradient id="ringS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".35" stop-color="#C9CDD3"/><stop offset=".5" stop-color="#7C828B"/><stop offset=".65" stop-color="#E5E7EB"/><stop offset="1" stop-color="#6B717A"/></linearGradient>
<radialGradient id="domeSh" cx=".5" cy=".5" r=".5"><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#7C2D12" stop-opacity=".55"/></radialGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="1.8" flood-color="#000" flood-opacity=".5"/></filter>
<filter id="shD" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".6"/></filter>
<filter id="glw" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const svg=(W,H,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${DEFS}</defs>${body}</svg>`;
const f2=v=>(+v).toFixed(1);
// brushed steel plate
const plate=(x,y,w,h,r,grad='url(#steelV)',dir='brush')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${grad}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#fff" filter="url(#${dir})" opacity=".55"/>`;
const carbon=(x,y,w,h,r)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#carbon)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#cfShade)"/>`;
// hex socket bolt
function bolt(x,y,r){const hx=[...Array(6)].map((_,i)=>{const a=Math.PI/6+i*Math.PI/3;return `${f2(x+r*.5*Math.cos(a))} ${f2(y+r*.5*Math.sin(a))}`;}).join('L');return `<circle cx="${x}" cy="${y+.8}" r="${r}" fill="#000" opacity=".35"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#chrome)"/><path d="M${hx}Z" fill="#2B2F36"/><path d="M${hx}Z" fill="none" stroke="#9AA0A8" stroke-width=".5"/>`;}
// steel frame: thick brushed bezel, bevel, bolts in corners
function frame(W,H,r=20,b=16){let o=`<g filter="url(#shD)"><rect x="2" y="2" width="${W-4}" height="${H-4}" rx="${r}" fill="url(#steel)"/></g><rect x="2" y="2" width="${W-4}" height="${H-4}" rx="${r}" fill="#fff" filter="url(#brushR)" opacity=".5"/>`;
  o+=`<rect x="3.5" y="3.5" width="${W-7}" height="${H-7}" rx="${r-1}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".9"/><rect x="${b-2}" y="${b-2}" width="${W-2*b+4}" height="${H-2*b+4}" rx="${r-8}" fill="#2B2F36"/><rect x="${b-1}" y="${b-1}" width="${W-2*b+2}" height="${H-2*b+2}" rx="${r-9}" fill="none" stroke="#fff" stroke-width=".8" opacity=".35"/>`;
  [[b/2+2,b/2+2],[W-b/2-2,b/2+2],[b/2+2,H-b/2-2],[W-b/2-2,H-b/2-2]].forEach(([x,y])=>o+=bolt(x,y,4.6));return o;}
// SYMBOL: watch bezel — knurled steel ring with minute ticks, amber lume dial, number in black
function bplate(x,y,r,cols,num='',fs=0,id='bp'){const [l,m,d]=cols;let o='<g transform="translate('+x+' '+y+')"><defs><radialGradient id="'+id+'" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="'+l+'"/><stop offset=".5" stop-color="'+m+'"/><stop offset="1" stop-color="'+d+'"/></radialGradient></defs>';
  o+='<g filter="url(#sh)"><rect x="'+(-r)+'" y="'+(-r)+'" width="'+(2*r)+'" height="'+(2*r)+'" rx="'+(r*.32)+'" fill="url(#steelV)"/></g><rect x="'+(-r)+'" y="'+(-r)+'" width="'+(2*r)+'" height="'+(2*r)+'" rx="'+(r*.32)+'" fill="#fff" filter="url(#brush)" opacity=".4"/><rect x="'+(-r)+'" y="'+(-r)+'" width="'+(2*r)+'" height="'+(2*r)+'" rx="'+(r*.32)+'" fill="none" stroke="#fff" stroke-width="1"/>';
  o+='<rect x="'+(-r*.7)+'" y="'+(-r*.7)+'" width="'+(1.4*r)+'" height="'+(1.4*r)+'" rx="'+(r*.2)+'" fill="url(#'+id+')" stroke="#1A1D22" stroke-width="1"/><path d="M'+(-r*.55)+' '+(-r*.52)+'H'+(r*.55)+'" stroke="#fff" stroke-width="'+(r*.07)+'" opacity=".55" stroke-linecap="round"/>';
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>o+='<circle cx="'+(a*r*.84)+'" cy="'+(b*r*.84)+'" r="'+(r*.07)+'" fill="url(#chrome)"/>');
  if(num)o+='<text y="'+(r*.05)+'" dominant-baseline="central" text-anchor="middle" font-family="'+FN+'" font-weight="700" font-size="'+fs+'" fill="#1A1D22" style="font-variant-numeric:lining-nums">'+num+'</text>';
  return o+'</g>';}
const AMB=['#FDE68A','#F59E0B','#92400E'];
function bezel(x,y,r,num='',fs=0){return bplate(x,y,r*.95,AMB,num,fs,'bpA');}
// steel die with engraved pips, amber one/centre
function die(x,y,s,pts,rot){const r=s*.16;return `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#shD)"><rect x="${-s/2}" y="${-s/2+3}" width="${s}" height="${s}" rx="${r}" fill="#3B4048"/>${plate(-s/2,-s/2,s,s,r,'url(#steelV)')}<rect x="${-s/2}" y="${-s/2}" width="${s}" height="${s}" rx="${r}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".85"/>${pts.map(([a,b],i)=>{const px=(a-.5)*s,py=(b-.5)*s,am=pts.length===3&&i===1;return `<circle cx="${px}" cy="${py+.6}" r="${s*.085}" fill="#fff" opacity=".7"/><circle cx="${px}" cy="${py}" r="${s*.085}" fill="${am?'url(#amber)':'#1A1D22'}"/>`;}).join('')}</g>`;}
const P6=[[.28,.26],[.72,.26],[.28,.5],[.72,.5],[.28,.74],[.72,.74]],P3=[[.27,.27],[.5,.5],[.73,.73]];
// anodised colours (watch-strap / aluminium)
const AN=[['#FCD34D','#F59E0B','#92400E'],['#FCA5A5','#DC2626','#7F1D1D'],['#93C5FD','#2563EB','#1E3A8A'],['#86EFAC','#16A34A','#14532D']];
// piece: chrome ball bearing with an anodised ring
function piece(x,y,r,i){return bplate(x,y,r*.9,AN[i],'',0,'bpP'+i);}

// ---------- HOUSIE TICKET ----------
function ticket(){const rows=[[3,0,24,0,45,51,0,72,0],[0,15,0,33,0,58,64,0,88],[8,0,27,39,0,0,67,79,0]],st=new Set([3,24,51,15,58,64,27,79]);
  const cw=56,x0=40,y0=46,W=x0*2+9*cw,H=y0+3*cw+34;let o=frame(W,H,20,16);
  o+=plate(16,16,W-32,H-32,12,'url(#steelV)');
  {let g='';for(let i=0;i<=9;i++)g+='M'+(x0+i*cw)+' '+y0+'V'+(y0+3*cw);for(let i=0;i<=3;i++)g+='M'+x0+' '+(y0+i*cw)+'H'+(x0+9*cw);
   o+='<path d="'+g+'" stroke="#fff" stroke-width="1.4" opacity=".9" transform="translate(.8 .8)"/><path d="'+g+'" stroke="#4B5058" stroke-width="1.2"/>';
   rows.forEach((r,ri)=>r.forEach((n,ci)=>{if(n)return;const x=x0+ci*cw+cw/2,y=y0+ri*cw+cw/2;o+='<circle cx="'+x+'" cy="'+(y+.7)+'" r="2.2" fill="#fff" opacity=".8"/><circle cx="'+x+'" cy="'+y+'" r="2.2" fill="#6B717A"/>';}));}
  rows.forEach((r,ri)=>r.forEach((n,ci)=>{if(!n)return;const x=x0+ci*cw+cw/2,y=y0+ri*cw+cw/2;
    if(st.has(n)){o+=bezel(x,y,24,n,17);return;}
    o+=`<text x="${x}" y="${y+1.8}" dominant-baseline="central" text-anchor="middle" font-family="${FN}" font-weight="700" font-size="26" fill="#fff" opacity=".85" style="font-variant-numeric:lining-nums">${n}</text><text x="${x}" y="${y+1}" dominant-baseline="central" text-anchor="middle" font-family="${FN}" font-weight="700" font-size="26" fill="#23272D" style="font-variant-numeric:lining-nums">${n}</text>`;}));
  o+=`<g filter="url(#sh)"><rect x="${W/2-46}" y="2" width="92" height="22" rx="11" fill="url(#steelD)"/></g><text x="${W/2}" y="13.5" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="11" letter-spacing="3" fill="#F59E0B">HOUSIE</text>`;
  return [svg(W,H,o),W,H];}

// ---------- BUSINESS ----------
function biz(){const S=640,cn=86,n=9,e=(S-2*cn)/n,I=16;let o=frame(S,S,24,16)+carbon(16,16,S-32,S-32,10);
  const strips=['#F59E0B','#F59E0B','#DC2626','#DC2626','#2563EB','#2563EB','#16A34A','#16A34A','#7C3AED','#7C3AED','#0EA5E9','#0EA5E9'];const special=new Set([2,6]);let si=0;
  const tile=(x,y,w,h,side,i)=>{let g=`<g filter="url(#sh)">${plate(x+2,y+2,w-4,h-4,4,'url(#steelV)',side%2?'brushR':'brush')}</g><rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="4" fill="none" stroke="#fff" stroke-width=".8" opacity=".8"/>`;
    if(special.has(i)){g+=bezel(x+w/2,y+h/2,Math.min(w,h)*.3);return g;}
    const col=strips[(si++)%strips.length],t=8;const r=side===0?[x+6,y+h-6-t,w-12,t]:side===1?[x+6,y+6,t,h-12]:side===2?[x+6,y+6,w-12,t]:[x+w-6-t,y+6,t,h-12];
    g+=`<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="2" fill="${col}"/><rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]/2}" rx="2" fill="#fff" opacity=".3"/>`;
    const bx=side===0||side===2?[[x+8,y+(side===0?10:h-10)],[x+w-8,y+(side===0?10:h-10)]]:[[x+(side===3?10:w-10),y+8],[x+(side===3?10:w-10),y+h-8]];bx.forEach(([a,b])=>g+=`<circle cx="${a}" cy="${b}" r="2.2" fill="url(#chrome)"/>`);return g;};
  for(let i=0;i<n;i++)o+=tile(cn+i*e,I,e,cn-I,0,i);for(let i=0;i<n;i++)o+=tile(S-cn,cn+i*e,cn-I,e,1,i);for(let i=0;i<n;i++)o+=tile(cn+(n-1-i)*e,S-cn,e,cn-I,2,i);for(let i=0;i<n;i++)o+=tile(I,cn+(n-1-i)*e,cn-I,e,3,i);
  [[I,I],[S-cn,I],[S-cn,S-cn],[I,S-cn]].forEach(([x,y],i)=>{const w=cn-I;o+=`<g filter="url(#sh)">${plate(x+2,y+2,w-4,w-4,8,'url(#steelD)')}</g><rect x="${x+2}" y="${y+2}" width="${w-4}" height="${w-4}" rx="8" fill="none" stroke="${AN[i][1]}" stroke-width="2"/>`+piece(x+w/2,y+w/2,w*.24,i);});
  // centre: a big watch dial
  const cx=S/2,cy=S/2-6,R=118;o+=`<text x="${cx}" y="${cx-172}" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="28" letter-spacing="10" fill="url(#steelV)">BUSINESS</text><path d="M${cx-110} ${cx-150}H${cx+110}" stroke="#F59E0B" stroke-width="1.6"/>`;
  o+=`<g filter="url(#shD)"><circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#steel)"/></g><circle cx="${cx}" cy="${cy}" r="${R}" fill="#fff" filter="url(#brushR)" opacity=".4"/>`;
  for(let i=0;i<60;i++){const a=i/60*Math.PI*2,big=i%5===0;o+=`<path d="M${f2(cx+R*.96*Math.cos(a))} ${f2(cy+R*.96*Math.sin(a))}L${f2(cx+R*(big?.84:.9)*Math.cos(a))} ${f2(cy+R*(big?.84:.9)*Math.sin(a))}" stroke="${i%15===0?'#F59E0B':'#2B2F36'}" stroke-width="${big?3:1.2}"/>`;}
  o+=`<circle cx="${cx}" cy="${cy}" r="${R*.8}" fill="url(#carbon)"/><circle cx="${cx}" cy="${cy}" r="${R*.8}" fill="url(#cfShade)"/><circle cx="${cx}" cy="${cy}" r="${R*.8}" fill="none" stroke="#9AA0A8" stroke-width="1.5"/>`;
  [[12,0],[3,90],[6,180],[9,270]].forEach(([t,d])=>{const a=(d-90)*Math.PI/180;o+=`<text x="${f2(cx+R*.64*Math.cos(a))}" y="${f2(cy+R*.64*Math.sin(a))}" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="700" font-size="20" fill="#E5E7EB">${t}</text>`;});
  for(let i=0;i<12;i++){if(i%3===0)continue;const a=i/12*Math.PI*2;o+=`<rect x="${f2(cx+R*.66*Math.cos(a)-4)}" y="${f2(cy+R*.66*Math.sin(a)-4)}" width="8" height="8" rx="2" fill="url(#amber)" filter="url(#glw)" transform="rotate(${i*30} ${f2(cx+R*.66*Math.cos(a))} ${f2(cy+R*.66*Math.sin(a))})"/>`;}
  o+=`<g filter="url(#sh)"><path d="M${cx-4} ${cy}L${cx} ${cy-R*.55}L${cx+4} ${cy}Z" fill="url(#steelV)" transform="rotate(-50 ${cx} ${cy})"/><path d="M${cx-3} ${cy}L${cx} ${cy-R*.72}L${cx+3} ${cy}Z" fill="url(#steelV)" transform="rotate(60 ${cx} ${cy})"/><path d="M${cx} ${cy+16}L${cx} ${cy-R*.75}" stroke="#F59E0B" stroke-width="1.6" transform="rotate(150 ${cx} ${cy})"/></g><circle cx="${cx}" cy="${cy}" r="7" fill="url(#chrome)"/><circle cx="${cx}" cy="${cy}" r="2.5" fill="#F59E0B"/>`;
  o+=die(cx-46,cy+168,44,P6,-8)+die(cx+46,cy+168,44,P3,10);
  return [svg(S,S,o),S,S];}

// ---------- DRAW & GUESS ----------
function draw(){const W=560,H=660;let o=frame(W,H,22,16)+plate(16,16,W-32,H-32,12,'url(#steelV)');
  const badge=(x,y,inn)=>`<g transform="translate(${x} ${y})" filter="url(#sh)"><circle r="28" fill="url(#steel)"/><circle r="28" fill="#fff" filter="url(#brushR)" opacity=".4"/><circle r="22" fill="#1A1D22"/>${inn}</g>`;
  o+=badge(66,66,`<text dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="16" fill="#E5E7EB">1/3</text>`);
  o+=badge(W-66,66,`<circle r="16" fill="none" stroke="#3B4048" stroke-width="4"/><path d="M0 -16A16 16 0 1 1 -15 5" stroke="#F59E0B" stroke-width="4" fill="none" stroke-linecap="round" filter="url(#glw)"/><text dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="14" fill="#E5E7EB">45</text>`);
  o+=`<g filter="url(#sh)">${plate(122,44,W-244,44,22,'url(#steelV)')}</g><rect x="126" y="48" width="${W-252}" height="36" rx="18" fill="#1A1D22"/><text x="${W/2}" y="66.5" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="21" letter-spacing="8" fill="#F59E0B">G E A _</text>`;
  const px=40,py=114,pw=W-80,ph=396;
  o+=`<g filter="url(#shD)">${plate(px-7,py-7,pw+14,ph+14,14,'url(#steel)')}</g><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="8" fill="#20242A"/>`;
  for(let i=1;i<12;i++)o+=`<path d="M${px+i*pw/12} ${py}V${py+ph}" stroke="#3B4048" stroke-width=".6"/>`;for(let i=1;i<10;i++)o+=`<path d="M${px} ${py+i*ph/10}H${px+pw}" stroke="#3B4048" stroke-width=".6"/>`;
  [[px-7+8,py-7+8],[px+pw+7-8,py-7+8],[px-7+8,py+ph+7-8],[px+pw+7-8,py+ph+7-8]].forEach(([a,b])=>o+=bolt(a,b,4.2));
  // drawing: a gear in white chalk-like pen with amber centre
  const X=W/2,Y=py+ph/2,R=96,T=12;let d='';for(let i=0;i<T*2;i++){const a0=i/(T*2)*Math.PI*2,a1=(i+1)/(T*2)*Math.PI*2,rr=i%2?R*.82:R;d+=(i?'L':'M')+f2(X+rr*Math.cos(a0+.04))+' '+f2(Y+rr*Math.sin(a0+.04))+'L'+f2(X+rr*Math.cos(a1-.04))+' '+f2(Y+rr*Math.sin(a1-.04));}
  o+=`<path d="${d}Z" fill="none" stroke="#F3F4F6" stroke-width="5" stroke-linejoin="round"/><circle cx="${X}" cy="${Y}" r="${R*.4}" fill="none" stroke="#F3F4F6" stroke-width="5"/><circle cx="${X}" cy="${Y}" r="${R*.16}" fill="none" stroke="#F59E0B" stroke-width="5"/>`;
  const ty=H-80;o+=`<g filter="url(#sh)">${plate(30,ty-34,W-60,68,34,'url(#steelV)')}</g><rect x="34" y="${ty-30}" width="${W-68}" height="60" rx="30" fill="#1A1D22"/>`;
  ['#F3F4F6','#F59E0B','#DC2626','#2563EB','#16A34A','#7C3AED'].forEach((c,i)=>{const x=74+i*36;o+=`<g transform="translate(${x} ${ty})"><circle r="13" fill="url(#steel)"/><circle r="10" fill="${c}"/><ellipse cx="-3" cy="-4" rx="4" ry="2" fill="#fff" opacity=".5"/></g>`;});o+=`<circle cx="74" cy="${ty}" r="16.5" fill="none" stroke="#F59E0B" stroke-width="1.8"/>`;
  const tool=(x,ic,on)=>`<g transform="translate(${x} ${ty})"><circle r="19" fill="${on?'url(#amber)':'#2B2F36'}" stroke="url(#steel)" stroke-width="2"/><g stroke="${on?'#1A1D22':'#E5E7EB'}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round">${ic}</g></g>`;
  o+=tool(W-212,'<path d="M-7 7L5-5M3-7L7-3L-1 5Z"/><path d="M-9 9Q-8 5-6 6"/>',true)+tool(W-164,'<path d="M-6-2L1-9L8-2L1 5Z"/><path d="M8 2Q10 6 8 7Q6 6 8 2Z"/>',false)+tool(W-116,'<path d="M-7 3L1-5L7 1L-1 9H-5Z"/>',false)+tool(W-68,'<path d="M-6-3A7 7 0 1 1-5 5"/><path d="M-9-7L-6-3L-2-6"/>',false);
  return [svg(W,H,o),W,H];}

// ---------- HOME RUN ----------
function ludo(){const S=600,c=S/15,pad=38,W=S+pad*2,H=S+pad*2+104;let o=frame(W,H,24,16)+carbon(16,16,W-32,H-32,10);
  o+=`<g transform="translate(${pad} ${pad})">`+plate(-4,-4,S+8,S+8,4,'url(#steel)')+plate(0,0,S,S,0,'url(#steelV)');
  const yard=(gx,gy,i)=>{const X=gx*c,Y=gy*c,w=6*c,[l,m,d]=AN[i];let g=`<rect x="${X}" y="${Y}" width="${w}" height="${w}" fill="${m}"/><rect x="${X}" y="${Y}" width="${w}" height="${w}" fill="#fff" filter="url(#${(gx+gy)%2?'brush':'brushR'})" opacity=".35"/><rect x="${X}" y="${Y}" width="${w}" height="${w}" fill="url(#cfShade)"/>`;
    g+=`<g filter="url(#shD)"><rect x="${X+c*.8}" y="${Y+c*.8}" width="${w-c*1.6}" height="${w-c*1.6}" rx="${c*.45}" fill="url(#carbon)"/></g><rect x="${X+c*.8}" y="${Y+c*.8}" width="${w-c*1.6}" height="${w-c*1.6}" rx="${c*.45}" fill="none" stroke="url(#steel)" stroke-width="3"/>`;
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{const px=X+w/2+a*1.05*c,py=Y+w/2+b*1.05*c;{const h=c*.44;g+=`<rect x="${px-h}" y="${py-h}" width="${2*h}" height="${2*h}" rx="${h*.32}" fill="#0B0D10" stroke="${m}" stroke-width="1.6"/><rect x="${px-h}" y="${py-h+1}" width="${2*h}" height="${2*h}" rx="${h*.32}" fill="none" stroke="#fff" stroke-width=".6" opacity=".3"/>`;}});
    [[X+8,Y+8],[X+w-8,Y+8],[X+8,Y+w-8],[X+w-8,Y+w-8]].forEach(([a,b])=>g+=bolt(a,b,3.4));return g;};
  o+=yard(0,0,0)+yard(9,0,1)+yard(9,9,2)+yard(0,9,3);
  const home={};for(let i=1;i<6;i++){home[`7,${i}`]=0;home[`${i},7`]=1;home[`7,${14-i}`]=2;home[`${14-i},7`]=3;}
  const start={'6,1':0,'1,8':1,'8,13':2,'13,6':3},safe=new Set(['8,2','2,6','6,12','12,8']);
  for(let r=0;r<15;r++)for(let q=0;q<15;q++){const inArm=(r>=6&&r<=8)||(q>=6&&q<=8),inYard=(r<6||r>8)&&(q<6||q>8),ctr=r>=6&&r<=8&&q>=6&&q<=8;if(!inArm||inYard||ctr)continue;
    const k=`${r},${q}`,x=q*c,y=r*c;const ci=home[k]!==undefined?home[k]:start[k];
    if(ci!==undefined)o+=`<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="${AN[ci][1]}"/><rect x="${x}" y="${y}" width="${c}" height="${c}" fill="#fff" filter="url(#brush)" opacity=".3"/>`;
    if(safe.has(k)){const R=c*.42,hx=[...Array(6)].map((_,i)=>{const a=i*Math.PI/3;return f2(x+c/2+R*Math.cos(a))+' '+f2(y+c/2+R*Math.sin(a));}).join('L');let st='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?R*.3:R*.68;st+=(i?'L':'M')+f2(x+c/2+rr*Math.cos(a))+' '+f2(y+c/2+rr*Math.sin(a));}o+=`<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="#2B2F36"/><g filter="url(#sh)"><path d="M${hx}Z" fill="url(#ringS)" stroke="#fff" stroke-width=".8"/></g><path d="${st}Z" fill="url(#amber)" stroke="#7C2D12" stroke-width=".7" filter="url(#glw)"/>`;}
    if(start[k]!==undefined)o+=`<path d="M${x+c*.28} ${y+c/2}H${x+c*.72}M${x+c*.56} ${y+c*.34}L${x+c*.72} ${y+c/2}L${x+c*.56} ${y+c*.66}" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" transform="rotate(${[0,90,180,270][start[k]]} ${x+c/2} ${y+c/2})"/>`;}
  {let g='';const a=6*c,b=9*c,E=15*c;for(let i=6;i<=9;i++)g+=`M${i*c} 0V${a}M${i*c} ${b}V${E}M0 ${i*c}H${a}M${b} ${i*c}H${E}`;for(let i=0;i<=6;i++)g+=`M${a} ${i*c}H${b}M${a} ${(i+9)*c}H${b}M${i*c} ${a}V${b}M${(i+9)*c} ${a}V${b}`;o+=`<path d="${g}" stroke="#4B5058" stroke-width="1.1" fill="none"/>`;}
  const a=6*c,b=9*c,m=7.5*c;[[a,a,b,a,1],[b,a,b,b,2],[b,b,a,b,3],[a,b,a,a,0]].forEach(([x1,y1,x2,y2,i])=>o+=`<path d="M${x1} ${y1}L${x2} ${y2}L${m} ${m}Z" fill="${AN[i][1]}"/><path d="M${x1} ${y1}L${x2} ${y2}L${m} ${m}Z" fill="#fff" filter="url(#brush)" opacity=".3" stroke="#2B2F36" stroke-width="1"/>`);
  o+=bezel(m,m,c*.85);
  const cupP=(gx,gy,i,list)=>list.forEach(([p,q])=>o+=piece(gx*c+3*c+p*1.05*c,gy*c+3*c+q*1.05*c,c*.4,i));
  cupP(0,0,0,[[-1,-1],[1,1]]);cupP(9,0,1,[[1,-1],[-1,1]]);cupP(9,9,2,[[-1,-1],[1,-1]]);cupP(0,9,3,[[-1,1],[1,1]]);
  o+=piece(3.5*c,6.5*c,c*.4,0)+piece(6.5*c,3.5*c,c*.4,1)+piece(12.5*c,8.5*c,c*.4,2)+piece(7.5*c,12.5*c,c*.4,3)+piece(4.5*c,8.5*c,c*.4,0);
  o+=`</g>`;
  const ty=pad+S+60;o+=`<g filter="url(#sh)">${plate(W/2-150,ty-40,300,80,40,'url(#steelV)')}</g><rect x="${W/2-146}" y="${ty-36}" width="292" height="72" rx="36" fill="url(#carbon)"/>`+die(W/2-55,ty,54,P6,-8)+die(W/2+55,ty,54,P3,9);
  return [svg(W,H,o),W,H];}

for(const [name,fn] of [['ticket',ticket],['ludo',ludo],['draw',draw],['biz',biz]]){const [x,W,H]=fn();const html=path.join(OUT,name+'.html');const k=2;
  fs.writeFileSync(html,`<html><body style="margin:0;background:transparent">${x.replace('<svg ',`<svg width="${W*k}" height="${H*k}" `)}</body></html>`);
  execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+Math.round(W*k)+','+Math.round(H*k),'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');
