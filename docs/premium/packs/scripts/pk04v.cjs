// PK04 Frozen Ice — arctic night, silver frost frames, icicles, clear ice cubes, crystal pieces
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const OUT=path.join(__dirname,'pk04v');fs.mkdirSync(OUT,{recursive:true});
const F='Cambria, Times New Roman, serif';
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const DEFS=`<linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".25" stop-color="#CFE3F5"/><stop offset=".5" stop-color="#7E98B6"/><stop offset=".7" stop-color="#EEF6FF"/><stop offset="1" stop-color="#6B86A6"/></linearGradient>
<linearGradient id="silvT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#D6E8F8"/><stop offset="1" stop-color="#9DB8D6"/></linearGradient>
<radialGradient id="arc" cx=".5" cy=".4" r=".85"><stop offset="0" stop-color="#1F5592"/><stop offset=".5" stop-color="#0B2A55"/><stop offset="1" stop-color="#030B1C"/></radialGradient>
<linearGradient id="aur" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#34D399" stop-opacity="0"/><stop offset=".35" stop-color="#34D399" stop-opacity=".16"/><stop offset=".65" stop-color="#818CF8" stop-opacity=".14"/><stop offset="1" stop-color="#818CF8" stop-opacity="0"/></linearGradient>
<linearGradient id="iceG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".35" stop-color="#DDF4FF"/><stop offset=".75" stop-color="#93D4F5"/><stop offset="1" stop-color="#4E9FD3"/></linearGradient>
<linearGradient id="iceIn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F3FBFF" stop-opacity=".9"/><stop offset="1" stop-color="#A9DDF6" stop-opacity=".55"/></linearGradient>
<linearGradient id="iceTile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9F6FF"/><stop offset=".6" stop-color="#C3E2F6"/><stop offset="1" stop-color="#9EC8E6"/></linearGradient>
<linearGradient id="cellSh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
<linearGradient id="paneG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9CC9EE" stop-opacity=".2"/><stop offset="1" stop-color="#9CC9EE" stop-opacity=".06"/></linearGradient>
<linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBFEFF"/><stop offset="1" stop-color="#DDEFFB"/></linearGradient>
<linearGradient id="icicle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".95"/><stop offset=".6" stop-color="#BFE6FB" stop-opacity=".75"/><stop offset="1" stop-color="#BFE6FB" stop-opacity="0"/></linearGradient>
<radialGradient id="snowG" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".65" stop-color="#EAF6FF"/><stop offset="1" stop-color="#BBD9F0"/></radialGradient><linearGradient id="snowCap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#EEF7FF"/><stop offset="1" stop-color="#C9E2F5"/></linearGradient><linearGradient id="blockG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B7FC4"/><stop offset=".55" stop-color="#1F5592"/><stop offset="1" stop-color="#123B6B"/></linearGradient><radialGradient id="glowI" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9BE1FF" stop-opacity=".45"/><stop offset="1" stop-color="#9BE1FF" stop-opacity="0"/></radialGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".46" stop-color="#fff" stop-opacity=".08"/><stop offset=".56" stop-color="#fff" stop-opacity="0"/></linearGradient>
<pattern id="flakes" width="60" height="60" patternUnits="userSpaceOnUse"><g stroke="#CFE9FF" stroke-width=".8" opacity=".09" fill="none"><path d="M15 9V21M9.8 12L20.2 18M9.8 18L20.2 12"/><path d="M45 39V51M39.8 42L50.2 48M39.8 48L50.2 42"/></g><circle cx="42" cy="14" r="1" fill="#fff" opacity=".15"/><circle cx="12" cy="44" r=".8" fill="#fff" opacity=".15"/></pattern>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .06 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.8" stdDeviation="1.8" flood-color="#000814" flood-opacity=".6"/></filter>
<filter id="glw" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const svg=(W,H,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${DEFS}</defs>${body}</svg>`;
const ground=(x,y,w,h,rx)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#arc)"/><rect x="${x}" y="${y+h*.12}" width="${w}" height="${h*.3}" fill="url(#aur)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#flakes)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#sheen)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="#000" filter="url(#grain)"/>`;
const frame=(W,H,rx,b=9)=>`<g filter="url(#sh)"><rect x="2" y="2" width="${W-4}" height="${H-4}" rx="${rx}" fill="url(#silver)"/></g><rect x="${2+b*.45}" y="${2+b*.45}" width="${W-4-b*.9}" height="${H-4-b*.9}" rx="${rx-b*.45}" fill="none" stroke="#FFFFFF" stroke-width=".9" opacity=".7"/>`+ground(2+b,2+b,W-4-2*b,H-4-2*b,rx-b*.8)+`<rect x="${2+b+5}" y="${2+b+5}" width="${W-4-2*b-10}" height="${H-4-2*b-10}" rx="${Math.max(rx-b-4,3)}" fill="none" stroke="#BFE6FB" stroke-width=".8" opacity=".55"/>`;
// six-armed snowflake
function flake(r,col='#FFFFFF',w=1.6){let d='';for(let i=0;i<6;i++){const t=i*Math.PI/3,cx=Math.cos(t),sy=Math.sin(t);d+=`M0 0L${(r*cx).toFixed(2)} ${(r*sy).toFixed(2)}`;
  for(const f of [.45,.72]){const bx=r*f*cx,by=r*f*sy,l=r*(f<.6?.3:.2);for(const s of [-1,1]){const a=t+s*Math.PI/4;d+=`M${bx.toFixed(2)} ${by.toFixed(2)}L${(bx+l*Math.cos(a)).toFixed(2)} ${(by+l*Math.sin(a)).toFixed(2)}`;}}}
  return `<path d="${d}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" fill="none"/><circle r="${r*.12}" fill="${col}"/>`;}
// frost fern growing from a corner
function frost(x,y,rot,s=1){let d='';for(let i=0;i<5;i++){const a=(8+i*18)*Math.PI/180,L=(40+rnd()*30)*s;const ex=L*Math.cos(a),ey=L*Math.sin(a);d+=`M0 0L${ex.toFixed(1)} ${ey.toFixed(1)}`;
  for(let j=1;j<5;j++){const f=j/5,bx=ex*f,by=ey*f,l=L*.16*(1-f*.5);for(const sd of [-1,1]){const b=a+sd*.7;d+=`M${bx.toFixed(1)} ${by.toFixed(1)}L${(bx+l*Math.cos(b)).toFixed(1)} ${(by+l*Math.sin(b)).toFixed(1)}`;}}}
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="${d}" stroke="#E6F6FF" stroke-width="1" stroke-linecap="round" fill="none" opacity=".45"/></g>`;}
function icicles(x0,x1,y,max=26){let o='';let x=x0;while(x<x1-6){const w=6+rnd()*8,h=8+rnd()*max;o+=`<path d="M${x} ${y}L${x+w} ${y}L${x+w*.55} ${y+h}Z" fill="url(#icicle)"/>`;x+=w+6+rnd()*14;}return o;}
// the pack symbol: a clear ice cube
// soft snow lying along a top edge (wavy lower rim)
function snowcap(x,y,w,d=9){let p=`M${x} ${y-1}H${x+w}V${y+d*.55}`;const n=Math.max(2,Math.round(w/16));for(let i=n;i>0;i--){const x1=x+w*(i-1)/n,xm=x+w*(i-.5)/n;p+=`Q${xm.toFixed(1)} ${(y+d*(.85+rnd()*.5)).toFixed(1)} ${x1.toFixed(1)} ${(y+d*(.45+rnd()*.25)).toFixed(1)}`;}return `<path d="${p}Z" fill="url(#snowCap)" filter="url(#sh)"/><path d="M${x+3} ${y+1.5}H${x+w-3}" stroke="#fff" stroke-width="1.4" opacity=".9" stroke-linecap="round"/>`;}
function cube(x,y,s,num='',fs=0){const h=s/2;let o=`<g transform="translate(${x} ${y})"><ellipse cy="${h+2}" rx="${h*.85}" ry="${h*.14}" fill="#000814" opacity=".45"/><rect x="${-h}" y="${-h}" width="${s}" height="${s}" rx="${s*.22}" fill="url(#iceG)"/><rect x="${-h}" y="${-h}" width="${s}" height="${s}" rx="${s*.22}" fill="none" stroke="#FFFFFF" stroke-width="${s*.035}" opacity=".9"/>`;
  o+=`<rect x="${-h+s*.14}" y="${-h+s*.14}" width="${s*.72}" height="${s*.72}" rx="${s*.13}" fill="url(#iceIn)"/><path d="M${-h+s*.12} ${-h+s*.36}Q${-h+s*.12} ${-h+s*.12} ${-h+s*.36} ${-h+s*.12}" stroke="#fff" stroke-width="${s*.07}" stroke-linecap="round" fill="none" opacity=".95"/><path d="M${h-s*.2} ${h-s*.42}V${h-s*.2}H${h-s*.42}" stroke="#2F7FB8" stroke-width="${s*.04}" stroke-linecap="round" fill="none" opacity=".4"/>`;
  o+=`<circle cx="${h-s*.26}" cy="${-h+s*.3}" r="${s*.04}" fill="#fff" opacity=".8"/><circle cx="${h-s*.34}" cy="${-h+s*.42}" r="${s*.025}" fill="#fff" opacity=".7"/>`;
  if(num)o+=`<text y="${s*.02}" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="${fs}" fill="#0B2545" style="font-variant-numeric:lining-nums">${num}</text>`;
  return o+'</g>';}
// snowman: the Housie ticket symbol (number on its body)
function snowman(x,y,num,fs){let o=`<g transform="translate(${x} ${y}) scale(.86)"><ellipse cy="23" rx="16" ry="3" fill="#000814" opacity=".45"/>`;
  o+=`<circle cy="9" r="15" fill="url(#snowG)"/><circle cy="9" r="15" fill="none" stroke="#A9CDEA" stroke-width=".8"/><circle cy="-13" r="9.5" fill="url(#snowG)"/><circle cy="-13" r="9.5" fill="none" stroke="#A9CDEA" stroke-width=".8"/>`;
  o+=`<path d="M-9.5 -5.5Q0 -1.5 9.5 -5.5L9 -2Q0 2 -9 -2Z" fill="#E11D48"/><path d="M5 -3.5L8.5 6L4.5 6.5L2.5 -2.5Z" fill="#BE123C"/>`;
  o+=`<rect x="-11" y="-23.5" width="22" height="3" rx="1.5" fill="#0B2545"/><rect x="-7" y="-33" width="14" height="10.5" rx="1.5" fill="#0B2545"/><rect x="-7" y="-26.5" width="14" height="2.4" fill="#E11D48"/>`;
  o+=`<circle cx="-3.4" cy="-14.5" r="1.3" fill="#0B2545"/><circle cx="3.4" cy="-14.5" r="1.3" fill="#0B2545"/><path d="M0 -12.5L6.5 -11L0 -10.2Z" fill="#F97316"/>`;
  o+=`<ellipse cx="-5" cy="2" rx="5" ry="2.4" fill="#fff" opacity=".9"/><ellipse cx="-3.5" cy="-18" rx="3" ry="1.4" fill="#fff" opacity=".9"/>`;
  o+=`<text y="10" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="${fs}" fill="#0B2545" style="font-variant-numeric:lining-nums">${num}</text>`;
  return o+'</g>';}
// ice dice: clear cube with navy pips
function die(x,y,s,pts,rot){return `<g transform="translate(${x} ${y}) rotate(${rot})">${cube(0,0,s)}${pts.map(([a,b])=>`<circle cx="${(a-.5)*s}" cy="${(b-.5)*s}" r="${s*.075}" fill="#0B2545"/>`).join('')}</g>`;}
const P6=[[.28,.26],[.72,.26],[.28,.5],[.72,.5],[.28,.74],[.72,.74]],P3=[[.27,.27],[.5,.5],[.73,.73]];
const hexP=(x,y,r,rot=0)=>{let d='';for(let i=0;i<6;i++){const t=(i*60+rot)*Math.PI/180;d+=`${i?'L':'M'}${(x+r*Math.cos(t)).toFixed(1)} ${(y+r*Math.sin(t)).toFixed(1)}`;}return d+'Z';};

// ---------- HOUSIE TICKET: frosted pane with icicles ----------
function ticket(){const rows=[[3,0,24,0,45,51,0,72,0],[0,15,0,33,0,58,64,0,88],[8,0,27,39,0,0,67,79,0]],st=new Set([3,24,51,15,58,64,27,79]);
  const cw=56,x0=36,y0=48,W=x0*2+9*cw,H=y0+3*cw+30;seed=11;
  let o=frame(W,H,16,10);
  o+=frost(16,16,0,1)+frost(W-16,16,90,1)+frost(W-16,H-16,180,.9)+frost(16,H-16,270,.9);
  o+=icicles(30,W-30,16,13);
  for(let i=1;i<9;i++)o+=`<path d="M${x0+i*cw} ${y0+6}V${y0+3*cw-6}" stroke="#BFE6FB" stroke-width=".5" opacity=".22"/>`;
  [1,2].forEach(i=>o+=`<path d="M${x0+6} ${y0+i*cw}H${x0+9*cw-6}" stroke="#BFE6FB" stroke-width=".6" opacity=".35"/>`);
  rows.forEach((r,ri)=>r.forEach((n,ci)=>{const x=x0+ci*cw+cw/2,y=y0+ri*cw+cw/2;if(!n){o+=`<g transform="translate(${x} ${y})" opacity=".35">${flake(4,'#CFE9FF',.8)}</g>`;return;}
    if(st.has(n)){o+=`<circle cx="${x}" cy="${y}" r="28" fill="url(#glowI)"/>`+snowman(x,y+3,n,15);return;}
    o+=`<text x="${x}" y="${y+1}" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="25" fill="url(#silvT)" style="font-variant-numeric:lining-nums">${n}</text>`;}));
  o+=`<g transform="translate(${W/2} 12)" filter="url(#sh)"><path d="${hexP(0,0,15,30)}" fill="url(#silver)"/><path d="${hexP(0,0,11,30)}" fill="#0B2A55"/><g>${flake(8,'#FFFFFF',1.2)}</g></g>`;
  return [svg(W,H,o),W,H];}

// ---------- HOME RUN: frozen-lake track, hexagon ice yards, crystal pieces ----------
const CS=['#2563EB','#10B981','#E11D48','#F59E0B'];
function crystal(x,y,col,k=1){const r=14*k;let o=`<g transform="translate(${x} ${y})" filter="url(#sh)"><path d="${hexP(0,0,r,30)}" fill="${col}"/><path d="${hexP(0,0,r,30)}" fill="url(#cellSh)"/><path d="${hexP(0,0,r*.55,30)}" fill="#fff" opacity=".28"/>`;
  for(let i=0;i<6;i++){const t=(i*60+30)*Math.PI/180;o+=`<path d="M${(r*.55*Math.cos(t)).toFixed(1)} ${(r*.55*Math.sin(t)).toFixed(1)}L${(r*Math.cos(t)).toFixed(1)} ${(r*Math.sin(t)).toFixed(1)}" stroke="#fff" stroke-width=".7" opacity=".5"/>`;}
  return o+`<path d="${hexP(0,0,r,30)}" fill="none" stroke="url(#silver)" stroke-width="2"/><path d="M${-r*.42} ${-r*.5}L${-r*.1} ${-r*.62}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/></g>`;}
function ludo(){const S=600,c=S/15,pad=36,W=S+pad*2,H=S+pad*2+104;seed=21;let o=frame(W,H,26,11);
  o+=`<g transform="translate(${pad} ${pad})"><rect x="-6" y="-6" width="${S+12}" height="${S+12}" rx="20" fill="url(#arc)"/><rect x="-6" y="-6" width="${S+12}" height="${S+12}" rx="20" fill="url(#flakes)"/><rect x="-6" y="-6" width="${S+12}" height="${S+12}" rx="20" fill="none" stroke="url(#silver)" stroke-width="3"/>`;
  // hexagon ice platforms
  const yard=(gx,gy,col,i)=>{const X=gx*c+3*c,Y=gy*c+3*c,R=2.95*c;let g=`<circle cx="${X}" cy="${Y}" r="${R+10}" fill="url(#glowI)"/>`;
    g+=`<path d="${hexP(X,Y,R,0)}" fill="${col}" filter="url(#sh)"/><path d="${hexP(X,Y,R,0)}" fill="url(#cellSh)"/><path d="${hexP(X,Y,R,0)}" fill="none" stroke="url(#silver)" stroke-width="4"/><path d="${hexP(X,Y,R-7,0)}" fill="none" stroke="#fff" stroke-width=".8" opacity=".5"/>`;
    g+=`<path d="${hexP(X,Y,R*.7,0)}" fill="#08203F" stroke="url(#silver)" stroke-width="2"/><path d="${hexP(X,Y,R*.7,0)}" fill="url(#flakes)"/>`;
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{const px=X+a*c*.8,py=Y+b*c*.8;g+=`<path d="${hexP(px,py,18.5,30)}" fill="${col}" opacity=".3"/><path d="${hexP(px,py,18.5,30)}" fill="none" stroke="#CFE9FF" stroke-width="1.2" opacity=".85"/>`;});
    const fx=gx*c+(gx?6*c-16:16),fy=gy*c+(gy?6*c-16:16);g+=`<g transform="translate(${fx} ${fy})" opacity=".8">${flake(11,'#E6F6FF',1.3)}</g>`;return g;};
  o+=yard(0,0,CS[0],0)+yard(9,0,CS[1],1)+yard(9,9,CS[2],2)+yard(0,9,CS[3],3);
  const home={};for(let i=1;i<6;i++){home[`7,${i}`]=0;home[`${i},7`]=1;home[`7,${14-i}`]=2;home[`${14-i},7`]=3;}
  const start={'6,1':0,'1,8':1,'8,13':2,'13,6':3},safe=new Set(['8,2','2,6','6,12','12,8']);
  let cracks='';
  for(let r=0;r<15;r++)for(let q=0;q<15;q++){const inArm=(r>=6&&r<=8)||(q>=6&&q<=8),inYard=(r<6||r>8)&&(q<6||q>8),ctr=r>=6&&r<=8&&q>=6&&q<=8;if(!inArm||inYard||ctr)continue;
    const k=`${r},${q}`,x=q*c,y=r*c;let f='url(#iceTile)';if(home[k]!==undefined)f=CS[home[k]];if(start[k]!==undefined)f=CS[start[k]];if(safe.has(k))f='#0E3A6E';
    o+=`<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="${f}"/>`;if(f!=='url(#iceTile)')o+=`<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="url(#cellSh)"/>`;
    if(f==='url(#iceTile)'&&rnd()<.35){const sx=x+rnd()*c,sy=y+rnd()*c;cracks+=`M${sx.toFixed(1)} ${sy.toFixed(1)}l${(rnd()*14-7).toFixed(1)} ${(rnd()*14-7).toFixed(1)}l${(rnd()*10-5).toFixed(1)} ${(rnd()*10-5).toFixed(1)}`;}
    if(safe.has(k))o+=`<g transform="translate(${x+c/2} ${y+c/2})" filter="url(#glw)">${flake(c*.34,'#FFFFFF',1.8)}</g>`;
    if(start[k]!==undefined)o+=`<path d="M${x+c*.28} ${y+c/2}h${c*.44}m-${c*.16}-${c*.16}l${c*.16} ${c*.16}l-${c*.16} ${c*.16}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${[0,90,180,270][start[k]]} ${x+c/2} ${y+c/2})"/>`;}
  o+=`<path d="${cracks}" stroke="#FFFFFF" stroke-width=".8" fill="none" opacity=".8"/>`;
  {let g='';const a=6*c,b=9*c,E=15*c;for(let i=6;i<=9;i++)g+=`M${i*c} 0V${a}M${i*c} ${b}V${E}M0 ${i*c}H${a}M${b} ${i*c}H${E}`;for(let i=0;i<=6;i++)g+=`M${a} ${i*c}H${b}M${a} ${(i+9)*c}H${b}M${i*c} ${a}V${b}M${(i+9)*c} ${a}V${b}`;o+=`<path d="${g}" stroke="#5E86AE" stroke-width="1" fill="none" opacity=".75"/>`;}
  // centre: frosted triangles + big glowing snowflake
  const a=6*c,b=9*c,m=7.5*c;o+=`<polygon points="${a},${a} ${a},${b} ${m},${m}" fill="${CS[0]}"/><polygon points="${a},${a} ${b},${a} ${m},${m}" fill="${CS[1]}"/><polygon points="${b},${a} ${b},${b} ${m},${m}" fill="${CS[2]}"/><polygon points="${a},${b} ${b},${b} ${m},${m}" fill="${CS[3]}"/><rect x="${a}" y="${a}" width="${3*c}" height="${3*c}" fill="#fff" opacity=".18"/><rect x="${a}" y="${a}" width="${3*c}" height="${3*c}" fill="url(#cellSh)"/><path d="M${a} ${a}L${b} ${b}M${b} ${a}L${a} ${b}" stroke="#fff" stroke-width="1" opacity=".6"/><rect x="${a}" y="${a}" width="${3*c}" height="${3*c}" fill="none" stroke="url(#silver)" stroke-width="2.4"/>`;
  o+=`<circle cx="${m}" cy="${m}" r="${c*.95}" fill="#08203F" stroke="url(#silver)" stroke-width="2.4"/><g transform="translate(${m} ${m})" filter="url(#glw)">${flake(c*.72,'#FFFFFF',2.2)}</g>`;
  // crystal pieces
  o+=crystal(2.2*c,2.2*c,CS[0])+crystal(3.8*c,2.2*c,CS[0])+crystal(12.8*c,2.2*c,CS[1])+crystal(12.8*c,3.8*c,CS[1])+crystal(11.2*c,12.8*c,CS[2])+crystal(12.8*c,12.8*c,CS[2])+crystal(2.2*c,11.2*c,CS[3])+crystal(3.8*c,12.8*c,CS[3]);
  o+=crystal(3.5*c,6.5*c,CS[0])+crystal(6.5*c,3.5*c,CS[1])+crystal(12.5*c,8.5*c,CS[2])+crystal(7.5*c,12.5*c,CS[3]);
  o+=`</g>`;
  const ty=pad+S+58;o+=`<rect x="${W/2-150}" y="${ty-40}" width="300" height="80" rx="40" fill="#08203F" stroke="url(#silver)" stroke-width="2.5"/>`+die(W/2-55,ty,56,P6,-8)+die(W/2+55,ty,56,P3,9);
  return [svg(W,H,o),W,H];}

// ---------- DRAW & GUESS: frosted window with icicles ----------
function draw(){const W=560,H=660;seed=31;let o=frame(W,H,24,10);
  o+=`<g transform="translate(64 62)"><circle r="30" fill="url(#silver)" filter="url(#sh)"/><circle r="25" fill="#08203F"/><text y="1" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="17" fill="url(#silvT)" style="font-variant-numeric:lining-nums">1/3</text></g>`;
  o+=`<g transform="translate(${W-64} 62)"><circle r="30" fill="url(#silver)" filter="url(#sh)"/><circle r="25" fill="#08203F"/><circle r="21" fill="none" stroke="#1B3F6B" stroke-width="4"/><path d="M0 -21A21 21 0 1 1 -20 6.5" stroke="#7DD3FC" stroke-width="4" fill="none" stroke-linecap="round" filter="url(#glw)"/><text y="1" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="18" fill="#FFFFFF" style="font-variant-numeric:lining-nums">45</text></g>`;
  // ice plank with the hint word, icicles below it
  o+=`<g filter="url(#sh)"><rect x="128" y="38" width="304" height="48" rx="12" fill="url(#iceTile)"/></g><rect x="128" y="38" width="304" height="48" rx="12" fill="none" stroke="#fff" stroke-width="1.4"/><path d="M140 44H420" stroke="#fff" stroke-width="2" opacity=".8" stroke-linecap="round"/>`+icicles(140,420,86,14)+`<text x="${W/2}" y="63" dominant-baseline="central" text-anchor="middle" font-family="${F}" font-weight="700" font-size="22" letter-spacing="3" fill="#0B2545">I G L _ O</text>`;
  // frosted window
  const fx=40,fy=120,fw=W-80,fh=392;
  o+=`<g filter="url(#sh)"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="14" fill="url(#silver)"/></g><rect x="${fx+10}" y="${fy+10}" width="${fw-20}" height="${fh-20}" rx="8" fill="url(#paper)"/><rect x="${fx+10}" y="${fy+10}" width="${fw-20}" height="${fh-20}" rx="8" fill="none" stroke="#9EC8E6" stroke-width="1.2"/>`;
  o+=`<g opacity=".55">${frost(fx+12,fy+12,0,1.1).replace('#E6F6FF','#9EC8E6')}${frost(fx+fw-12,fy+12,90,1.1).replace('#E6F6FF','#9EC8E6')}${frost(fx+fw-12,fy+fh-12,180,1).replace('#E6F6FF','#9EC8E6')}${frost(fx+12,fy+fh-12,270,1).replace('#E6F6FF','#9EC8E6')}</g>`;
  o+=icicles(fx+18,fx+fw-18,fy+fh-2,16);
  // the drawing: an igloo in navy ink
  const ink='#0B2545',X=W/2,Y=fy+fh/2+44;
  o+=`<g fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M${X-130} ${Y+40}A130 120 0 0 1 ${X+130} ${Y+40}Z"/><path d="M${X-36} ${Y+40}V${Y+4}A36 32 0 0 1 ${X+36} ${Y+4}V${Y+40}"/><path d="M${X-118} ${Y-10}Q${X} ${Y-30} ${X+118} ${Y-10}M${X-90} ${Y-50}Q${X} ${Y-68} ${X+90} ${Y-50}"/><path d="M${X-70} ${Y-14}l-6 -38M${X+70} ${Y-14}l6 -38M${X-100} ${Y+40}l4 -46M${X+100} ${Y+40}l-4 -46M${X} ${Y-72}V${Y-24}"/><path d="M${X-170} ${Y+40}H${X+170}"/></g>`;
  // tray: crystal colour picks + frosted tools
  const ty=H-82;o+=`<rect x="30" y="${ty-36}" width="${W-60}" height="72" rx="36" fill="#08203F" stroke="url(#silver)" stroke-width="2"/>`;
  ['#0B2545','#2563EB','#10B981','#E11D48','#F59E0B','#7C3AED','#FFFFFF'].forEach((col,i)=>{const x=70+i*36;o+=`${i===0?`<path d="${hexP(x,ty,17,30)}" fill="none" stroke="#7DD3FC" stroke-width="2"/>`:''}<path d="${hexP(x,ty,13,30)}" fill="url(#silver)"/><path d="${hexP(x,ty,10.5,30)}" fill="${col}"/><path d="${hexP(x,ty,5.5,30)}" fill="#fff" opacity=".22"/>`;});
  const tool=(x,ic,on)=>`<g transform="translate(${x} ${ty})"><circle r="20" fill="url(#silver)" filter="url(#sh)"/><circle r="16" fill="${on?'#2B7BC0':'url(#iceTile)'}"/>${on?'<circle r="23" fill="none" stroke="#7DD3FC" stroke-width="1.6"/>':''}<g stroke="${on?'#FFFFFF':'#0B2545'}" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ic}</g></g>`;
  o+=tool(W-222,'<path d="M-7 7L5-5M3-7L7-3L-1 5Z"/><path d="M-9 9Q-8 5-6 6"/>',true)+tool(W-172,'<path d="M-6-2L1-9L8-2L1 5Z"/><path d="M8 2Q10 6 8 7Q6 6 8 2Z"/>',false)+tool(W-122,'<path d="M-7 3L1-5L7 1L-1 9H-5Z"/>',false)+tool(W-72,'<path d="M-6-3A7 7 0 1 1 -4 5"/><path d="M-9-6L-6-3L-3-6"/>',false);
  return [svg(W,H,o),W,H];}

// ---------- BUSINESS: ice palace ----------
function biz(){const S=640,cn=86,n=9,e=(S-2*cn)/n;seed=41;let o=frame(S,S,26,8);
  const strips=['#2563EB','#2563EB','#10B981','#10B981','#E11D48','#E11D48','#F59E0B','#F59E0B','#7C3AED','#7C3AED','#06B6D4','#06B6D4'];
  const special=new Set([2,6]);let si=0;const I=10;
  const tile=(x,y,w,h,side,i)=>{const bx=x+2.5,by=y+2.5,bw=w-5,bh=h-5;let g=`<rect x="${bx}" y="${by+1.5}" width="${bw}" height="${bh}" rx="6" fill="#000814" opacity=".55"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="url(#blockG)"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="url(#flakes)"/><rect x="${bx+1}" y="${by+1}" width="${bw-2}" height="${bh*.38}" rx="5" fill="#fff" opacity=".14"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="none" stroke="#D6EEFF" stroke-width="1.3" opacity=".85"/>`;if(rnd()<.5){const sx=bx+bw*(.25+rnd()*.5),sy=by+bh*(.25+rnd()*.5);g+=`<path d="M${sx.toFixed(1)} ${sy.toFixed(1)}l${(rnd()*12-6).toFixed(1)} ${(rnd()*12-6).toFixed(1)}l${(rnd()*8-4).toFixed(1)} ${(rnd()*8-4).toFixed(1)}" stroke="#fff" stroke-width=".8" fill="none" opacity=".45"/>`;}
    if(special.has(i))g+=cube(x+w/2,y+h/2,Math.min(w,h)*.52);
    else{const col=strips[(si++)%strips.length];const t=8;const r=side===0?[bx+3,by+bh-t-3,bw-6,t]:side===1?[bx+3,by+3,t,bh-6]:side===2?[bx+3,by+3,bw-6,t]:[bx+bw-t-3,by+3,t,bh-6];
      g+=`<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="3" fill="${col}"/><rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="3" fill="url(#cellSh)"/><g transform="translate(${x+w/2} ${y+h/2})" opacity=".85">${flake(7,'#FFFFFF',1.1)}</g>`;}
    return g;};
  for(let i=0;i<n;i++)o+=tile(cn+i*e,I,e,cn-I,0,i);for(let i=0;i<n;i++)o+=tile(S-cn,cn+i*e,cn-I,e,1,i);for(let i=0;i<n;i++)o+=tile(cn+(n-1-i)*e,S-cn,e,cn-I,2,i);for(let i=0;i<n;i++)o+=tile(I,cn+(n-1-i)*e,cn-I,e,3,i);
  [[I,I],[S-cn,I],[S-cn,S-cn],[I,S-cn]].forEach(([x,y],i)=>{const col=CS[i],w=cn-I;o+=`<rect x="${x}" y="${y}" width="${w}" height="${w}" fill="${col}"/><rect x="${x}" y="${y}" width="${w}" height="${w}" fill="url(#cellSh)"/><g transform="translate(${x+w/2} ${y+w/2})" filter="url(#glw)">${flake(w*.3,'#FFFFFF',2)}</g>`;});
  let g='';const A=cn,B=S-cn;for(let i=0;i<=n;i++){const p=cn+i*e;g+=`M${p} ${I}V${A}M${p} ${B}V${S-I}M${I} ${p}H${A}M${B} ${p}H${S-I}`;}g+=`M${I} ${A}H${S-I}M${I} ${B}H${S-I}M${A} ${I}V${S-I}M${B} ${I}V${S-I}`;
  o+=`<path d="${g}" stroke="#6F93B8" stroke-width="1.1" fill="none" opacity="0"/><rect x="${I}" y="${I}" width="${S-2*I}" height="${S-2*I}" fill="none" stroke="url(#silver)" stroke-width="2"/>`;
  for(let i=0;i<n;i++)o+=snowcap(cn+i*e+2.5,I+2.5,e-5,6);o+=snowcap(I,I,cn-I,10)+snowcap(S-cn,I,cn-I,10)+snowcap(I,B,cn-I,8)+snowcap(S-cn,B,cn-I,8);
  for(let i=0;i<n;i++)
  o+=icicles(A+4,B-4,A,22);
  {let f='';for(let i=0;i<70;i++){const x=A+8+rnd()*(B-A-16),y=A+30+rnd()*(B-A-60),r=.8+rnd()*1.8;f+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" opacity="${(.35+rnd()*.5).toFixed(2)}"/>`;}o+=f;}
  o+=frost(A+4,B-4,270,.9)+frost(B-4,B-4,180,.9);
  {let p=`M${A} ${B}V${B-34}`;const k=8;for(let i=1;i<=k;i++){const x1=A+(B-A)*i/k,xm=A+(B-A)*(i-.5)/k;p+=`Q${xm.toFixed(1)} ${(B-58-rnd()*22).toFixed(1)} ${x1.toFixed(1)} ${(B-30-rnd()*14).toFixed(1)}`;}o+=`<path d="${p}V${B}Z" fill="url(#snowCap)" opacity=".96"/>`;}
  [[A+52,B-40,1],[A+84,B-34,.75],[B-58,B-40,1.05],[B-92,B-32,.7]].forEach(([x,y,k])=>o+=`<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -46L14 -18H7L20 4H-20L-7 -18H-14Z" fill="#0F5A4A"/><path d="M0 -46L14 -18H7L20 4H-20L-7 -18H-14Z" fill="url(#cellSh)"/><path d="M-11 -20Q0 -25 11 -20M-16 1Q0 -5 16 1" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M0 -46L5 -36Q0 -38 -5 -36Z" fill="#fff"/><rect x="-3" y="4" width="6" height="7" fill="#5B3A22"/></g>`);
  // centre: a big glowing snowflake crystal
  const cx=S/2,cy=S/2+4;o+=`<circle cx="${cx}" cy="${cy}" r="180" fill="url(#glowI)"/><path d="${hexP(cx,cy,118,30)}" fill="#08203F" stroke="url(#silver)" stroke-width="4" filter="url(#sh)"/><path d="${hexP(cx,cy,108,30)}" fill="none" stroke="#BFE6FB" stroke-width="1" opacity=".6"/><g transform="translate(${cx} ${cy-10})" filter="url(#glw)">${flake(78,'#FFFFFF',3.2)}</g>`;o+=`<path d="M${cx-60} ${cy-103}L${cx} ${cy-122}L${cx+60} ${cy-103}Q${cx+44} ${cy-92} ${cx+30} ${cy-99}Q${cx+14} ${cy-88} ${cx} ${cy-98}Q${cx-16} ${cy-88} ${cx-30} ${cy-99}Q${cx-46} ${cy-92} ${cx-60} ${cy-103}Z" fill="url(#snowCap)" filter="url(#sh)"/>`;
  o+=`<text x="${cx}" y="${cy-150}" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="700" font-size="34" letter-spacing="10" fill="url(#silvT)" filter="url(#glw)">BUSINESS</text>`;
  o+=die(cx-42,cy+152,48,P6,-8)+die(cx+42,cy+152,48,P3,10);
  return [svg(S,S,o),S,S];}

for(const [name,fn,k] of [['ticket',ticket,2],['ludo',ludo,2],['draw',draw,2],['biz',biz,2]]){const [x,W,H]=fn();const html=path.join(OUT,name+'.html');
  fs.writeFileSync(html,`<html><body style="margin:0;background:transparent">${x.replace('<svg ',`<svg width="${W*k}" height="${H*k}" `)}</body></html>`);
  execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+Math.round(W*k)+','+Math.round(H*k),'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');
