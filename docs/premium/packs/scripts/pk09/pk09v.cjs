// PK09 Black Rose — black velvet damask, polished gold filigree frames, deep crimson roses, wax-seal pieces
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const OUT=path.join(__dirname,'pk09v');fs.mkdirSync(OUT,{recursive:true});
const FN='Cambria, Times New Roman, serif';const f2=v=>(+v).toFixed(1);
const DEFS=`
<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF3C4"/><stop offset=".22" stop-color="#E9C46A"/><stop offset=".45" stop-color="#9A6B1F"/><stop offset=".62" stop-color="#F6D77B"/><stop offset=".82" stop-color="#B8862B"/><stop offset="1" stop-color="#6E4A12"/></linearGradient>
<linearGradient id="goldV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".5" stop-color="#D4A23A"/><stop offset="1" stop-color="#7A5214"/></linearGradient>
<radialGradient id="velvet" cx=".5" cy=".42" r=".8"><stop offset="0" stop-color="#2A0A12"/><stop offset=".6" stop-color="#14050A"/><stop offset="1" stop-color="#070205"/></radialGradient>
<radialGradient id="crim" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#5B0A1C"/><stop offset="1" stop-color="#22030B"/></radialGradient>
<pattern id="damask" width="56" height="64" patternUnits="userSpaceOnUse"><path d="M28 6C34 16 44 18 44 28C44 36 36 40 28 32C20 40 12 36 12 28C12 18 22 16 28 6ZM28 36C31 44 38 48 38 56M28 36C25 44 18 48 18 56M28 40V60" fill="none" stroke="#3A0E1A" stroke-width="1.3"/><circle cx="0" cy="32" r="2.5" fill="#3A0E1A"/><circle cx="56" cy="32" r="2.5" fill="#3A0E1A"/></pattern>
<radialGradient id="pet1" cx=".5" cy=".85" r=".9"><stop offset="0" stop-color="#3F0413"/><stop offset=".55" stop-color="#9F1239"/><stop offset="1" stop-color="#E11D48"/></radialGradient>
<radialGradient id="pet2" cx=".5" cy=".85" r=".9"><stop offset="0" stop-color="#2A020C"/><stop offset=".6" stop-color="#881337"/><stop offset="1" stop-color="#BE123C"/></radialGradient>
<radialGradient id="ivory" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#FFFBF2"/><stop offset=".7" stop-color="#F3E7D3"/><stop offset="1" stop-color="#DCC9AA"/></radialGradient>
<radialGradient id="lacq" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#3A3034"/><stop offset=".5" stop-color="#120A0D"/><stop offset="1" stop-color="#000"/></radialGradient>
<linearGradient id="budBack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6B0F1A"/><stop offset="1" stop-color="#1A0205"/></linearGradient>
<linearGradient id="budIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#991B1B"/><stop offset="1" stop-color="#2A0306"/></linearGradient>
<linearGradient id="budL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B91C1C"/><stop offset=".45" stop-color="#7F1D1D"/><stop offset="1" stop-color="#2A0306"/></linearGradient>
<linearGradient id="budR" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C81E1E"/><stop offset=".4" stop-color="#8B1414"/><stop offset="1" stop-color="#3A0408"/></linearGradient>
<linearGradient id="sepal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22C55E"/><stop offset="1" stop-color="#14532D"/></linearGradient>
<radialGradient id="winBg" cx=".5" cy=".24" r=".85"><stop offset="0" stop-color="#4A0812"/><stop offset=".35" stop-color="#22030A"/><stop offset=".75" stop-color="#0E0206"/><stop offset="1" stop-color="#050003"/></radialGradient>
<radialGradient id="crownGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#F6D77B" stop-opacity=".35"/><stop offset=".5" stop-color="#991B1B" stop-opacity=".25"/><stop offset="1" stop-color="#991B1B" stop-opacity="0"/></radialGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000" flood-opacity=".6"/></filter>
<filter id="shD" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".7"/></filter>
<filter id="glw" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const svg=(W,H,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${DEFS}</defs>${body}</svg>`;
// a rose seen from above: three rings of cupped petals and a curled centre
const {rose:roseHead}=require('./g9/rose3.cjs');
function rose(x,y,r,num='',fs=0,rot=0){const R=r*1.02;let o='<g transform="translate('+x+' '+f2(y+R*.2)+')" filter="url(#sh)">'+roseHead(R,{rim:'#F6D77B',deep:1})+'</g>';
  if(num)o+='<text x="'+x+'" y="'+f2(y+R*.16)+'" dominant-baseline="central" text-anchor="middle" font-family="'+FN+'" font-weight="700" font-size="'+fs+'" fill="#FFF3C4" stroke="#1A0205" stroke-width="'+f2(fs*.2)+'" paint-order="stroke" style="font-variant-numeric:lining-nums">'+num+'</text>';
  return o;}
const leaf=()=>'';
// gold frame with corner flourishes
function frame(W,H,r=18,b=13){let o=`<g filter="url(#shD)"><rect x="2" y="2" width="${W-4}" height="${H-4}" rx="${r}" fill="url(#gold)"/></g><rect x="3.5" y="3.5" width="${W-7}" height="${H-7}" rx="${r-1}" fill="none" stroke="#FFF3C4" stroke-width="1"/><rect x="${b-3}" y="${b-3}" width="${W-2*b+6}" height="${H-2*b+6}" rx="${r-6}" fill="#3B2508"/><rect x="${b}" y="${b}" width="${W-2*b}" height="${H-2*b}" rx="${r-8}" fill="url(#velvet)"/><rect x="${b}" y="${b}" width="${W-2*b}" height="${H-2*b}" rx="${r-8}" fill="url(#damask)" opacity=".9"/>`;
  const fl=(x,y,sx,sy)=>`<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><path d="M0 0C10 0 18 6 18 16M0 0C0 10 6 18 16 18M4 4C12 4 12 12 6 12" fill="none" stroke="url(#goldV)" stroke-width="2.2" stroke-linecap="round"/><circle cx="18" cy="17" r="2" fill="url(#gold)"/><circle cx="17" cy="18" r="2" fill="url(#gold)"/></g>`;
  o+=fl(b+4,b+4,1,1)+fl(W-b-4,b+4,-1,1)+fl(b+4,H-b-4,1,-1)+fl(W-b-4,H-b-4,-1,-1);return o;}
const goldLine=(x,y,w,h,r)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="url(#gold)" stroke-width="1.8"/><rect x="${x+4}" y="${y+4}" width="${w-8}" height="${h-8}" rx="${Math.max(0,r-3)}" fill="none" stroke="#9A6B1F" stroke-width=".7" opacity=".7"/>`;
// wax seal piece
const WAX=[['#F43F5E','#9F1239','#4C0519'],['#FDE68A','#D4A23A','#6E4A12'],['#FBCFE8','#DB2777','#831843'],['#C4B5FD','#7C3AED','#3B0764']];
function seal(x,y,r,i){const [l,m,d]=WAX[i];const id='wx'+i;let blob='';const n=14;for(let k=0;k<n;k++){const a=k/n*Math.PI*2,rr=r*(1+(k%2?.06:-.02)+Math.sin(k*2.3)*.03);blob+=(k?'L':'M')+f2(rr*Math.cos(a))+' '+f2(rr*Math.sin(a));}
  return `<g transform="translate(${x} ${y})" filter="url(#sh)"><defs><radialGradient id="${id}" cx=".38" cy=".32" r=".85"><stop offset="0" stop-color="${l}"/><stop offset=".5" stop-color="${m}"/><stop offset="1" stop-color="${d}"/></radialGradient></defs><path d="${blob}Z" fill="url(#${id})" stroke-linejoin="round" stroke="${d}" stroke-width="1"/><circle r="${r*.7}" fill="none" stroke="${d}" stroke-width="${r*.08}" opacity=".6"/><circle r="${r*.7}" fill="none" stroke="#fff" stroke-width="${r*.04}" opacity=".35" transform="translate(-.6 -.6)"/>
  ${rosette(r*.42,d)}<ellipse cx="${-r*.3}" cy="${-r*.42}" rx="${r*.25}" ry="${r*.1}" fill="#fff" opacity=".45" transform="rotate(-30 ${-r*.3} ${-r*.42})"/></g>`;}
function rosette(R,col){let g='';for(let i=0;i<5;i++)g+=`<path d="M0 0C${R*.5} ${-R*.2} ${R*.5} ${-R*.85} 0 ${-R}C${-R*.5} ${-R*.85} ${-R*.5} ${-R*.2} 0 0Z" fill="none" stroke="${col}" stroke-width="${f2(Math.max(.6,R*.1))}" transform="rotate(${i*72})" opacity=".8"/>`;return g+`<circle r="${R*.22}" fill="${col}" opacity=".8"/>`;}
// black lacquer die with gold pips; the centre pip is a tiny rose
function die(x,y,s,pts,rot){const r=s*.18;return `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#shD)"><rect x="${-s/2-2.5}" y="${-s/2-2.5}" width="${s+5}" height="${s+5}" rx="${r+2.5}" fill="url(#gold)"/><rect x="${-s/2}" y="${-s/2}" width="${s}" height="${s}" rx="${r}" fill="url(#lacq)"/><path d="M${-s*.34} ${-s*.42}Q0 ${-s*.5} ${s*.34} ${-s*.42}" stroke="#fff" stroke-width="${s*.04}" fill="none" opacity=".35" stroke-linecap="round"/>${pts.map(([a,b],i)=>{const px=(a-.5)*s,py=(b-.5)*s;return pts.length===3&&i===1?rose(px,py,s*.13):`<circle cx="${px}" cy="${py}" r="${s*.08}" fill="url(#gold)"/>`;}).join('')}</g>`;}
const P6=[[.28,.26],[.72,.26],[.28,.5],[.72,.5],[.28,.74],[.72,.74]],P3=[[.27,.27],[.5,.5],[.73,.73]];

// ---------- HOUSIE TICKET ----------
function ticket(){const rows=[[3,0,24,0,45,51,0,72,0],[0,15,0,33,0,58,64,0,88],[8,0,27,39,0,0,67,79,0]],st=new Set([3,24,51,15,58,64,27,79]);
  const cw=56,x0=40,y0=46,W=x0*2+9*cw,H=y0+3*cw+34;let o=frame(W,H,20,13);
  o+=goldLine(x0-6,y0-6,9*cw+12,3*cw+12,8);
  {let g='';for(let i=1;i<9;i++)g+=`M${x0+i*cw} ${y0}V${y0+3*cw}`;for(let i=1;i<3;i++)g+=`M${x0} ${y0+i*cw}H${x0+9*cw}`;o+=`<path d="${g}" stroke="#9A6B1F" stroke-width="1" opacity=".75"/>`;}
  rows.forEach((r,ri)=>r.forEach((n,ci)=>{const x=x0+ci*cw+cw/2,y=y0+ri*cw+cw/2;if(!n){o+=`<path d="M${x} ${y-4}L${x+4} ${y}L${x} ${y+4}L${x-4} ${y}Z" fill="#9A6B1F" opacity=".6"/>`;return;}
    if(st.has(n)){o+=rose(x,y-4,24,n,15,0);return;}
    o+=`<text x="${x}" y="${y+1}" dominant-baseline="central" text-anchor="middle" font-family="${FN}" font-weight="700" font-size="26" fill="url(#goldV)" style="font-variant-numeric:lining-nums">${n}</text>`;}));
  o+=leaf(W/2-26,14,18,200)+leaf(W/2+26,14,18,-20)+rose(W/2,13,13,'',0,10);
  return [svg(W,H,o),W,H];}

// ---------- BUSINESS ----------
function biz(){const S=640,cn=86,n=9,e=(S-2*cn)/n,I=13;let o=frame(S,S,22,13);
  const strips=['#E11D48','#E11D48','#D4A23A','#D4A23A','#DB2777','#DB2777','#7C3AED','#7C3AED','#0F766E','#0F766E','#F97316','#F97316'];const special=new Set([2,6]);let si=0;
  const tile=(x,y,w,h,side,i)=>{let g=`<rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="4" fill="url(#lacq)"/><rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="4" fill="none" stroke="url(#gold)" stroke-width="1.2"/>`;
    if(special.has(i)){g+=rose(x+w/2,y+h/2,Math.min(w,h)*.3,'',0,i*40);return g;}
    const col=strips[(si++)%strips.length],t=7;const r=side===0?[x+6,y+h-6-t,w-12,t]:side===1?[x+6,y+6,t,h-12]:side===2?[x+6,y+6,w-12,t]:[x+w-6-t,y+6,t,h-12];
    g+=`<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="2" fill="${col}"/><rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="2" fill="none" stroke="#E9C46A" stroke-width=".6"/>`;return g;};
  for(let i=0;i<n;i++)o+=tile(cn+i*e,I,e,cn-I,0,i);for(let i=0;i<n;i++)o+=tile(S-cn,cn+i*e,cn-I,e,1,i);for(let i=0;i<n;i++)o+=tile(cn+(n-1-i)*e,S-cn,e,cn-I,2,i);for(let i=0;i<n;i++)o+=tile(I,cn+(n-1-i)*e,cn-I,e,3,i);
  [[I,I],[S-cn,I],[S-cn,S-cn],[I,S-cn]].forEach(([x,y],i)=>{const w=cn-I;o+=`<rect x="${x+2}" y="${y+2}" width="${w-4}" height="${w-4}" rx="8" fill="url(#crim)"/><rect x="${x+2}" y="${y+2}" width="${w-4}" height="${w-4}" rx="8" fill="none" stroke="url(#gold)" stroke-width="2"/>`+seal(x+w/2,y+w/2,w*.26,i);});
  const cx=S/2,cy=S/2;o+=`<text x="${cx}" y="${cy-160}" text-anchor="middle" dominant-baseline="central" font-family="${FN}" font-weight="700" font-size="34" letter-spacing="8" fill="url(#goldV)">BUSINESS</text><path d="M${cx-120} ${cy-136}H${cx+120}" stroke="url(#gold)" stroke-width="1.4"/>`;
  // a gold-ringed medallion with a big rose and leaves
  o+=`<circle cx="${cx}" cy="${cy-4}" r="104" fill="url(#crim)" filter="url(#shD)"/><circle cx="${cx}" cy="${cy-4}" r="104" fill="none" stroke="url(#gold)" stroke-width="4"/><circle cx="${cx}" cy="${cy-4}" r="96" fill="none" stroke="#9A6B1F" stroke-width="1"/>`;
  
  o+=rose(cx,cy-18,84,'',0,8);
  o+=die(cx-44,cy+148,42,P6,-8)+die(cx+44,cy+148,42,P3,10);
  return [svg(S,S,o),S,S];}

// ---------- DRAW & GUESS ----------
function draw(){const W=560,H=660;let o=frame(W,H,22,13);
  const badge=(x,y,inn)=>`<g transform="translate(${x} ${y})" filter="url(#sh)"><circle r="28" fill="url(#gold)"/><circle r="23" fill="#14050A"/>${inn}</g>`;
  o+=badge(66,66,`<text dominant-baseline="central" text-anchor="middle" font-family="${FN}" font-weight="700" font-size="17" fill="#F6D77B">1/3</text>`);
  o+=badge(W-66,66,`<circle r="17" fill="none" stroke="#3B0A16" stroke-width="4"/><path d="M0 -17A17 17 0 1 1 -16 5.2" stroke="#E11D48" stroke-width="4" fill="none" stroke-linecap="round"/><text dominant-baseline="central" text-anchor="middle" font-family="${FN}" font-weight="700" font-size="15" fill="#F6D77B">45</text>`);
  o+=`<g filter="url(#sh)"><rect x="122" y="44" width="${W-244}" height="44" rx="22" fill="url(#gold)"/></g><rect x="125" y="47" width="${W-250}" height="38" rx="19" fill="#14050A"/><text x="${W/2}" y="67" dominant-baseline="central" text-anchor="middle" font-family="${FN}" font-weight="700" font-size="22" letter-spacing="8" fill="url(#goldV)">R O S _</text>`;
  const px=40,py=114,pw=W-80,ph=396;
  o+=`<g filter="url(#shD)"><rect x="${px-6}" y="${py-6}" width="${pw+12}" height="${ph+12}" rx="12" fill="url(#gold)"/></g><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="8" fill="url(#ivory)"/><rect x="${px+8}" y="${py+8}" width="${pw-16}" height="${ph-16}" rx="5" fill="none" stroke="#C9A96A" stroke-width="1"/>`;
  // drawing: a rose in crimson ink
  const X=W/2,Y=py+ph/2-50;o+=`<g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="4.5"><path d="M${X} ${Y+52}C${X-6} ${Y+110} ${X+8} ${Y+160} ${X-2} ${Y+210}" stroke="#B8862B"/><path d="M${X-2} ${Y+120}C${X-30} ${Y+96} ${X-62} ${Y+104} ${X-70} ${Y+122}C${X-46} ${Y+138} ${X-18} ${Y+134} ${X-2} ${Y+120}Z" stroke="#B8862B" fill="#F6E7B8" fill-opacity=".5"/><path d="M${X+2} ${Y+160}C${X+28} ${Y+138} ${X+60} ${Y+144} ${X+68} ${Y+160}C${X+44} ${Y+176} ${X+18} ${Y+174} ${X+2} ${Y+160}Z" stroke="#B8862B" fill="#F6E7B8" fill-opacity=".5"/><g stroke="#9F1239" fill="#FECDD3" fill-opacity=".55"><path d="M${X-52} ${Y-18}C${X-54} ${Y+30} ${X-22} ${Y+54} ${X} ${Y+54}C${X+22} ${Y+54} ${X+54} ${Y+30} ${X+52} ${Y-18}C${X+36} ${Y-4} ${X+16} ${Y-2} ${X} ${Y-8}C${X-16} ${Y-2} ${X-36} ${Y-4} ${X-52} ${Y-18}Z"/><path d="M${X-30} ${Y-10}C${X-40} ${Y-40} ${X-20} ${Y-62} ${X+2} ${Y-58}C${X+28} ${Y-54} ${X+40} ${Y-30} ${X+30} ${Y-10}C${X+16} ${Y-2} ${X-16} ${Y-2} ${X-30} ${Y-10}Z"/></g><path d="M${X+4} ${Y-44}C${X-14} ${Y-44} ${X-16} ${Y-20} ${X+2} ${Y-20}C${X+16} ${Y-20} ${X+16} ${Y-36} ${X+4} ${Y-36}" stroke="#9F1239"/><path d="M${X-36} ${Y+20}C${X-14} ${Y+34} ${X+14} ${Y+34} ${X+36} ${Y+20}" stroke="#9F1239"/></g>`;
  o+=rose(px+30,py+ph-28,14,'',0,20)+rose(px+pw-30,py+28,12,'',0,50);
  const ty=H-80;o+=`<g filter="url(#sh)"><rect x="30" y="${ty-34}" width="${W-60}" height="68" rx="34" fill="url(#gold)"/></g><rect x="33" y="${ty-31}" width="${W-66}" height="62" rx="31" fill="#14050A"/>`;
  ['#9F1239','#E11D48','#D4A23A','#4C0519','#F3E7D3','#0A0A0A'].forEach((c,i)=>{const x=74+i*36;o+=`<g transform="translate(${x} ${ty})"><circle r="13" fill="url(#gold)"/><circle r="10.5" fill="${c}"/><ellipse cx="-3" cy="-4" rx="4" ry="2" fill="#fff" opacity=".4"/></g>`;});o+=`<circle cx="74" cy="${ty}" r="16.5" fill="none" stroke="#F6D77B" stroke-width="1.8"/>`;
  const tool=(x,ic,on)=>`<g transform="translate(${x} ${ty})"><circle r="19" fill="${on?'url(#gold)':'#2A0A12'}" stroke="url(#gold)" stroke-width="1.6"/><g stroke="${on?'#14050A':'#F6D77B'}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round">${ic}</g></g>`;
  o+=tool(W-212,'<path d="M-7 7L5-5M3-7L7-3L-1 5Z"/><path d="M-9 9Q-8 5-6 6"/>',true)+tool(W-164,'<path d="M-6-2L1-9L8-2L1 5Z"/><path d="M8 2Q10 6 8 7Q6 6 8 2Z"/>',false)+tool(W-116,'<path d="M-7 3L1-5L7 1L-1 9H-5Z"/>',false)+tool(W-68,'<path d="M-6-3A7 7 0 1 1-5 5"/><path d="M-9-7L-6-3L-2-6"/>',false);
  return [svg(W,H,o),W,H];}

// ---------- HOME RUN ----------
function ludo(){const S=600,c=S/15,pad=38,W=S+pad*2,H=S+pad*2+104;let o=frame(W,H,24,13);
  o+=`<g transform="translate(${pad} ${pad})"><rect x="-4" y="-4" width="${S+8}" height="${S+8}" fill="url(#gold)"/><rect width="${S}" height="${S}" fill="#1A0710"/><rect width="${S}" height="${S}" fill="url(#damask)"/>`;
  const yard=(gx,gy,i)=>{const X=gx*c,Y=gy*c,w=6*c,[l,m,d]=WAX[i];let g=`<rect x="${X}" y="${Y}" width="${w}" height="${w}" fill="${d}"/><rect x="${X}" y="${Y}" width="${w}" height="${w}" fill="url(#damask)" opacity=".6"/>`;
    g+=`<rect x="${X+c*.75}" y="${Y+c*.75}" width="${w-c*1.5}" height="${w-c*1.5}" rx="${c*.4}" fill="#0E0408"/>`+goldLine(X+c*.75,Y+c*.75,w-c*1.5,w-c*1.5,c*.4);
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{const px=X+w/2+a*1.05*c,py=Y+w/2+b*1.05*c;g+=`<circle cx="${px}" cy="${py}" r="${c*.5}" fill="none" stroke="#9A6B1F" stroke-width="1.4"/><circle cx="${px}" cy="${py}" r="${c*.42}" fill="${d}" opacity=".7"/>`;});
    g+=leaf(X+10,Y+10,16,45)+leaf(X+w-10,Y+w-10,16,225);return g;};
  o+=yard(0,0,0)+yard(9,0,1)+yard(9,9,2)+yard(0,9,3);
  const home={};for(let i=1;i<6;i++){home[`7,${i}`]=0;home[`${i},7`]=1;home[`7,${14-i}`]=2;home[`${14-i},7`]=3;}
  const start={'6,1':0,'1,8':1,'8,13':2,'13,6':3},safe=new Set(['8,2','2,6','6,12','12,8']);
  for(let r=0;r<15;r++)for(let q=0;q<15;q++){const inArm=(r>=6&&r<=8)||(q>=6&&q<=8),inYard=(r<6||r>8)&&(q<6||q>8),ctr=r>=6&&r<=8&&q>=6&&q<=8;if(!inArm||inYard||ctr)continue;
    const k=`${r},${q}`,x=q*c,y=r*c;const ci=home[k]!==undefined?home[k]:start[k];
    o+=`<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="#24090F"/>`;
    if(ci!==undefined)o+=`<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="${WAX[ci][1]}"/><rect x="${x}" y="${y}" width="${c}" height="${c/2}" fill="#fff" opacity=".12"/>`;
    if(safe.has(k))o+=rose(x+c/2,y+c/2,c*.4,'',0,r*20+q);
    if(start[k]!==undefined)o+=`<path d="M${x+c*.28} ${y+c/2}H${x+c*.72}M${x+c*.56} ${y+c*.34}L${x+c*.72} ${y+c/2}L${x+c*.56} ${y+c*.66}" stroke="#FFF3C4" stroke-width="2.6" fill="none" stroke-linecap="round" transform="rotate(${[0,90,180,270][start[k]]} ${x+c/2} ${y+c/2})"/>`;}
  {let g='';const a=6*c,b=9*c,E=15*c;for(let i=6;i<=9;i++)g+=`M${i*c} 0V${a}M${i*c} ${b}V${E}M0 ${i*c}H${a}M${b} ${i*c}H${E}`;for(let i=0;i<=6;i++)g+=`M${a} ${i*c}H${b}M${a} ${(i+9)*c}H${b}M${i*c} ${a}V${b}M${(i+9)*c} ${a}V${b}`;o+=`<path d="${g}" stroke="#9A6B1F" stroke-width="1.1" fill="none"/>`;}
  const a=6*c,b=9*c,m=7.5*c;[[a,a,b,a,1],[b,a,b,b,2],[b,b,a,b,3],[a,b,a,a,0]].forEach(([x1,y1,x2,y2,i])=>o+=`<path d="M${x1} ${y1}L${x2} ${y2}L${m} ${m}Z" fill="${WAX[i][1]}" stroke="#E9C46A" stroke-width="1"/>`);
  o+=`<circle cx="${m}" cy="${m}" r="${c*.95}" fill="#14050A" stroke="url(#gold)" stroke-width="2.5"/>`+rose(m,m,c*.78,'',0,15);
  const cupP=(gx,gy,i,list)=>list.forEach(([p,q])=>o+=seal(gx*c+3*c+p*1.05*c,gy*c+3*c+q*1.05*c,c*.42,i));
  cupP(0,0,0,[[-1,-1],[1,1]]);cupP(9,0,1,[[1,-1],[-1,1]]);cupP(9,9,2,[[-1,-1],[1,-1]]);cupP(0,9,3,[[-1,1],[1,1]]);
  o+=seal(3.5*c,6.5*c,c*.4,0)+seal(6.5*c,3.5*c,c*.4,1)+seal(12.5*c,8.5*c,c*.4,2)+seal(7.5*c,12.5*c,c*.4,3)+seal(4.5*c,8.5*c,c*.4,0);
  o+=`</g>`;
  const ty=pad+S+60;o+=`<g filter="url(#sh)"><rect x="${W/2-150}" y="${ty-40}" width="300" height="80" rx="40" fill="url(#gold)"/></g><rect x="${W/2-146}" y="${ty-36}" width="292" height="72" rx="36" fill="url(#crim)"/>`+die(W/2-55,ty,54,P6,-8)+die(W/2+55,ty,54,P3,9);
  return [svg(W,H,o),W,H];}


// ---------- WINNER CARD (Full Housie) ----------
function win(){const W=420,H=640;let o='<rect width="'+W+'" height="'+H+'" fill="#050003"/><rect width="'+W+'" height="'+H+'" fill="url(#damask)" opacity=".5"/>';
  // falling dark red petals behind
  const petal=(x,y,s,rot,op)=>'<path transform="translate('+x+' '+y+') rotate('+rot+')" d="M0 '+(-s)+'C'+(s*.8)+' '+(-s*.6)+' '+(s*.7)+' '+(s*.6)+' 0 '+s+'C'+(-s*.5)+' '+(s*.3)+' '+(-s*.7)+' '+(-s*.6)+' 0 '+(-s)+'Z" fill="url(#budL)" opacity="'+op+'"/>';
  [[40,70,9,20,.7],[380,120,8,-40,.6],[70,560,10,60,.6],[360,590,9,-10,.7],[30,330,7,80,.5],[395,380,8,120,.55],[210,20,7,30,.5]].forEach(a=>o+=petal(...a));
  const cx=W/2,x0=34,y0=70,w=W-68,h=H-120;
  // outer ring in dark crimson + gold frame
  o+='<g filter="url(#shD)"><rect x="'+(x0-6)+'" y="'+(y0-6)+'" width="'+(w+12)+'" height="'+(h+12)+'" rx="26" fill="#5B0A1C"/></g><rect x="'+(x0-2)+'" y="'+(y0-2)+'" width="'+(w+4)+'" height="'+(h+4)+'" rx="23" fill="url(#gold)"/>';
  o+='<rect x="'+(x0+5)+'" y="'+(y0+5)+'" width="'+(w-10)+'" height="'+(h-10)+'" rx="18" fill="url(#winBg)"/><rect x="'+(x0+5)+'" y="'+(y0+5)+'" width="'+(w-10)+'" height="'+(h-10)+'" rx="18" fill="url(#damask)" opacity=".55"/>';
  o+='<rect x="'+(x0+12)+'" y="'+(y0+12)+'" width="'+(w-24)+'" height="'+(h-24)+'" rx="13" fill="none" stroke="#9A6B1F" stroke-width="1"/>';
  // soft rays
  let rays='';for(let i=0;i<24;i++){const a=i*15*Math.PI/180;rays+='M'+cx+' '+(y0+120)+'L'+(cx+400*Math.cos(a-.05)).toFixed(1)+' '+(y0+120+400*Math.sin(a-.05)).toFixed(1)+'L'+(cx+400*Math.cos(a+.05)).toFixed(1)+' '+(y0+120+400*Math.sin(a+.05)).toFixed(1)+'Z';}
  o+='<clipPath id="wc"><rect x="'+(x0+5)+'" y="'+(y0+5)+'" width="'+(w-10)+'" height="'+(h-10)+'" rx="18"/></clipPath><g clip-path="url(#wc)"><path d="'+rays+'" fill="#F6D77B" opacity=".07"/></g>';
  // close button
  o+='<circle cx="'+(x0+w-26)+'" cy="'+(y0+26)+'" r="15" fill="#14050A" stroke="#E9C46A" stroke-width="1.2"/><path d="M'+(x0+w-31)+' '+(y0+21)+'L'+(x0+w-21)+' '+(y0+31)+'M'+(x0+w-21)+' '+(y0+21)+'L'+(x0+w-31)+' '+(y0+31)+'" stroke="#fff" stroke-width="2" stroke-linecap="round"/>';
  // corner rosebuds
  o+=rose(x0+30,y0+h-34,20,'',0)+rose(x0+w-30,y0+h-34,20,'',0)+leaf(x0+46,y0+h-24,16,-20)+leaf(x0+w-46,y0+h-24,16,200);
  // crown with a rose glow
  o+='<circle cx="'+cx+'" cy="'+(y0+108)+'" r="70" fill="url(#crownGlow)"/>';
  const cy=y0+110;o+='<g transform="translate('+cx+' '+cy+')" filter="url(#sh)"><path d="M-46 22L-52 -22L-24 2L0 -34L24 2L52 -22L46 22Z" fill="url(#gold)" stroke="#6E4A12" stroke-width="1.2"/><rect x="-48" y="20" width="96" height="14" rx="4" fill="url(#goldV)" stroke="#6E4A12" stroke-width="1"/><circle cx="0" cy="-36" r="6" fill="url(#gold)"/><circle cx="-52" cy="-24" r="5" fill="url(#gold)"/><circle cx="52" cy="-24" r="5" fill="url(#gold)"/></g>';
  o+=rose(cx,cy+4,16,'',0)+'<circle cx="'+(cx-28)+'" cy="'+(cy+27)+'" r="4" fill="#991B1B"/><circle cx="'+(cx+28)+'" cy="'+(cy+27)+'" r="4" fill="#991B1B"/>';
  // title
  o+='<text x="'+cx+'" y="'+(y0+190)+'" text-anchor="middle" dominant-baseline="central" font-family="'+FN+'" font-weight="700" font-size="27" letter-spacing="1.5" fill="url(#goldV)" stroke="#2A0306" stroke-width="3" paint-order="stroke">CONGRATULATIONS!</text>';
  // winner plate
  const py=y0+226;o+='<rect x="'+(x0+26)+'" y="'+py+'" width="'+(w-52)+'" height="66" rx="14" fill="#14050A" stroke="#E9C46A" stroke-width="1.2" opacity=".95"/>';
  o+='<circle cx="'+(x0+62)+'" cy="'+(py+33)+'" r="22" fill="url(#gold)"/><circle cx="'+(x0+62)+'" cy="'+(py+33)+'" r="19" fill="#7F1D1D"/><text x="'+(x0+62)+'" y="'+(py+34)+'" text-anchor="middle" dominant-baseline="central" font-family="'+FN+'" font-weight="700" font-size="18" fill="#FFF3C4">R</text>';
  o+='<text x="'+(x0+96)+'" y="'+(py+24)+'" dominant-baseline="central" font-family="Segoe UI, sans-serif" font-weight="700" font-size="18" fill="#FFF3C4">Ravi</text><text x="'+(x0+96)+'" y="'+(py+46)+'" dominant-baseline="central" font-family="Segoe UI, sans-serif" font-size="13" fill="#E9C46A">Full Housie</text>';
  o+='<rect x="'+(x0+w-118)+'" y="'+(py+19)+'" width="80" height="28" rx="14" fill="url(#gold)"/><text x="'+(x0+w-78)+'" y="'+(py+33.5)+'" text-anchor="middle" dominant-baseline="central" font-family="Segoe UI, sans-serif" font-weight="800" font-size="15" fill="#2A0306">₹250</text>';
  // mini pattern ticket
  const tx=x0+60,ty=py+92,cw2=(w-120)/9,ch=22;o+='<rect x="'+(tx-6)+'" y="'+(ty-6)+'" width="'+(w-108)+'" height="'+(3*ch+12)+'" rx="8" fill="#14050A" stroke="url(#gold)" stroke-width="1.4"/>';
  for(let r=0;r<3;r++)for(let q=0;q<9;q++){const on=(q+r*2)%9<5;o+='<rect x="'+(tx+q*cw2+2)+'" y="'+(ty+r*ch+2)+'" width="'+(cw2-4)+'" height="'+(ch-4)+'" rx="3" fill="'+(on?'#991B1B':'#24090F')+'" stroke="'+(on?'#E9C46A':'#3A0E1A')+'" stroke-width=".8"/>';}
  o+='<text x="'+cx+'" y="'+(ty+3*ch+24)+'" text-anchor="middle" font-family="Segoe UI, sans-serif" font-size="13" fill="#E9C46A">Full Housie</text>';
  // FULL HOUSIE ribbon over the top edge
  o+='<g filter="url(#sh)"><path d="M'+(cx-110)+' '+(y0-14)+'H'+(cx+110)+'L'+(cx+98)+' '+(y0+6)+'L'+(cx+110)+' '+(y0+26)+'H'+(cx-110)+'L'+(cx-98)+' '+(y0+6)+'Z" fill="url(#goldV)"/></g><text x="'+cx+'" y="'+(y0+6.5)+'" text-anchor="middle" dominant-baseline="central" font-family="'+FN+'" font-weight="700" font-size="15" letter-spacing="2" fill="#2A0306">★ FULL HOUSIE ★</text>';
  return [svg(W,H,o),W,H];}

for(const [name,fn] of [['ticket',ticket],['ludo',ludo],['draw',draw],['biz',biz],['win',win]]){const [x,W,H]=fn();const html=path.join(OUT,name+'.html');const k=2;
  fs.writeFileSync(html,`<html><body style="margin:0;background:transparent">${x.replace('<svg ',`<svg width="${W*k}" height="${H*k}" `)}</body></html>`);
  execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+Math.round(W*k)+','+Math.round(H*k),'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');
