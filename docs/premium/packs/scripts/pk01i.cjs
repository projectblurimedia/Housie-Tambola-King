const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const OUT=path.join(__dirname,'pk01');
const H='M0,7 C-1.2,6 -10,0.5 -10,-4.6 C-10,-8.6 -6.4,-10.6 -3.4,-9.9 C-1.8,-9.5 -0.6,-8.4 0,-7.3 C0.6,-8.4 1.8,-9.5 3.4,-9.9 C6.4,-10.6 10,-8.6 10,-4.6 C10,0.5 1.2,6 0,7Z';
const heart=(x,y,s,fill,extra='')=>`<path d="${H}" transform="translate(${x} ${y}) scale(${s/20})" fill="${fill}" ${extra}/>`;
// heart path box: y -10..7, visual centre ~ -1.8 -> shift so the heart's middle sits on (x,y)
const hc=(x,y,s,fill,extra)=>heart(x,y+s*0.1,s,fill,extra);
const DEFS=`<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF4C8"/><stop offset=".25" stop-color="#E2B65A"/><stop offset=".5" stop-color="#8F6420"/><stop offset=".7" stop-color="#F4D58A"/><stop offset="1" stop-color="#A8792A"/></linearGradient>
<linearGradient id="goldt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1C2"/><stop offset=".55" stop-color="#D9AE55"/><stop offset="1" stop-color="#8A5E1C"/></linearGradient>
<radialGradient id="ruby" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#FF8DA4"/><stop offset=".4" stop-color="#E0143E"/><stop offset=".8" stop-color="#9A0A27"/><stop offset="1" stop-color="#5E0416"/></radialGradient>
<radialGradient id="vel" cx=".5" cy=".42" r=".8"><stop offset="0" stop-color="#6A1428"/><stop offset=".6" stop-color="#3A0A16"/><stop offset="1" stop-color="#1E050B"/></radialGradient>
<radialGradient id="ivory" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#FFFDF8"/><stop offset=".7" stop-color="#F6EBDA"/><stop offset="1" stop-color="#E4D2B6"/></radialGradient>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .18 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="pgrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .45 0 0 0 0 .32 0 0 0 0 .18 0 0 0 .07 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<linearGradient id="sheen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><filter id="sh" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="1.4" stdDeviation="1.4" flood-color="#000" flood-opacity=".5"/></filter>
<filter id="emb"><feDropShadow dx="0" dy="1" stdDeviation=".4" flood-color="#000" flood-opacity=".8"/></filter>`;
// smooth glossy ruby heart centred on (x,y)
const gem=(x,y,s,sh=true)=>`<g ${sh?'filter="url(#sh)"':''}>${hc(x,y,s,'url(#ruby)',`stroke="url(#gold)" stroke-width="${1.4*20/s}"`)}</g><path d="M${x-s*.36} ${y-s*.12} Q${x-s*.33} ${y-s*.34} ${x-s*.12} ${y-s*.33}" stroke="#fff" stroke-width="${s*.06}" stroke-linecap="round" fill="none" opacity=".7"/>`;
const frame=(W,Hh,r,b)=>`<rect width="${W}" height="${Hh}" rx="${r}" fill="#3A2408"/><rect x="1.5" y="1.5" width="${W-3}" height="${Hh-3}" rx="${r-1}" fill="url(#gold)"/><rect x="${b}" y="${b}" width="${W-2*b}" height="${Hh-2*b}" rx="${r-b*.6}" fill="url(#vel)"/><rect x="${b}" y="${b}" width="${W-2*b}" height="${Hh-2*b}" rx="${r-b*.6}" fill="#000" filter="url(#grain)"/>`;
const svg=(vb,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"><defs>${DEFS}</defs>${body}</svg>`;

// ---------- HOUSIE TICKET ----------
function ticket(){
  const rows=[[3,0,24,0,45,51,0,72,0],[0,15,0,33,0,58,64,0,88],[8,0,27,39,0,0,67,79,0]],st=new Set([3,24,51,15,58,64,27,79]);
  const cw=56,x0=34,y0=34,W=x0*2+9*cw,Hh=y0*2+3*cw;
  let o=frame(W,Hh,18,10)+`<rect x="18" y="18" width="${W-36}" height="${Hh-36}" rx="8" fill="none" stroke="url(#gold)" stroke-width="1"/>`;
  [1,2].forEach(i=>o+=`<path d="M${x0+8} ${y0+i*cw}H${x0+9*cw-8}" stroke="url(#gold)" stroke-width=".6" stroke-dasharray="1 4" opacity=".7"/>`);
  rows.forEach((r,ri)=>r.forEach((n,ci)=>{const x=x0+ci*cw+cw/2,y=y0+ri*cw+cw/2;
    if(!n){o+=hc(x,y,9,'none','stroke="#C9A14A" stroke-width="2" opacity=".25"');return;}
    if(st.has(n)){o+=`<circle cx="${x}" cy="${y}" r="24" fill="#E0143E" opacity=".12"/>`+gem(x,y,46)+`<text x="${x}" y="${y}" dominant-baseline="central" text-anchor="middle" font-family="Cambria, Times New Roman" font-weight="700" font-size="18" fill="#FFF6E6" filter="url(#emb)">${n}</text>`;return;}
    o+=`<text x="${x}" y="${y}" dominant-baseline="central" text-anchor="middle" font-family="Cambria, Times New Roman" font-weight="700" font-size="25" fill="url(#goldt)" filter="url(#emb)">${n}</text>`;}));
  o+=`<g transform="translate(${W/2} 10)"><rect x="-26" y="-7" width="52" height="14" rx="7" fill="url(#gold)"/>${hc(0,0,10,'#8E0A24')}</g>`;
  return [svg(`0 0 ${W} ${Hh}`,o),W,Hh];
}

// ---------- DRAW & GUESS ----------
function draw(){
  const W=600,Hh=520,px=26,py=74,pw=W-52,ph=330;
  let o=frame(W,Hh,24,10);
  // word plate with hint letters
  o+=`<rect x="18" y="18" width="${W-36}" height="${Hh-36}" rx="16" fill="none" stroke="url(#gold)" stroke-width=".8" opacity=".7"/>`;
  o+=`<g filter="url(#sh)"><circle cx="52" cy="40" r="19" fill="#1E050B" stroke="url(#gold)" stroke-width="2"/><circle cx="${W-52}" cy="40" r="19" fill="#1E050B" stroke="url(#gold)" stroke-width="2"/></g><path d="M${W-52} 23 A17 17 0 1 1 ${W-68.2} 45" stroke="#E0143E" stroke-width="3" fill="none" stroke-linecap="round"/><text x="${W-52}" y="41" dominant-baseline="central" text-anchor="middle" font-family="Cambria" font-weight="700" font-size="16" fill="url(#goldt)">45</text><text x="52" y="41" dominant-baseline="central" text-anchor="middle" font-family="Cambria" font-weight="700" font-size="13" fill="url(#goldt)">1/3</text>`;
  o+=`<g filter="url(#sh)"><rect x="${W/2-120}" y="20" width="240" height="40" rx="20" fill="#1E050B" stroke="url(#gold)" stroke-width="2"/></g>`;
  'H _ _ R T'.split(' ').forEach((c,i)=>{const x=W/2-72+i*36;o+=c==='_'?`<rect x="${x-10}" y="48" width="20" height="2.5" rx="1" fill="url(#gold)"/>`:`<text x="${x}" y="40" dominant-baseline="central" text-anchor="middle" font-family="Georgia" font-weight="700" font-size="22" fill="url(#goldt)">${c}</text>`;});
  o+=hc(W/2-140,40,14,'url(#ruby)','stroke="url(#gold)" stroke-width="1.4"')+hc(W/2+140,40,14,'url(#ruby)','stroke="url(#gold)" stroke-width="1.4"');
  // paper
  o+=`<g filter="url(#sh)"><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="10" fill="#FBF4EA"/></g><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="10" fill="#000" filter="url(#pgrain)"/>`;
  o+=hc(px+pw/2,py+ph/2,190,'#B5122C','opacity=".045"')+`<rect x="${px}" y="${py}" width="${pw}" height="${ph*.35}" rx="10" fill="url(#sheen)"/>`;
  o+=`<rect x="${px+9}" y="${py+9}" width="${pw-18}" height="${ph-18}" rx="5" fill="none" stroke="url(#gold)" stroke-width="1.3"/><rect x="${px+14}" y="${py+14}" width="${pw-28}" height="${ph-28}" rx="3" fill="none" stroke="url(#gold)" stroke-width=".5" opacity=".7"/>`;
  // gold corner filigree (two curls + tiny heart)
  [[0,0,1,1],[1,0,-1,1],[0,1,1,-1],[1,1,-1,-1]].forEach(([a,b,sx,sy])=>{const cx=px+9+a*(pw-18),cy=py+9+b*(ph-18);
    o+=`<g transform="translate(${cx} ${cy}) scale(${sx} ${sy})"><path d="M0 26 C2 12 12 2 26 0" stroke="url(#gold)" stroke-width="2" fill="none"/><path d="M8 30 C10 18 18 10 30 8" stroke="url(#gold)" stroke-width="1" fill="none" opacity=".8"/><circle cx="0" cy="26" r="2" fill="url(#gold)"/><circle cx="26" cy="0" r="2" fill="url(#gold)"/></g>`+hc(cx+sx*13,cy+sy*13,9,'url(#ruby)');});
  // doodle: house + heart balloon, ruby ink with a gold sparkle trail
  o+=`<g fill="none" stroke="#B5122C" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"><path d="M150 360 V280 L230 220 L310 280 V360 Z"/><path d="M210 360 V310 H250 V360"/><path d="M405 360 C400 320 425 290 415 250"/><path d="${H}" transform="translate(415 220) scale(3.2)" stroke-width="2"/></g>`;
  for(let i=0;i<30;i++){const r1=Math.abs(Math.sin(i*12.9898)*43758.5453)%1,r2=Math.abs(Math.sin(i*78.233)*12345.678)%1;const x=330+r1*170,y=150+r2*130;o+=`<path d="M${x} ${y-3}L${x+.8} ${y-.8}L${x+3} ${y}L${x+.8} ${y+.8}L${x} ${y+3}L${x-.8} ${y+.8}L${x-3} ${y}L${x-.8} ${y-.8}Z" fill="url(#gold)" opacity=".8"/>`;}
  // tool tray
  const ty=446;
  o+=`<rect x="${px}" y="${ty-30}" width="${pw}" height="60" rx="30" fill="#1E050B" stroke="url(#gold)" stroke-width="1.5"/>`;
  const cols=['#B5122C','#E0143E','#F47A97','#6E1A45','#D9A441','#1A1A1A','#FBF4EA'];
  cols.forEach((c,i)=>{const x=px+34+i*44;o+=hc(x,ty,28,c,'stroke="url(#gold)" stroke-width="1.4"')+`<path d="M${x-8} ${ty-5} Q${x-7} ${ty-10} ${x-2} ${ty-10}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="${c==='#FBF4EA'?0:.6}"/>`;if(i===1)o+=hc(x,ty,38,'none','stroke="#FFF1C2" stroke-width="1.6"');});
  // gold tool buttons: brush, bucket, eraser, undo
  const tools=[
    `<path d="M-6 7 L5 -4 L8 -1 L-3 10 Z" fill="#1E050B"/><path d="M-6 7 C-9 7 -10 10 -9 11 C-7 11 -4 11 -3 10Z" fill="#1E050B"/>`,
    `<path d="M-7 -2 L0 -9 L7 -2 L0 5 Z" fill="none" stroke="#1E050B" stroke-width="2"/><path d="M8 2 C10 5 10 7 8 7 C6 7 6 5 8 2Z" fill="#1E050B"/>`,
    `<rect x="-8" y="-4" width="16" height="9" rx="2" fill="#1E050B" transform="rotate(-30)"/>`,
    `<path d="M-6 -1 A7 7 0 1 1 -4 6" stroke="#1E050B" stroke-width="2.2" fill="none"/><path d="M-9 -4 L-6 2 L-1 -2 Z" fill="#1E050B"/>`];
  tools.forEach((t,i)=>{const x=px+pw-150+i*40;o+=(i===0?`<circle cx="${x}" cy="${ty}" r="21" fill="#E0143E" opacity=".25"/><circle cx="${x}" cy="${ty}" r="19" fill="none" stroke="#FF5A7A" stroke-width="1.4"/>`:'')+`<g filter="url(#sh)"><circle cx="${x}" cy="${ty}" r="16" fill="url(#gold)"/></g><g transform="translate(${x} ${ty})">${t}</g>`;});
  return [svg(`0 0 ${W} ${Hh}`,o),W,Hh];
}

// ---------- HOME RUN ----------
function coin(x,y,c,dark,r=4.6){return `<g filter="url(#sh)"><circle cx="${x}" cy="${y}" r="${r}" fill="url(#gold)"/><circle cx="${x}" cy="${y}" r="${r*.78}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r*.78}" fill="url(#cshine)"/></g><circle cx="${x}" cy="${y}" r="${r*.62}" fill="none" stroke="url(#gold)" stroke-width="${r*.06}" stroke-dasharray="${r*.12} ${r*.1}"/>`+hc(x,y,r*.82,'url(#gold)')+`<ellipse cx="${x-r*.35}" cy="${y-r*.42}" rx="${r*.28}" ry="${r*.14}" transform="rotate(-30 ${x-r*.35} ${y-r*.42})" fill="#fff" opacity=".55"/>`;}
function die(x,y,s,face,rot){const p={6:[[.28,.25],[.72,.25],[.28,.5],[.72,.5],[.28,.75],[.72,.75]],3:[[.27,.27],[.5,.5],[.73,.73]]}[face];
  return `<g transform="rotate(${rot} ${x+s/2} ${y+s/2})"><ellipse cx="${x+s/2}" cy="${y+s+1.5}" rx="${s*.45}" ry="${s*.07}" fill="#000" opacity=".45"/><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s*.22}" fill="#2A0E18" stroke="url(#gold)" stroke-width="${s*.05}"/>`+p.map(([a,b])=>hc(x+a*s,y+b*s,s*.21,'url(#ruby)')+`<ellipse cx="${x+a*s-s*.035}" cy="${y+b*s-s*.035}" rx="${s*.03}" ry="${s*.016}" transform="rotate(-30 ${x+a*s-s*.035} ${y+b*s-s*.035})" fill="#fff" opacity=".7"/>`).join('')+'</g>';}
function ludo(){
  const cs=['#B5122C','#0E7A5A','#6E2A8C','#D6336C'];
  let o=`<radialGradient id="cshine" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></radialGradient><radialGradient id="dieface" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#FF5A7A"/><stop offset=".45" stop-color="#C0102F"/><stop offset="1" stop-color="#6A0519"/></radialGradient>`;
  o+=cs.map((c,i)=>`<linearGradient id="y${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('');
  o=`<defs>${o}</defs>`;
  // outer frame incl. tray area
  o+=`<g transform="translate(-16 -16)">${frame(182,232,12,4.6)}</g>`;
  o+=`<rect x="0" y="0" width="150" height="150" fill="#1E0F14"/>`;
  o+=`<rect x="10" y="70" width="50" height="10" fill="${cs[0]}"/><rect x="70" y="10" width="10" height="50" fill="${cs[1]}"/><rect x="90" y="70" width="50" height="10" fill="${cs[2]}"/><rect x="70" y="90" width="10" height="50" fill="${cs[3]}"/>`;
  o+=`<rect x="10" y="60" width="10" height="10" fill="${cs[0]}"/><rect x="80" y="10" width="10" height="10" fill="${cs[1]}"/><rect x="130" y="80" width="10" height="10" fill="${cs[2]}"/><rect x="60" y="130" width="10" height="10" fill="${cs[3]}"/>`;
  let g='';for(let x=60;x<=90;x+=10)g+=`M${x} 0V60M${x} 90V150`;for(let y=0;y<=60;y+=10)g+=`M60 ${y}H90`;for(let y=90;y<=150;y+=10)g+=`M60 ${y}H90`;for(let y=60;y<=90;y+=10)g+=`M0 ${y}H60M90 ${y}H150`;for(let x=0;x<=60;x+=10)g+=`M${x} 60V90`;for(let x=90;x<=150;x+=10)g+=`M${x} 60V90`;
  o+=`<path d="${g}" stroke="#C9A14A" stroke-width=".6" fill="none"/>`;
  // safe squares: a quiet engraved gold heart outline
  [[25,85],[65,25],[125,65],[85,125]].forEach(([x,y])=>o+=`<rect x="${x-4.6}" y="${y-4.6}" width="9.2" height="9.2" fill="#2C141C"/>`+hc(x,y,6.2,'none','stroke="url(#gold)" stroke-width="3"'));
  [[15,65],[85,15],[135,85],[65,135]].forEach(([x,y])=>o+=`<path d="M${x-2.5} ${y}H${x+2.5}M${x+.8} ${y-1.8}L${x+2.6} ${y}L${x+.8} ${y+1.8}" stroke="#FFF6E6" stroke-width=".9" fill="none" stroke-linecap="round" transform="rotate(${x<30?0:y<30?90:x>120?180:270} ${x} ${y})"/>`);
  const yard=[[0,0],[90,0],[90,90],[0,90]],home=[[2,2],[1,2],[2,2],[3,2]];
  yard.forEach(([x,y],k)=>{
    o+=`<rect x="${x}" y="${y}" width="60" height="60" fill="${cs[k]}"/><rect x="${x}" y="${y}" width="60" height="60" fill="url(#y${k})"/>`;
    o+=`<rect x="${x+8}" y="${y+8}" width="44" height="44" rx="9" fill="#14080C" stroke="url(#gold)" stroke-width="1.2"/>`;
    [[20,20],[40,20],[20,40],[40,40]].forEach(([a,b],t)=>{o+=`<circle cx="${x+a}" cy="${y+b}" r="6.4" fill="none" stroke="url(#gold)" stroke-width=".6" opacity=".6"/>`;if(t<home[k][0])o+=coin(x+a,y+b,cs[k]);});
  });
  // centre
  o+=`<polygon points="60,60 60,90 75,75" fill="${cs[0]}"/><polygon points="60,60 90,60 75,75" fill="${cs[1]}"/><polygon points="90,60 90,90 75,75" fill="${cs[2]}"/><polygon points="60,90 90,90 75,75" fill="${cs[3]}"/>`;
  o+=`<circle cx="75" cy="75" r="11" fill="#1E050B" stroke="url(#gold)" stroke-width="1"/>`+gem(75,75,15);
  o+=`<rect x="0" y="0" width="150" height="150" fill="none" stroke="url(#gold)" stroke-width="1.4"/>`;
  // tokens out on the track
  [[45,85,0],[35,65,0],[65,45,1],[115,65,2],[85,105,3],[75,135,3]].forEach(([x,y,k])=>o+=coin(x,y,cs[k]));
  // dice tray
  o+=`<rect x="10" y="162" width="130" height="42" rx="21" fill="#14080C" stroke="url(#gold)" stroke-width="1"/>`+die(43,172,26,6,-8)+die(81,170,26,3,9);
  return [svg('-16 -16 182 232',o),182,232];
}

for(const [name,fn,k] of [['ludo',ludo,6]]){
  const [s,w,h]=fn();const W=Math.round(w*k),Hh=Math.round(h*k);const html=path.join(OUT,name+'_f4.html');
  fs.writeFileSync(html,`<html><body style="margin:0;background:transparent">${s.replace('<svg ','<svg style="width:'+W+'px;height:'+Hh+'px;display:block" ')}</body></html>`);
  execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(OUT,name+'_f4.png'),'--window-size='+W+','+Hh,'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});
}
console.log('ok');
