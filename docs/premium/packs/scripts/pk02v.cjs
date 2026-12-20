const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const OUT=path.join(__dirname,'pk02v');
const UP='M-11 0C-8-3.5-5-6-2.5-5C-1.2-4.6-.4-4 0-3.4C.4-4 1.2-4.6 2.5-5C5-6 8-3.5 11 0C7-.6 3-1 0-.2C-3-1-7-.6-11 0Z';
const LO='M-10.5 .8C-7 .5-3 .6 0 1C3 .6 7 .5 10.5 .8C7.6 5.6 3.8 7.4 0 7.4C-3.8 7.4-7.6 5.6-10.5 .8Z';
const LIPS='M-11 0C-8-3.5-5-6-2.5-5C-1.2-4.6-.4-4 0-3.4C.4-4 1.2-4.6 2.5-5C5-6 8-3.5 11 0C7.6 5.6 3.8 7.4 0 7.4C-3.8 7.4-7.6 5.6-11 0Z';
let seed=7;const rnd=()=>{seed=(seed*9301+49297)%233280;return seed/233280;};
// matte lipstick kiss print, centred on (x,y), width ~22*s/22
function kiss(x,y,s,col='#D0104C',rot=null,op=1,cre=.38){const k=s/22,r=rot===null?(rnd()*24-12):rot;
  let cr='';[-7.5,-5,-2.6,2.6,5,7.5].forEach(a=>{cr+=`M${a} ${-3.4+Math.abs(a)*.12}L${a*.96} ${-1.1}M${a*.98} ${1.8}L${a*.9} ${5.6-Math.abs(a)*.25}`;});
  return `<g transform="translate(${x} ${y-1*k}) rotate(${r.toFixed(1)}) scale(${k})" opacity="${op}">${cre<.2?`<path d="${LIPS}" fill="${col}"/>`:`<path d="${UP}" fill="${col}"/><path d="${LO}" fill="${col}"/>`}<path d="${cr}" stroke="#FFFFFF" stroke-width=".5" opacity="${cre}" fill="none" stroke-linecap="round"/>${cre<.2?`<path d="M-7-2.6C-5-4.2-3-4.2-1.8-3.4" stroke="#fff" stroke-width="1" opacity=".45" fill="none" stroke-linecap="round"/>`:`<path d="M-6 3.6C-3 4.8 1 4.9 5 3.8" stroke="#FFFFFF" stroke-width=".7" opacity=".22" fill="none"/>`}</g>`;}
const scallopRect=(x,y,w,h,rad)=>{let d=`M${x+rad} ${y}`;const n=Math.round((w-2*rad)/(rad*2));const sw=(w-2*rad)/n;
  for(let i=0;i<n;i++)d+=`a${sw/2} ${rad*.9} 0 0 1 ${sw} 0`;d+=`a${rad} ${rad} 0 0 1 ${rad} ${rad}`;const m=Math.round((h-2*rad)/(rad*2)),sh=(h-2*rad)/m;
  for(let i=0;i<m;i++)d+=`a${rad*.9} ${sh/2} 0 0 1 0 ${sh}`;d+=`a${rad} ${rad} 0 0 1 -${rad} ${rad}`;for(let i=0;i<n;i++)d+=`a${sw/2} ${rad*.9} 0 0 1 -${sw} 0`;
  d+=`a${rad} ${rad} 0 0 1 -${rad} -${rad}`;for(let i=0;i<m;i++)d+=`a${rad*.9} ${sh/2} 0 0 1 0 -${sh}`;return d+`a${rad} ${rad} 0 0 1 ${rad} -${rad}Z`;};
const DEFS=`<linearGradient id="paper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF8FA"/><stop offset="1" stop-color="#FFE6EE"/></linearGradient>
<linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1EA"/><stop offset=".3" stop-color="#F3C2B0"/><stop offset=".55" stop-color="#B97A80"/><stop offset=".8" stop-color="#F8D3C6"/><stop offset="1" stop-color="#C48A8E"/></linearGradient>
<radialGradient id="seal" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#F2546F"/><stop offset=".6" stop-color="#B0102F"/><stop offset="1" stop-color="#6E0618"/></radialGradient>
<linearGradient id="env" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F9CEDC"/><stop offset="1" stop-color="#F1A3BD"/></linearGradient>
<linearGradient id="mirror" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFD9E5"/><stop offset=".45" stop-color="#F7B2C8"/><stop offset=".75" stop-color="#E98AAC"/><stop offset="1" stop-color="#C9608A"/></linearGradient>
<radialGradient id="bulb" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#FFF3D6"/><stop offset="1" stop-color="#F4C98A"/></radialGradient>
<radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFE7B0" stop-opacity=".8"/><stop offset="1" stop-color="#FFE7B0" stop-opacity="0"/></radialGradient>
<linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.6" flood-color="#7A1F3D" flood-opacity=".35"/></filter>
<radialGradient id="berry" cx=".5" cy=".42" r=".78"><stop offset="0" stop-color="#7A1050"/><stop offset=".55" stop-color="#3E0729"/><stop offset="1" stop-color="#160210"/></radialGradient><filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .16 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<linearGradient id="satin" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity=".10"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="tileW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A1428"/><stop offset="1" stop-color="#1C0812"/></linearGradient><linearGradient id="yardG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient><linearGradient id="blush" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3EC"/><stop offset="1" stop-color="#F9C2D4"/></linearGradient>
<radialGradient id="safeM" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="#FF8DB5"/><stop offset=".5" stop-color="#D81B60"/><stop offset="1" stop-color="#6E0A38"/></radialGradient><radialGradient id="safeH" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FF5C93" stop-opacity=".55"/><stop offset="1" stop-color="#FF5C93" stop-opacity="0"/></radialGradient><radialGradient id="safeT" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#9C1F5E"/><stop offset="1" stop-color="#4A0830"/></radialGradient><linearGradient id="cellSh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient><radialGradient id="safeG" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#FFC1D4"/><stop offset="1" stop-color="#F06292"/></radialGradient>
<pattern id="hearts" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M14 18C9 14 8 11 10 9.4C11.6 8.2 13.2 8.9 14 10.2C14.8 8.9 16.4 8.2 18 9.4C20 11 19 14 14 18Z" fill="#F48FB1" opacity=".16"/></pattern>
<filter id="tsh"><feDropShadow dx="0" dy=".8" stdDeviation=".5" flood-color="#5C0A22" flood-opacity=".7"/></filter>`;
const seal=(x,y,r,inner='')=>`<g filter="url(#sh)"><path d="${(()=>{let d='';for(let i=0;i<18;i++){const a=i/18*Math.PI*2,rr=r*(i%2?.92:1.04);d+=(i?'L':'M')+(x+rr*Math.cos(a)).toFixed(1)+' '+(y+rr*Math.sin(a)).toFixed(1);}return d+'Z';})()}" fill="url(#seal)"/><circle cx="${x}" cy="${y}" r="${r*.72}" fill="none" stroke="#7E0A20" stroke-width="${r*.08}" opacity=".7"/></g>${inner}`;
const svg=(W,H,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${DEFS}</defs>${body}</svg>`;

// ---------- HOUSIE TICKET: a love letter with lipstick kisses ----------
function ticket(){const rows=[[3,0,24,0,45,51,0,72,0],[0,15,0,33,0,58,64,0,88],[8,0,27,39,0,0,67,79,0]],st=new Set([3,24,51,15,58,64,27,79]);
  const cw=56,x0=34,y0=40,W=x0*2+9*cw,H=y0+3*cw+30;
  let o=`<g filter="url(#sh)"><rect x="4" y="8" width="${W-8}" height="${H-12}" rx="20" fill="url(#rg)"/></g><rect x="10" y="14" width="${W-20}" height="${H-24}" rx="15" fill="url(#berry)"/><rect x="10" y="14" width="${W-20}" height="${H-24}" rx="15" fill="url(#satin)"/><rect x="10" y="14" width="${W-20}" height="${H-24}" rx="15" fill="#000" filter="url(#grain)"/><rect x="17" y="21" width="${W-34}" height="${H-38}" rx="10" fill="none" stroke="url(#rg)" stroke-width=".9" opacity=".8"/>`;
  o+=kiss(74,H-44,64,'#FF4F86',-18,.1,.0)+kiss(W-84,52,56,'#FF4F86',14,.1,.0);
  [1,2].forEach(i=>o+=`<path d="M${x0+6} ${y0+i*cw}H${x0+9*cw-6}" stroke="url(#rg)" stroke-width=".7" opacity=".45"/>`);
  rows.forEach((r,ri)=>r.forEach((n,ci)=>{const x=x0+ci*cw+cw/2,y=y0+ri*cw+cw/2;if(!n){o+=`<circle cx="${x}" cy="${y}" r="1.8" fill="#F48FB1" opacity=".45"/>`;return;}
    if(st.has(n)){o+=`<ellipse cx="${x}" cy="${y}" rx="24" ry="16" fill="#FF4F86" opacity=".18"/>`+kiss(x,y,52,'#FF2E6E',rnd()*12-6,1,.14)+`<text x="${x}" y="${y+1}" dominant-baseline="central" text-anchor="middle" font-family="Cambria, Times New Roman" font-weight="700" font-size="19" fill="#FFFFFF" filter="url(#tsh)">${n}</text>`;return;}
    o+=`<text x="${x}" y="${y}" dominant-baseline="central" text-anchor="middle" font-family="Cambria, Times New Roman" font-style="italic" font-weight="700" font-size="25" fill="#FFD6E3">${n}</text>`;}));
  o+=seal(W/2,14,15,`<g transform="translate(${W/2} 14) scale(.62)"><path d="${LIPS}" fill="#FFC2D1" opacity=".85"/></g>`);
  return [svg(W,H,o),W,H];}

// ---------- HOME RUN: blush board, rounded tiles, lips tokens ----------
const CS=['#C8102E','#0F9D8F','#7E22CE','#F97316'];
function token(x,y,c,s=1){return `<g filter="url(#sh)" transform="translate(${x} ${y}) scale(${1.62*s})"><path d="${LIPS}" fill="#FFFFFF" transform="scale(1.18)"/><path d="${LIPS}" fill="${c}"/><path d="M-9.6 .5C-6 1.6-3 1.9 0 1.5C3 1.9 6 1.6 9.6 .5" stroke="#000" stroke-opacity=".28" stroke-width=".8" fill="none"/><path d="M-6-2.6C-4-4.4-2-4.2-.8-3.2" stroke="#fff" stroke-width="1.2" opacity=".7" fill="none" stroke-linecap="round"/><ellipse cx="2.5" cy="4.2" rx="3" ry="1.1" fill="#fff" opacity=".45"/></g>`;}
function die(x,y,s,pts,rot){return `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse cx="0" cy="${s/2+2}" rx="${s*.45}" ry="${s*.07}" fill="#000" opacity=".45"/><rect x="${-s/2}" y="${-s/2}" width="${s}" height="${s}" rx="${s*.22}" fill="#2A0A1C" stroke="url(#rg)" stroke-width="${s*.05}"/>${pts.map(([a,b])=>{const px=(a-.5)*s,py=(b-.5)*s;return kiss(px,py,s*.27,'#F0457E',0,1,.0)+`<ellipse cx="${px-s*.05}" cy="${py-s*.035}" rx="${s*.035}" ry="${s*.016}" transform="rotate(-20 ${px-s*.05} ${py-s*.035})" fill="#fff" opacity=".75"/>`;}).join('')}</g>`;}
function ludo(){const S=600,c=S/15,pad=36,W=S+pad*2,H=S+pad*2+104;let o=`<g filter="url(#sh)"><rect x="2" y="2" width="${W-4}" height="${H-4}" rx="26" fill="url(#rg)"/></g><rect x="9" y="9" width="${W-18}" height="${H-18}" rx="20" fill="url(#berry)"/><rect x="9" y="9" width="${W-18}" height="${H-18}" rx="20" fill="url(#satin)"/><rect x="9" y="9" width="${W-18}" height="${H-18}" rx="20" fill="#000" filter="url(#grain)"/>`;
  o+=`<g transform="translate(${pad} ${pad})"><rect x="-6" y="-6" width="${S+12}" height="${S+12}" rx="26" fill="#12010A" stroke="url(#rg)" stroke-width="3"/>`;
  const yard=(gx,gy,col)=>{const x=gx*c,y=gy*c;let g=`<rect x="${x+4}" y="${y+4}" width="${6*c-8}" height="${6*c-8}" rx="26" fill="${col}"/><rect x="${x+4}" y="${y+4}" width="${6*c-8}" height="${6*c-8}" rx="26" fill="url(#yardG)"/><rect x="${x+4}" y="${y+4}" width="${6*c-8}" height="${6*c-8}" rx="26" fill="none" stroke="url(#rg)" stroke-width="2"/><rect x="${x+c*.9}" y="${y+c*.9}" width="${4.2*c}" height="${4.2*c}" rx="18" fill="#1A0410" stroke="url(#rg)" stroke-width="2"/><rect x="${x+c*.9+5}" y="${y+c*.9+5}" width="${4.2*c-10}" height="${4.2*c-10}" rx="13" fill="none" stroke="#F3C2B0" stroke-width=".6" opacity=".35"/>`;
    [[2,2],[4,2],[2,4],[4,4]].forEach(([a,b])=>g+=`<circle cx="${x+a*c}" cy="${y+b*c+1}" r="${c*.66}" fill="${col}" opacity=".32"/><circle cx="${x+a*c}" cy="${y+b*c}" r="${c*.66}" fill="none" stroke="${col}" stroke-width="1.4" opacity=".35"/>`);return g;};
  o+=yard(0,0,CS[0])+yard(9,0,CS[1])+yard(9,9,CS[2])+yard(0,9,CS[3]);
  const home={};for(let i=1;i<6;i++){home[`7,${i}`]=0;home[`${i},7`]=1;home[`7,${14-i}`]=2;home[`${14-i},7`]=3;}
  const start={'6,1':0,'1,8':1,'8,13':2,'13,6':3},safe=new Set(['8,2','2,6','6,12','12,8']);
  for(let r=0;r<15;r++)for(let q=0;q<15;q++){const inArm=(r>=6&&r<=8)||(q>=6&&q<=8),inYard=(r<6||r>8)&&(q<6||q>8),ctr=r>=6&&r<=8&&q>=6&&q<=8;if(!inArm||inYard||ctr)continue;
    const k=`${r},${q}`,x=q*c,y=r*c;let f='url(#tileW)';if(home[k]!==undefined)f=CS[home[k]];if(start[k]!==undefined)f=CS[start[k]];if(safe.has(k))f='url(#safeT)';
    o+=`<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="${f}"/>`;
    if(f!=='url(#tileW)'&&!safe.has(k))o+=`<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="url(#cellSh)"/>`;
    if(safe.has(k)){const mx=x+c/2,my=y+c/2+1,kk=c*.8/22;o+=`<g transform="translate(${mx} ${my}) scale(${kk})"><path d="${LIPS}" fill="#F0457E"/><path d="${LIPS}" fill="none" stroke="url(#rg)" stroke-width="1.6"/><ellipse cx="-4" cy="-2.6" rx="2.6" ry="1" fill="#fff" opacity=".6"/></g>`;}
    if(start[k]!==undefined)o+=`<path d="M${x+c*.3} ${y+c/2}h${c*.4}m-${c*.15}-${c*.15}l${c*.15} ${c*.15}l-${c*.15} ${c*.15}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${[0,90,180,270][start[k]]} ${x+c/2} ${y+c/2})"/>`;}
  {let g='';const a=6*c,b=9*c,E=15*c;for(let i=6;i<=9;i++)g+=`M${i*c} 0V${a}M${i*c} ${b}V${E}M0 ${i*c}H${a}M${b} ${i*c}H${E}`;for(let i=0;i<=6;i++)g+=`M${a} ${i*c}H${b}M${a} ${(i+9)*c}H${b}M${i*c} ${a}V${b}M${(i+9)*c} ${a}V${b}`;o+=`<path d="${g}" stroke="url(#rg)" stroke-width="1.2" fill="none" opacity=".85"/>`;}
  // centre: four-colour rosette with a glossy kiss
  const cx=7.5*c,cy=7.5*c;[0,1,2,3].forEach(i=>{const a0=[180,270,0,90][i];o+=`<path d="M${cx} ${cy}L${cx+1.5*c*Math.cos(a0*Math.PI/180)*1.41} ${cy+1.5*c*Math.sin(a0*Math.PI/180)*1.41}A${2.1*c} ${2.1*c} 0 0 1 ${cx+2.1*c*Math.cos((a0+90)*Math.PI/180)} ${cy+2.1*c*Math.sin((a0+90)*Math.PI/180)}Z" fill="${CS[i]}" opacity="0"/>`;});
  [[CS[0],180],[CS[1],270],[CS[2],0],[CS[3],90]].forEach(([col,a])=>{o+=`<path d="M${cx} ${cy}m0 0l${(1.5*c*Math.cos((a-45)*Math.PI/180)*1.414).toFixed(1)} ${(1.5*c*Math.sin((a-45)*Math.PI/180)*1.414).toFixed(1)}A${1.5*c*1.414} ${1.5*c*1.414} 0 0 1 ${(cx+1.5*c*1.414*Math.cos((a+45)*Math.PI/180)).toFixed(1)} ${(cy+1.5*c*1.414*Math.sin((a+45)*Math.PI/180)).toFixed(1)}Z" fill="${col}"/>`;});
  o+=`<circle cx="${cx}" cy="${cy}" r="${c*1.05}" fill="#3A0420" stroke="url(#rg)" stroke-width="3" filter="url(#sh)"/>`+token(cx,cy,'#E11D74',1);
  // clip the rosette to the centre square
  o=o.replace(/<path d="M[^"]*A[^"]*Z" fill="#(C8102E|0F9D8F|7E22CE|F97316)"\/>/g,m=>`<g clip-path="url(#ctr)">${m}</g>`);
  o=`<clipPath id="ctr"><rect x="${pad+6*c}" y="${pad+6*c}" width="${3*c}" height="${3*c}" rx="6"/></clipPath>`.replace(/x="(\d+\.?\d*)"/,(m,v)=>`x="${6*c}"`).replace(/y="(\d+\.?\d*)"/,(m,v)=>`y="${6*c}"`)+o;
  // tokens
  [[0,2,2],[0,4,2],[1,11,2],[2,11,11],[2,13,11],[3,2,11],[3,4,11],[3,2,13]].forEach(([p,a,b])=>o+=token(a*c,b*c,CS[p]));
  [[0,6.5,2.5],[0,6.5,5.5],[1,8.5,6.5],[1,2.5,7.5],[2,12.5,6.5],[3,7.5,12.5],[3,8.5,9.5]].forEach(([p,b,a])=>o+=token(a*c,b*c,CS[p]));
  o+=`</g>`;
  // dice on a ribbon tray
  const ty=pad+S+62;o+=`<rect x="${W/2-150}" y="${ty-42}" width="300" height="84" rx="42" fill="url(#tileW)" stroke="url(#rg)" stroke-width="2.5"/>`+die(W/2-55,ty,58,[[.25,.25],[.75,.25],[.25,.5],[.75,.5],[.25,.75],[.75,.75]],-8)+die(W/2+55,ty,58,[[.25,.25],[.5,.5],[.75,.75]],10);
  return [svg(W,H,o),W,H];}

// ---------- DRAW & GUESS: love letter in an envelope, lipstick colour picks ----------
function lipstick(x,y,col,sel){return `<g transform="translate(${x} ${y+3}) scale(.95)" filter="url(#sh)">${sel?`<ellipse cx="0" cy="5" rx="14" ry="21" fill="none" stroke="#FFD6E3" stroke-width="2"/>`:''}<rect x="-8" y="12" width="16" height="11" rx="2.5" fill="url(#rg)"/><rect x="-6.6" y="7" width="13.2" height="6" fill="url(#rg)"/><path d="M-6.4 7V-3Q-6.4-8 6.4-13V7Z" fill="${col}"/><path d="M-4.2 5V-3" stroke="#fff" stroke-width="1.8" opacity=".45" stroke-linecap="round"/></g>`;}
function draw(){const W=600,H=520;let o=`<g filter="url(#sh)"><rect x="2" y="2" width="${W-4}" height="${H-4}" rx="26" fill="url(#rg)"/></g><rect x="9" y="9" width="${W-18}" height="${H-18}" rx="20" fill="url(#berry)"/><rect x="9" y="9" width="${W-18}" height="${H-18}" rx="20" fill="url(#satin)"/><rect x="9" y="9" width="${W-18}" height="${H-18}" rx="20" fill="#000" filter="url(#grain)"/>`;
  o+=`<path d="M6 34Q6 6 34 6H${W-34}Q${W-6} 6 ${W-6} 34L${W/2} 150Z" fill="#2A0418" stroke="url(#rg)" stroke-width="1.2"/>`;
  // letter paper slightly turned
  o+=`<g filter="url(#sh)"><rect x="34" y="84" width="${W-68}" height="302" rx="18" fill="url(#rg)"/></g><rect x="41" y="91" width="${W-82}" height="288" rx="13" fill="url(#blush)"/><rect x="41" y="91" width="${W-82}" height="288" rx="13" fill="url(#hearts)"/><rect x="41" y="91" width="${W-82}" height="110" rx="13" fill="url(#shine)" opacity=".35"/><g>`;
  o+=`<g stroke="#C8102E" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M150 330V250L215 200L280 250V330Z"/><path d="M196 330V285H234V330"/><path d="M390 330C385 300 392 280 396 262"/></g>${kiss(396,236,62,'#C8102E',-6)}</g>`+[[62,112],[W-62,112],[62,358],[W-62,358]].map(([a,b],i)=>kiss(a,b,22,'#F06292',[-14,14,10,-10][i],.55,0)).join('');
  // ribbon banner with the word, wax seals for round + timer
  o+=`<g filter="url(#sh)"><path d="M150 30H450L432 52L450 74H150L168 52Z" fill="#C8102E"/><path d="M168 38H432" stroke="#fff" stroke-width="1" opacity=".35"/></g><text x="${W/2}" y="53" dominant-baseline="central" text-anchor="middle" font-family="Cambria, Times New Roman" font-weight="700" font-size="22" letter-spacing="9" fill="#FFFFFF">K _ S S</text>`;
  o+=seal(58,52,24)+`<text x="58" y="53" dominant-baseline="central" text-anchor="middle" font-family="Cambria" font-weight="700" font-size="15" fill="#FFE3EA">1/3</text>`;
  o+=seal(W-58,52,24)+`<circle cx="${W-58}" cy="52" r="20" fill="none" stroke="#FFE3EA" stroke-width="2.4" stroke-dasharray="94 126" transform="rotate(-90 ${W-58} 52)"/><text x="${W-58}" y="53" dominant-baseline="central" text-anchor="middle" font-family="Cambria" font-weight="700" font-size="16" fill="#FFFFFF">45</text>`;
  // tray: lipstick colour picks + compact-mirror tools
  const ty=452;o+=`<rect x="26" y="${ty-46}" width="${W-52}" height="88" rx="22" fill="url(#tileW)" stroke="url(#rg)" stroke-width="2"/>`;
  ['#C8102E','#E11D74','#F48FB1','#7E22CE','#F97316','#1F1F1F','#B76E79'].forEach((col,i)=>o+=lipstick(62+i*38,ty,col,i===0));
  const tools=[`<path d="M-6 7L5-4L8-1L-3 10Z" fill="#5C0A22"/><path d="M-6 7C-9 7-10 10-9 11C-7 11-4 11-3 10Z" fill="#5C0A22"/>`,`<path d="M-7-2L0-9L7-2L0 5Z" fill="none" stroke="#5C0A22" stroke-width="2"/><path d="M8 2C10 5 10 7 8 7C6 7 6 5 8 2Z" fill="#5C0A22"/>`,`<rect x="-8" y="-4" width="16" height="9" rx="2" fill="#5C0A22" transform="rotate(-30)"/>`,`<path d="M-6-1A7 7 0 1 1-4 6" stroke="#5C0A22" stroke-width="2.2" fill="none"/><path d="M-9-4L-6 2L-1-2Z" fill="#5C0A22"/>`];
  tools.forEach((t,i)=>{const x=W-196+i*44;o+=`<g filter="url(#sh)"><circle cx="${x}" cy="${ty}" r="19" fill="url(#rg)"/><circle cx="${x}" cy="${ty}" r="14.5" fill="url(#mirror)"/></g>${i===0?`<circle cx="${x}" cy="${ty}" r="22" fill="none" stroke="#C8102E" stroke-width="2"/>`:''}<g transform="translate(${x} ${ty})">${t}</g>`;});
  return [svg(W,H,o),W,H];}

// ---------- BUSINESS: vanity mirror with bulbs ----------
function biz(){const S=640,cn=86,n=9,e=(S-2*cn)/n;let o=`<g filter="url(#sh)"><rect x="0" y="0" width="${S}" height="${S}" rx="30" fill="url(#rg)"/></g><rect x="6" y="6" width="${S-12}" height="${S-12}" rx="26" fill="url(#berry)"/><rect x="6" y="6" width="${S-12}" height="${S-12}" rx="26" fill="url(#satin)"/><rect x="6" y="6" width="${S-12}" height="${S-12}" rx="26" fill="#000" filter="url(#grain)"/>`;
  const bands=['#C8102E','#C8102E','#F97316','#F97316','#F97316','#0F9D8F','#0F9D8F','#7E22CE','#7E22CE','#E11D74','#E11D74','#1D4ED8','#1D4ED8','#16A34A','#16A34A','#B76E79','#B76E79','#EAB308','#EAB308','#64748B','#64748B','#C8102E','#F97316','#0F9D8F'];
  let bi=0;const special=new Set([2,6,13,20,24,31]);let ti=0;
  const tile=(x,y,w,h,side)=>{const t=ti++;let g=`<rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="8" fill="url(#tileW)" stroke="url(#rg)" stroke-width="1"/>`;
    if(special.has(t)){g+=kiss(x+w/2,y+h/2,Math.min(w,h)*.62,'#FF6F9C');return g;}const col=bands[bi++%bands.length];
    const bw=side%2?h*.18:w*.18;if(side===0)g+=`<rect x="${x+6}" y="${y+5}" width="${w-12}" height="${h*.16}" rx="${h*.08}" fill="${col}"/>`;if(side===2)g+=`<rect x="${x+6}" y="${y+h-5-h*.16}" width="${w-12}" height="${h*.16}" rx="${h*.08}" fill="${col}"/>`;
    if(side===1)g+=`<rect x="${x+w-5-w*.16}" y="${y+6}" width="${w*.16}" height="${h-12}" rx="${w*.08}" fill="${col}"/>`;if(side===3)g+=`<rect x="${x+5}" y="${y+6}" width="${w*.16}" height="${h-12}" rx="${w*.08}" fill="${col}"/>`;
    g+=`<circle cx="${x+w/2}" cy="${y+h/2}" r="2.2" fill="#F48FB1" opacity=".6"/>`;return g;};
  for(let i=0;i<n;i++)o+=tile(cn+i*e,6,e,cn-6,0);for(let i=0;i<n;i++)o+=tile(S-cn,cn+i*e,cn-6,e,1);for(let i=0;i<n;i++)o+=tile(cn+(n-1-i)*e,S-cn,e,cn-6,2);for(let i=0;i<n;i++)o+=tile(6,cn+(n-1-i)*e,cn-6,e,3);
  [[6,6],[S-cn,6],[S-cn,S-cn],[6,S-cn]].forEach(([x,y],i)=>{o+=`<rect x="${x+2}" y="${y+2}" width="${cn-8}" height="${cn-8}" rx="14" fill="${['#C8102E','#E11D74','#7E22CE','#F97316'][i]}"/><rect x="${x+2}" y="${y+2}" width="${cn-8}" height="${cn-8}" rx="14" fill="url(#yardG)"/><rect x="${x+2}" y="${y+2}" width="${cn-8}" height="${cn-8}" rx="14" fill="none" stroke="url(#rg)" stroke-width="1.6"/>`+kiss(x+cn/2-3,y+cn/2-3,40,'#FFFFFF',[-10,8,-4,12][i],.92);});
  // vanity mirror
  const cx=S/2,cy=S/2-14,rx=150,ry=176;
  o+=`<ellipse cx="${cx}" cy="${cy}" rx="${rx+70}" ry="${ry+70}" fill="#FF6F9C" opacity=".10"/><ellipse cx="${cx}" cy="${cy}" rx="${rx+26}" ry="${ry+26}" fill="url(#rg)" filter="url(#sh)"/><ellipse cx="${cx}" cy="${cy}" rx="${rx+14}" ry="${ry+14}" fill="#1A0410"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#mirror)"/>`;
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;const x=cx+(rx+20)*Math.cos(a),y=cy+(ry+20)*Math.sin(a);o+=`<circle cx="${x}" cy="${y}" r="14" fill="url(#glow)"/><circle cx="${x}" cy="${y}" r="7" fill="url(#bulb)" stroke="#E0B07A" stroke-width=".8"/>`;}
  o+=`<path d="M${cx-90} ${cy-120}L${cx-40} ${cy-170}M${cx-110} ${cy-70}L${cx-20} ${cy-160}" stroke="#fff" stroke-width="10" opacity=".6" stroke-linecap="round"/>`;
  o+=`<text x="${cx}" y="${cy-58}" text-anchor="middle" font-family="Segoe Script, cursive" font-weight="700" font-size="40" fill="#7A0F3D">Business</text>`+kiss(cx,cy+18,120,'#D0104C',-8,.92);
  o+=die(cx-44,cy+124,52,[[.25,.25],[.75,.25],[.25,.5],[.75,.5],[.25,.75],[.75,.75]],-8)+die(cx+44,cy+124,52,[[.25,.25],[.5,.5],[.75,.75]],10);
  return [svg(S,S,o),S,S];}

for(const [name,fn,k] of [['ticket',ticket,2],['ludo',ludo,2],['draw',draw,2],['biz',biz,2]]){seed=7;const [x,W,H]=fn();const html=path.join(OUT,name+'.html');
  fs.writeFileSync(html,`<html><body style="margin:0;background:transparent">${x.replace('<svg ',`<svg width="${W*k}" height="${H*k}" `)}</body></html>`);
  execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+Math.round(W*k)+','+Math.round(H*k),'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');
