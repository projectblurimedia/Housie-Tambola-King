// PK05 Galaxy — deep space, nebula clouds, holographic frames, ringed planets, neon ink, rockets
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const OUT=path.join(__dirname,'pk05v');fs.mkdirSync(OUT,{recursive:true});
const F='Cambria, Times New Roman, serif';
let seed=5;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const DEFS=`<linearGradient id="holo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EC4899"/><stop offset=".3" stop-color="#A855F7"/><stop offset=".55" stop-color="#F472B6"/><stop offset=".8" stop-color="#9333EA"/><stop offset="1" stop-color="#EC4899"/></linearGradient>
<linearGradient id="holoT" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F5D0FE"/><stop offset=".5" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F5D0FE"/></linearGradient>
<radialGradient id="space" cx=".5" cy=".45" r=".85"><stop offset="0" stop-color="#26103F"/><stop offset=".5" stop-color="#12071F"/><stop offset="1" stop-color="#040108"/></radialGradient>
<radialGradient id="nebP" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#EC4899" stop-opacity=".42"/><stop offset="1" stop-color="#EC4899" stop-opacity="0"/></radialGradient>
<radialGradient id="nebC" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#22D3EE" stop-opacity=".32"/><stop offset="1" stop-color="#22D3EE" stop-opacity="0"/></radialGradient>
<radialGradient id="nebV" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9333EA" stop-opacity=".4"/><stop offset="1" stop-color="#9333EA" stop-opacity="0"/></radialGradient>
<radialGradient id="planet" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#F5D0FE"/><stop offset=".35" stop-color="#C084FC"/><stop offset=".7" stop-color="#7C3AED"/><stop offset="1" stop-color="#2E1065"/></radialGradient>
<linearGradient id="bands" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".18"/><stop offset=".36" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#F472B6" stop-opacity=".3"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#C084FC" stop-opacity=".22"/><stop offset=".86" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="ring" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F5D0FE" stop-opacity=".2"/><stop offset=".5" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F0ABFC" stop-opacity=".2"/></linearGradient>
<radialGradient id="corona" r=".5"><stop offset=".6" stop-color="#FDF4FF"/><stop offset=".7" stop-color="#F472B6"/><stop offset=".85" stop-color="#A855F7" stop-opacity=".6"/><stop offset="1" stop-color="#A855F7" stop-opacity="0"/></radialGradient><radialGradient id="dspace" cx=".4" cy=".35" r=".9"><stop offset="0" stop-color="#6B21A8"/><stop offset=".6" stop-color="#2E0A4E"/><stop offset="1" stop-color="#0B0214"/></radialGradient><radialGradient id="cometH" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#F9A8D4"/><stop offset=".45" stop-color="#C026D3"/><stop offset="1" stop-color="#4A044E"/></radialGradient><linearGradient id="tailG" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#F472B6" stop-opacity=".9"/><stop offset=".45" stop-color="#C026D3" stop-opacity=".55"/><stop offset="1" stop-color="#A855F7" stop-opacity="0"/></linearGradient><linearGradient id="starP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient><radialGradient id="orbG" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#6B21A8"/><stop offset=".6" stop-color="#3B0764"/><stop offset="1" stop-color="#1A0230"/></radialGradient><radialGradient id="pieceG" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient><linearGradient id="dieF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C084FC"/><stop offset=".5" stop-color="#7E22CE"/><stop offset="1" stop-color="#3B0764"/></linearGradient><radialGradient id="glowP" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#C084FC" stop-opacity=".55"/><stop offset="1" stop-color="#C084FC" stop-opacity="0"/></radialGradient>
<linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B1A5C"/><stop offset="1" stop-color="#140B33"/></linearGradient>
<linearGradient id="cellSh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".46" stop-color="#fff" stop-opacity=".06"/><stop offset=".56" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.8" stdDeviation="1.8" flood-color="#000" flood-opacity=".6"/></filter>
<filter id="glw" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="tsh2"><feDropShadow dx="0" dy=".8" stdDeviation=".7" flood-color="#2E1065" flood-opacity=".9"/></filter><filter id="blur8"><feGaussianBlur stdDeviation="8"/></filter>`;
const svg=(W,H,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${DEFS}</defs>${body}</svg>`;
function stars(x,y,w,h,n){let o='';for(let i=0;i<n;i++){const sx=x+rnd()*w,sy=y+rnd()*h,r=.4+rnd()*1.3;o+=`<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${r.toFixed(2)}" fill="${rnd()<.2?'#F5D0FE':rnd()<.3?'#F5D0FE':'#fff'}" opacity="${(.35+rnd()*.6).toFixed(2)}"/>`;}
  for(let i=0;i<Math.round(n/18);i++){const sx=x+rnd()*w,sy=y+rnd()*h,l=3+rnd()*4;o+=`<path d="M${(sx-l).toFixed(1)} ${sy.toFixed(1)}H${(sx+l).toFixed(1)}M${sx.toFixed(1)} ${(sy-l).toFixed(1)}V${(sy+l).toFixed(1)}" stroke="#fff" stroke-width=".8" opacity=".8"/><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="1.3" fill="#fff"/>`;}return o;}
const ground=(x,y,w,h,rx)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#space)"/><g opacity=".95"><ellipse cx="${x+w*.22}" cy="${y+h*.28}" rx="${w*.32}" ry="${h*.26}" fill="url(#nebV)"/><ellipse cx="${x+w*.8}" cy="${y+h*.7}" rx="${w*.3}" ry="${h*.26}" fill="url(#nebP)"/><ellipse cx="${x+w*.62}" cy="${y+h*.2}" rx="${w*.2}" ry="${h*.16}" fill="url(#nebP)" opacity=".6"/></g>${stars(x+6,y+6,w-12,h-12,Math.round(w*h/1400))}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#sheen)"/>`;
const frame=(W,H,rx,b=9)=>`<g filter="url(#sh)"><rect x="2" y="2" width="${W-4}" height="${H-4}" rx="${rx}" fill="url(#holo)"/></g><rect x="${2+b*.45}" y="${2+b*.45}" width="${W-4-b*.9}" height="${H-4-b*.9}" rx="${rx-b*.45}" fill="none" stroke="#FFFFFF" stroke-width=".9" opacity=".6"/>`+ground(2+b,2+b,W-4-2*b,H-4-2*b,rx-b*.8)+`<rect x="${2+b+5}" y="${2+b+5}" width="${W-4-2*b-10}" height="${H-4-2*b-10}" rx="${Math.max(rx-b-4,3)}" fill="none" stroke="url(#holo)" stroke-width=".9" opacity=".6"/>`;
// glowing ringed planet (the pack symbol)
function planet(x,y,r,num='',fs=0,col='url(#planet)'){let o=`<g transform="translate(${x} ${y})"><circle r="${r*1.5}" fill="url(#glowP)"/>`;
  o+=`<path d="M${-r*1.55} 0A${r*1.55} ${r*.42} -14 0 1 ${r*1.55} 0" transform="rotate(-14)" stroke="url(#ring)" stroke-width="${r*.16}" fill="none" opacity=".85"/>`;
  o+=`<circle r="${r}" fill="${col}"/><circle r="${r}" fill="url(#bands)"/><circle r="${r}" fill="none" stroke="#F5D0FE" stroke-width="${r*.05}" opacity=".6"/><ellipse cx="${-r*.32}" cy="${-r*.42}" rx="${r*.36}" ry="${r*.16}" transform="rotate(-30 ${-r*.32} ${-r*.42})" fill="#fff" opacity=".55"/>`;
  o+=`<path d="M${-r*1.55} 0A${r*1.55} ${r*.42} -14 0 0 ${r*1.55} 0" transform="rotate(-14)" stroke="url(#ring)" stroke-width="${r*.16}" fill="none"/>`;
  if(num)o+=`<text y="${r*.04}" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="${fs}" fill="#FFFFFF" style="font-variant-numeric:lining-nums" filter="url(#tsh2)">${num}</text>`;
  return o+'</g>';}
// comet: the pack symbol (glossy head + sweeping tail)
function comet(x,y,r,num='',fs=0){x-=(num?6:2);y-=(num?5:2);let o=`<g transform="translate(${x} ${y})"><circle r="${r*1.62}" fill="url(#corona)"/><circle r="${r}" fill="#120320"/><circle r="${r}" fill="none" stroke="#FDF4FF" stroke-width="${Math.max(1,r*.08)}"/><path d="M${r*.68} ${-r*.74}l${r*.16} ${-r*.16}" stroke="#fff" stroke-width="${r*.13}" stroke-linecap="round" filter="url(#glw)"/>`;
  if(num)o+=`<text y="${r*.04}" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="${fs}" fill="#FFFFFF" stroke="#2E0A3E" stroke-width="2.6" paint-order="stroke" style="font-variant-numeric:lining-nums">${num}</text>`;
  else o+=`<circle r="${r*.18}" fill="#F9A8D4" opacity=".55"/>`;
  return o+'</g>';}
function cometOld(x,y,r,num='',fs=0){const k=.707,L=r*1.85;let o=`<g transform="translate(${x} ${y})"><circle r="${r*1.6}" fill="url(#glowP)"/>
<path d="M${r*k} ${-r*k}Q${-r*.2} ${-r*1.35} ${-L} ${-L}Q${-r*1.35} ${-r*.2} ${-r*k} ${r*k}Z" fill="url(#tailG)"/>
<path d="M${r*.25} ${-r*.95}Q${-r*.5} ${-r*1.5} ${-L*.92} ${-L*1.02}" stroke="#FBCFE8" stroke-width="${r*.06}" fill="none" stroke-linecap="round" opacity=".7"/>
<path d="M${-r*.95} ${r*.25}Q${-r*1.5} ${-r*.5} ${-L*1.02} ${-L*.92}" stroke="#FBCFE8" stroke-width="${r*.06}" fill="none" stroke-linecap="round" opacity=".5"/>
<circle r="${r}" fill="url(#cometH)"/><circle r="${r}" fill="none" stroke="#FBCFE8" stroke-width="${r*.08}" opacity=".9"/>
<ellipse cx="${-r*.3}" cy="${-r*.45}" rx="${r*.38}" ry="${r*.16}" transform="rotate(-35 ${-r*.3} ${-r*.45})" fill="#fff" opacity=".55"/>`;
  if(num)o+=`<text y="${r*.06}" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="${fs}" fill="#FFFFFF" stroke="#4A044E" stroke-width="2.6" paint-order="stroke" style="font-variant-numeric:lining-nums">${num}</text>`;
  else o+=`<circle r="${r*.28}" fill="#fff" opacity=".9"/>`;
  return o+'</g>';}
// spiral-galaxy orb (old)
function gorb(x,y,r,num='',fs=0,col='#C026D3'){let o=`<g transform="translate(${x} ${y})"><circle r="${r*1.45}" fill="url(#glowP)"/><circle r="${r}" fill="url(#orbG)"/>`;
  let d='';for(let arm=0;arm<2;arm++)for(let i=0;i<26;i++){const t=i/26,a=arm*Math.PI+t*4.2,rr=r*(.12+t*.78);d+=`<circle cx="${(rr*Math.cos(a)).toFixed(2)}" cy="${(rr*Math.sin(a)*.8).toFixed(2)}" r="${(r*(.075-t*.05)).toFixed(2)}" fill="${t<.35?'#FFFFFF':t<.7?'#F5D0FE':'#E879F9'}" opacity="${(1-t*.55).toFixed(2)}"/>`;}
  o+=`<g transform="rotate(-20)" opacity="${num?.55:1}">${d}</g><circle r="${r*.2}" fill="#fff" opacity="${num?.35:.9}" filter="url(#glw)"/><circle r="${r}" fill="none" stroke="url(#holo)" stroke-width="${r*.09}"/><ellipse cx="${-r*.34}" cy="${-r*.48}" rx="${r*.32}" ry="${r*.13}" transform="rotate(-30 ${-r*.34} ${-r*.48})" fill="#fff" opacity=".45"/>`;
  if(num)o+=`<text y="${r*.05}" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="${fs}" fill="#FFFFFF" stroke="#3B0764" stroke-width="2.6" paint-order="stroke" style="font-variant-numeric:lining-nums">${num}</text>`;
  return o+'</g>';}
// 4-point glowing star
const star4=(x,y,r,col='#fff')=>`<path d="M${x} ${y-r}Q${x+r*.16} ${y-r*.16} ${x+r} ${y}Q${x+r*.16} ${y+r*.16} ${x} ${y+r}Q${x-r*.16} ${y+r*.16} ${x-r} ${y}Q${x-r*.16} ${y-r*.16} ${x} ${y-r}Z" fill="${col}"/>`;
// dark glass dice with glowing star pips
function die(x,y,s,pts,rot){let st='';for(let i=0;i<16;i++)st+=`<circle cx="${(Math.sin(i*7.1+x)*s*.4).toFixed(1)}" cy="${(Math.cos(i*3.7+y)*s*.4).toFixed(1)}" r="${(.5+((i*37)%5)/6).toFixed(2)}" fill="#fff" opacity="${(.35+((i*13)%6)/10).toFixed(2)}"/>`;
return `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse cx="0" cy="${s/2+3}" rx="${s*.46}" ry="${s*.08}" fill="#000" opacity=".55"/><rect x="${-s/2}" y="${-s/2+s*.05}" width="${s}" height="${s}" rx="${s*.22}" fill="#0B0214"/><rect x="${-s/2}" y="${-s/2}" width="${s}" height="${s}" rx="${s*.22}" fill="url(#dspace)"/>${st}<rect x="${-s/2}" y="${-s/2}" width="${s}" height="${s}" rx="${s*.22}" fill="none" stroke="#F472B6" stroke-width="${s*.04}"/><path d="M${-s*.34} ${-s*.42}Q0 ${-s*.48} ${s*.34} ${-s*.42}" stroke="#fff" stroke-width="${s*.03}" stroke-linecap="round" fill="none" opacity=".4"/>${pts.map(([a,b])=>{const px=(a-.5)*s,py=(b-.5)*s;return `<circle cx="${px}" cy="${py}" r="${s*.1}" fill="#F9A8D4" opacity=".3"/><circle cx="${px}" cy="${py}" r="${s*.07}" fill="#FFFFFF"/>`;}).join('')}</g>`;}
const P6=[[.28,.26],[.72,.26],[.28,.5],[.72,.5],[.28,.74],[.72,.74]],P3=[[.27,.27],[.5,.5],[.73,.73]];

// ---------- HOUSIE TICKET ----------
function ticket(){const rows=[[3,0,24,0,45,51,0,72,0],[0,15,0,33,0,58,64,0,88],[8,0,27,39,0,0,67,79,0]],st=new Set([3,24,51,15,58,64,27,79]);
  const cw=56,x0=36,y0=44,W=x0*2+9*cw,H=y0+3*cw+32;seed=5;
  let o=frame(W,H,16,10);
  // a shooting star and a far planet in the background
  o+=`<path d="M${W-200} 36L${W-120} 56" stroke="url(#holoT)" stroke-width="1.6" opacity=".7" stroke-linecap="round"/><circle cx="${W-120}" cy="56" r="2" fill="#fff"/>`;
  for(let i=1;i<9;i++)o+=`<path d="M${x0+i*cw} ${y0+6}V${y0+3*cw-6}" stroke="#C4B5FD" stroke-width=".5" opacity=".18"/>`;
  [1,2].forEach(i=>o+=`<path d="M${x0+6} ${y0+i*cw}H${x0+9*cw-6}" stroke="#C4B5FD" stroke-width=".6" opacity=".3"/>`);
  rows.forEach((r,ri)=>r.forEach((n,ci)=>{const x=x0+ci*cw+cw/2,y=y0+ri*cw+cw/2;if(!n){o+=star4(x,y,3,'#C4B5FD').replace('/>',' opacity=".45"/>');return;}
    if(st.has(n)){o+=comet(x+6,y+5,19,n,16);return;}
    o+=`<text x="${x}" y="${y+1}" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="25" fill="url(#holoT)" style="font-variant-numeric:lining-nums">${n}</text>`;}));
  o+=`<g filter="url(#sh)"><circle cx="${W/2}" cy="12" r="14" fill="url(#holo)"/><circle cx="${W/2}" cy="12" r="10.5" fill="#140B33"/></g>${comet(W/2+1.5,13.5,7)}`;
  return [svg(W,H,o),W,H];}

// ---------- HOME RUN: orbit yards, glowing lanes, rockets ----------
const CS=['#EC4899','#3B82F6','#10B981','#F59E0B'];
function star5(r,ri){let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?ri:r;d+=(i?'L':'M')+(rr*Math.cos(a)).toFixed(2)+' '+(rr*Math.sin(a)).toFixed(2);}return d+'Z';}
function safeMark(x,y,c){return `<g transform="translate(${x} ${y})"><circle r="${c*.42}" fill="url(#glowP)"/><circle r="${c*.36}" fill="none" stroke="#F0ABFC" stroke-width="1.3" stroke-dasharray="2 3" opacity=".9"/><path d="${star5(c*.27,c*.11)}" fill="#FDF4FF" stroke="#EC4899" stroke-width="1.4" stroke-linejoin="round" filter="url(#glw)"/></g>`;}
function rocket(x,y,col,k=1){const r=17.5*k;return `<g transform="translate(${x} ${y})"><circle r="${r*1.3}" fill="${col}" opacity=".25" filter="url(#blur8)"/><path d="${star5(r,r*.48)}" transform="translate(0 2.5)" fill="#000" opacity=".45"/><path d="${star5(r,r*.48)}" fill="${col}" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="${star5(r,r*.48)}" fill="url(#starP)"/><circle r="${r*.2}" fill="#fff"/></g>`;}
function orbPiece(x,y,col,k=1){const r=13*k;return `<g transform="translate(${x} ${y})"><circle r="${r*1.55}" fill="${col}" opacity=".22" filter="url(#blur8)"/><ellipse cy="${r*.95}" rx="${r*.8}" ry="${r*.2}" fill="#000" opacity=".5"/><circle r="${r}" fill="${col}"/><circle r="${r}" fill="url(#pieceG)"/><circle r="${r*.48}" fill="none" stroke="#fff" stroke-width="${r*.14}" opacity=".85"/><circle r="${r*.2}" fill="#fff"/><circle r="${r}" fill="none" stroke="#fff" stroke-width="1.4" opacity=".8"/></g>`;}
function rocketOld(x,y,col,k=1){return `<g transform="translate(${x} ${y}) scale(${k})" filter="url(#sh)"><path d="M-3.5 10L0 19L3.5 10Z" fill="#FDBA74"/><path d="M-2 10L0 15L2 10Z" fill="#FFF7ED"/><path d="M-7 4L-11 12L-5 10Z" fill="${col}"/><path d="M7 4L11 12L5 10Z" fill="${col}"/><path d="M0 -16C6 -10 7 -2 6 10H-6C-7 -2 -6 -10 0 -16Z" fill="#F1F5F9"/><path d="M0 -16C6 -10 7 -2 6 10H2C3 -2 2 -10 0 -16Z" fill="#CBD5E1"/><path d="M0 -16C3.5 -13 5 -10 5.6 -7H-5.6C-5 -10 -3.5 -13 0 -16Z" fill="${col}"/><circle cy="-1" r="3.4" fill="#1E3A8A" stroke="${col}" stroke-width="1.6"/><circle cx="-1" cy="-2" r="1" fill="#fff" opacity=".8"/></g>`;}
function ludo(){const S=600,c=S/15,pad=36,W=S+pad*2,H=S+pad*2+104;seed=17;let o=frame(W,H,26,11);
  o+=`<g transform="translate(${pad} ${pad})"><rect x="-6" y="-6" width="${S+12}" height="${S+12}" rx="20" fill="#0A0620" opacity=".55"/><rect x="-6" y="-6" width="${S+12}" height="${S+12}" rx="20" fill="none" stroke="url(#holo)" stroke-width="3"/>`;
  // orbit yards: nebula glass with a little sun and an orbit ring
  const yard=(gx,gy,col)=>{const x=gx*c,y=gy*c,X=x+3*c,Y=y+3*c;let g=`<rect x="${x+5}" y="${y+5}" width="${6*c-10}" height="${6*c-10}" rx="26" fill="#140B33"/><rect x="${x+5}" y="${y+5}" width="${6*c-10}" height="${6*c-10}" rx="26" fill="${col}" opacity=".28"/><circle cx="${X}" cy="${Y}" r="${2.8*c}" fill="${col}" opacity=".25" filter="url(#blur8)"/><rect x="${x+5}" y="${y+5}" width="${6*c-10}" height="${6*c-10}" rx="26" fill="url(#cellSh)"/><rect x="${x+5}" y="${y+5}" width="${6*c-10}" height="${6*c-10}" rx="26" fill="none" stroke="${col}" stroke-width="2.4"/><rect x="${x+11}" y="${y+11}" width="${6*c-22}" height="${6*c-22}" rx="20" fill="none" stroke="url(#holo)" stroke-width=".8" opacity=".7"/>`;
    g+=stars(x+14,y+14,6*c-28,6*c-28,22);
    g+=`<ellipse cx="${X}" cy="${Y}" rx="${1.95*c}" ry="${1.95*c}" fill="none" stroke="#E0E7FF" stroke-width="1.2" stroke-dasharray="3 5" opacity=".6"/><circle cx="${X}" cy="${Y}" r="${c*.34}" fill="${col}" filter="url(#glw)"/><circle cx="${X}" cy="${Y}" r="${c*.2}" fill="#fff" opacity=".85"/>`;
    [[0,-1],[1,0],[0,1],[-1,0]].forEach(([a,b])=>g+=`<circle cx="${X+a*1.95*c}" cy="${Y+b*1.95*c}" r="${c*.5}" fill="#0A0620" stroke="${col}" stroke-width="1.8"/><circle cx="${X+a*1.95*c}" cy="${Y+b*1.95*c}" r="${c*.5}" fill="${col}" opacity=".15"/>`);return g;};
  o+=yard(0,0,CS[0])+yard(9,0,CS[1])+yard(9,9,CS[2])+yard(0,9,CS[3]);
  const home={};for(let i=1;i<6;i++){home[`7,${i}`]=0;home[`${i},7`]=1;home[`7,${14-i}`]=2;home[`${14-i},7`]=3;}
  const start={'6,1':0,'1,8':1,'8,13':2,'13,6':3},safe=new Set(['8,2','2,6','6,12','12,8']);
  for(let r=0;r<15;r++)for(let q=0;q<15;q++){const inArm=(r>=6&&r<=8)||(q>=6&&q<=8),inYard=(r<6||r>8)&&(q<6||q>8),ctr=r>=6&&r<=8&&q>=6&&q<=8;if(!inArm||inYard||ctr)continue;
    const k=`${r},${q}`,x=q*c,y=r*c;let f='url(#glass)';if(home[k]!==undefined)f=CS[home[k]];if(start[k]!==undefined)f=CS[start[k]];
    o+=`<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="${f}"/>`;if(f!=='url(#glass)')o+=`<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="url(#cellSh)"/>`;else if(rnd()<.4)o+=`<circle cx="${x+4+rnd()*(c-8)}" cy="${y+4+rnd()*(c-8)}" r="${.6+rnd()*.8}" fill="#fff" opacity=".7"/>`;
    if(safe.has(k))o+=`<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="#C026D3" opacity=".22"/>`+comet(x+c/2+4,y+c/2+4,c*.24);
    if(start[k]!==undefined)o+=`<path d="M${x+c*.28} ${y+c/2}h${c*.44}m-${c*.16}-${c*.16}l${c*.16} ${c*.16}l-${c*.16} ${c*.16}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${[0,90,180,270][start[k]]} ${x+c/2} ${y+c/2})"/>`;}
  {let g='';const a=6*c,b=9*c,E=15*c;for(let i=6;i<=9;i++)g+=`M${i*c} 0V${a}M${i*c} ${b}V${E}M0 ${i*c}H${a}M${b} ${i*c}H${E}`;for(let i=0;i<=6;i++)g+=`M${a} ${i*c}H${b}M${a} ${(i+9)*c}H${b}M${i*c} ${a}V${b}M${(i+9)*c} ${a}V${b}`;o+=`<path d="${g}" stroke="#7C6CF0" stroke-width="1" fill="none" opacity=".8"/>`;}
  // centre: a swirling galaxy over four coloured wedges
  const a=6*c,b=9*c,m=7.5*c;o+=`<polygon points="${a},${a} ${a},${b} ${m},${m}" fill="${CS[0]}"/><polygon points="${a},${a} ${b},${a} ${m},${m}" fill="${CS[1]}"/><polygon points="${b},${a} ${b},${b} ${m},${m}" fill="${CS[2]}"/><polygon points="${a},${b} ${b},${b} ${m},${m}" fill="${CS[3]}"/><rect x="${a}" y="${a}" width="${3*c}" height="${3*c}" fill="url(#cellSh)"/><rect x="${a}" y="${a}" width="${3*c}" height="${3*c}" fill="none" stroke="url(#holo)" stroke-width="2.4"/>`;
  o+=`<circle cx="${m}" cy="${m}" r="${c*1.05}" fill="#0A0620" stroke="url(#holo)" stroke-width="2.4"/>`+galaxy(m,m,c*.95,140);
  o+=rocket(2.05*c+.95*c,2.05*c+.95*c-1.95*c,CS[0])+rocket(3*c-1.95*c,3*c,CS[0])+rocket(12*c+1.95*c,3*c,CS[1])+rocket(12*c,3*c+1.95*c,CS[1])+rocket(12*c,12*c-1.95*c,CS[2])+rocket(12*c-1.95*c,12*c,CS[2])+rocket(3*c,12*c+1.95*c,CS[3])+rocket(3*c+1.95*c,12*c,CS[3]);
  o+=rocket(3.5*c,6.5*c,CS[0],.95)+rocket(6.5*c,3.5*c,CS[1],.95)+rocket(12.5*c,8.5*c,CS[2],.95)+rocket(7.5*c,12.5*c,CS[3],.95);
  o+=`</g>`;
  const ty=pad+S+58;o+=`<rect x="${W/2-150}" y="${ty-40}" width="300" height="80" rx="40" fill="#140B33" stroke="url(#holo)" stroke-width="2.5"/>`+die(W/2-55,ty,56,P6,-8)+die(W/2+55,ty,56,P3,9);
  return [svg(W,H,o),W,H];}
// spiral galaxy made of glowing dots
function galaxy(x,y,R,n){let o=`<g transform="translate(${x} ${y})"><circle r="${R*.9}" fill="url(#nebV)"/><circle r="${R*.55}" fill="url(#nebP)"/>`;
  for(let arm=0;arm<3;arm++)for(let i=0;i<n/3;i++){const t=i/(n/3),ang=arm*2*Math.PI/3+t*3.6,rr=R*(.08+t*.9);const jx=(rnd()-.5)*R*.12,jy=(rnd()-.5)*R*.12;
    o+=`<circle cx="${(rr*Math.cos(ang)+jx).toFixed(1)}" cy="${(rr*Math.sin(ang)*.82+jy).toFixed(1)}" r="${(1.6-t*1.1+rnd()*.5).toFixed(2)}" fill="${rnd()<.3?'#F5D0FE':rnd()<.3?'#F5D0FE':'#FFFFFF'}" opacity="${(.95-t*.55).toFixed(2)}"/>`;}
  return o+`<circle r="${R*.16}" fill="#fff" filter="url(#glw)"/><circle r="${R*.3}" fill="#F5D0FE" opacity=".25"/></g>`;}

// ---------- DRAW & GUESS: neon ink on a dark star slate ----------
function draw(){const W=560,H=660;seed=29;let o=frame(W,H,24,10);
  o+=`<g transform="translate(64 62)"><circle r="30" fill="url(#holo)" filter="url(#sh)"/><circle r="25" fill="#140B33"/><text y="1" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="17" fill="#FFFFFF" style="font-variant-numeric:lining-nums">1/3</text></g>`;
  o+=`<g transform="translate(${W-64} 62)"><circle r="30" fill="url(#holo)" filter="url(#sh)"/><circle r="25" fill="#140B33"/><circle r="21" fill="none" stroke="#2B1A5C" stroke-width="4"/><path d="M0 -21A21 21 0 1 1 -20 6.5" stroke="#22D3EE" stroke-width="4" fill="none" stroke-linecap="round" filter="url(#glw)"/><text y="1" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="18" fill="#FFFFFF" style="font-variant-numeric:lining-nums">45</text></g>`;
  o+=`<g filter="url(#sh)"><rect x="128" y="38" width="304" height="48" rx="24" fill="url(#holo)"/></g><rect x="131" y="41" width="298" height="42" rx="21" fill="#140B33"/><text x="${W/2}" y="63" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="22" letter-spacing="3" fill="url(#holoT)" filter="url(#glw)">R O C K _ T</text>`;
  const fx=40,fy=108,fw=W-80,fh=404;
  o+=`<g filter="url(#sh)"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="18" fill="url(#holo)"/></g><rect x="${fx+5}" y="${fy+5}" width="${fw-10}" height="${fh-10}" rx="14" fill="#0B0626"/><rect x="${fx+5}" y="${fy+5}" width="${fw-10}" height="${fh-10}" rx="14" fill="url(#nebV)" opacity=".5"/>${stars(fx+12,fy+12,fw-24,fh-24,60)}`;
  // the drawing: a rocket in glowing neon lines
  const X=W/2,Y=fy+fh/2;o+=`<g fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#glw)"><g stroke="#F472B6" stroke-width="4"><path d="M${X} ${Y-120}C${X+44} ${Y-80} ${X+46} ${Y-10} ${X+36} ${Y+60}H${X-36}C${X-46} ${Y-10} ${X-44} ${Y-80} ${X} ${Y-120}Z"/><path d="M${X-36} ${Y+20}L${X-70} ${Y+80}L${X-34} ${Y+66}M${X+36} ${Y+20}L${X+70} ${Y+80}L${X+34} ${Y+66}"/></g><circle cx="${X}" cy="${Y-30}" r="20" stroke="#22D3EE" stroke-width="4"/><path d="M${X-20} ${Y+64}Q${X} ${Y+130} ${X+20} ${Y+64}" stroke="#FBBF24" stroke-width="4"/><path d="M${X-120} ${Y-110}l6 0M${X-117} ${Y-113}l0 6M${X+118} ${Y-60}l8 0M${X+122} ${Y-64}l0 8" stroke="#FFFFFF" stroke-width="2.4"/></g>`;
  const ty=H-82;o+=`<rect x="30" y="${ty-36}" width="${W-60}" height="72" rx="36" fill="#140B33" stroke="url(#holo)" stroke-width="2"/>`;
  ['#F472B6','#22D3EE','#A3E635','#FBBF24','#A78BFA','#F87171','#FFFFFF'].forEach((col,i)=>{const x=70+i*36;o+=`${i===0?`<circle cx="${x}" cy="${ty}" r="16.5" fill="none" stroke="#fff" stroke-width="1.8"/>`:''}<circle cx="${x}" cy="${ty}" r="12" fill="${col}" filter="url(#glw)"/><circle cx="${x-3.5}" cy="${ty-4}" r="3" fill="#fff" opacity=".6"/>`;});
  const tool=(x,ic,on)=>`<g transform="translate(${x} ${ty})"><circle r="20" fill="url(#holo)" filter="url(#sh)"/><circle r="17" fill="${on?'#7C3AED':'#1F1450'}"/>${on?'<circle r="23" fill="none" stroke="#F0ABFC" stroke-width="1.6"/>':''}<g stroke="#FFFFFF" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ic}</g></g>`;
  o+=tool(W-222,'<path d="M-7 7L5-5M3-7L7-3L-1 5Z"/><path d="M-9 9Q-8 5-6 6"/>',true)+tool(W-172,'<path d="M-6-2L1-9L8-2L1 5Z"/><path d="M8 2Q10 6 8 7Q6 6 8 2Z"/>',false)+tool(W-122,'<path d="M-7 3L1-5L7 1L-1 9H-5Z"/>',false)+tool(W-72,'<path d="M-6-3A7 7 0 1 1 -4 5"/><path d="M-9-6L-6-3L-3-6"/>',false);
  return [svg(W,H,o),W,H];}

// ---------- BUSINESS: spiral galaxy in the middle ----------
function biz(){const S=640,cn=86,n=9,e=(S-2*cn)/n;seed=37;let o=frame(S,S,26,8);
  const strips=['#EC4899','#EC4899','#3B82F6','#3B82F6','#10B981','#10B981','#F59E0B','#F59E0B','#A855F7','#A855F7','#22D3EE','#22D3EE'];
  const special=new Set([2,6]);let si=0;const I=10;
  const tile=(x,y,w,h,side,i)=>{const bx=x+2.5,by=y+2.5,bw=w-5,bh=h-5;let g=`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="7" fill="url(#glass)"/><rect x="${bx+1}" y="${by+1}" width="${bw-2}" height="${bh*.35}" rx="6" fill="#fff" opacity=".07"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="7" fill="none" stroke="#8B7CF6" stroke-width="1.1" opacity=".8"/>`;
    if(special.has(i))g+=comet(x+w/2+2,y+h/2+2,Math.min(w,h)*.2);
    else{const col=strips[(si++)%strips.length];const t=7;const r=side===0?[bx+4,by+bh-t-4,bw-8,t]:side===1?[bx+4,by+4,t,bh-8]:side===2?[bx+4,by+4,bw-8,t]:[bx+bw-t-4,by+4,t,bh-8];
      g+=`<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="3.5" fill="${col}" filter="url(#glw)"/>`+star4(x+w/2,y+h/2,4.5,'#C4B5FD');}
    return g;};
  for(let i=0;i<n;i++)o+=tile(cn+i*e,I,e,cn-I,0,i);for(let i=0;i<n;i++)o+=tile(S-cn,cn+i*e,cn-I,e,1,i);for(let i=0;i<n;i++)o+=tile(cn+(n-1-i)*e,S-cn,e,cn-I,2,i);for(let i=0;i<n;i++)o+=tile(I,cn+(n-1-i)*e,cn-I,e,3,i);
  [[I,I],[S-cn,I],[S-cn,S-cn],[I,S-cn]].forEach(([x,y],i)=>{const col=['#EC4899','#3B82F6','#10B981','#F59E0B'][i],w=cn-I;o+=`<rect x="${x+2.5}" y="${y+2.5}" width="${w-5}" height="${w-5}" rx="10" fill="${col}"/><rect x="${x+2.5}" y="${y+2.5}" width="${w-5}" height="${w-5}" rx="10" fill="url(#cellSh)"/><rect x="${x+2.5}" y="${y+2.5}" width="${w-5}" height="${w-5}" rx="10" fill="none" stroke="#fff" stroke-width="1.2" opacity=".6"/>`+comet(x+w/2+3,y+w/2+3,w*.2);});
  const cx=S/2,cy=S/2+4,A=cn,B=S-cn;
  o+=`<circle cx="${cx}" cy="${cy}" r="200" fill="url(#nebV)"/>`+galaxy(cx,cy+2,150,520);
  o+=`<text x="${cx}" y="${cy-160}" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="700" font-size="34" letter-spacing="10" fill="url(#holoT)" filter="url(#glw)">BUSINESS</text>`;
  o+=`<path d="M${B-150} ${A+44}L${B-70} ${A+70}" stroke="url(#holoT)" stroke-width="1.6" stroke-linecap="round" opacity=".8"/><circle cx="${B-70}" cy="${A+70}" r="2.2" fill="#fff"/>`;
  o+=die(cx-42,cy+160,48,P6,-8)+die(cx+42,cy+160,48,P3,10);
  return [svg(S,S,o),S,S];}

for(const [name,fn,k] of [['ticket',ticket,2],['ludo',ludo,2],['draw',draw,2],['biz',biz,2]]){const [x,W,H]=fn();const html=path.join(OUT,name+'.html');
  fs.writeFileSync(html,`<html><body style="margin:0;background:transparent">${x.replace('<svg ',`<svg width="${W*k}" height="${H*k}" `)}</body></html>`);
  execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+Math.round(W*k)+','+Math.round(H*k),'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');
