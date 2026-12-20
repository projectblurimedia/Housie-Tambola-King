// PK02 Kisses Valentine — the rest of the pack, in the approved PK02 look (berry velvet, rose-gold, lipstick kisses)
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const src=fs.readFileSync(path.join(__dirname,'pk02v.cjs'),'utf8');
const helpers=src.slice(src.indexOf('const UP='),src.indexOf('// ---------- HOME RUN'));
const helpersAll=helpers.replace('function ticket(){','function ticketAll(){').replace('st=new Set([3,24,51,15,58,64,27,79])','st={has:()=>true}');
const H=new Function(helpers+helpersAll.slice(helpersAll.indexOf('function ticketAll'))+';return {UP,LO,LIPS,kiss,seal,DEFS,ticket,ticketAll,rnd:()=>rnd(),setSeed:v=>{seed=v}};')();
const {LIPS,kiss,seal,ticket}=H;
const OUT=path.join(__dirname,'pk02all');fs.mkdirSync(OUT,{recursive:true});
const SER='Cambria, Georgia, serif',SANS='Segoe UI, Arial, sans-serif';
const X=`<linearGradient id="rgt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1EA"/><stop offset=".5" stop-color="#F6C9B8"/><stop offset="1" stop-color="#D89A96"/></linearGradient>
<linearGradient id="pinkC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF5C93"/><stop offset="1" stop-color="#B0104C"/></linearGradient>
<linearGradient id="plumC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C2185B"/><stop offset="1" stop-color="#5A0A3C"/></linearGradient>
<radialGradient id="lipG" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#FF7AA6"/><stop offset=".55" stop-color="#E0105A"/><stop offset="1" stop-color="#7A0636"/></radialGradient>
<radialGradient id="wglow2" cx=".5" cy=".3" r=".6"><stop offset="0" stop-color="#FF3D7F" stop-opacity=".5"/><stop offset="1" stop-color="#FF3D7F" stop-opacity="0"/></radialGradient>
<pattern id="kissP" width="46" height="40" patternUnits="userSpaceOnUse"><g transform="translate(23 20) rotate(-12) scale(.62)" opacity=".13"><path d="M-11 0C-8-3.5-5-6-2.5-5C-1.2-4.6-.4-4 0-3.4C.4-4 1.2-4.6 2.5-5C5-6 8-3.5 11 0C7.6 5.6 3.8 7.4 0 7.4C-3.8 7.4-7.6 5.6-11 0Z" fill="#FF8DB5"/></g></pattern>`;
const svg=(W,Hh,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}"><defs>${H.DEFS}${X}</defs>${body}</svg>`;
const rgText=(x,y,t,fs,anchor='middle',ls=0,w=800)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central" font-family="${SER}" font-weight="${w}" font-size="${fs}" letter-spacing="${ls}" fill="url(#rgt)" stroke="#3E0729" stroke-width="${fs*.06}" paint-order="stroke">${t}</text>`;
// berry velvet panel in a rose-gold frame
const panel=(x,y,w,h,r=18,b=6)=>`<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#rg)"/></g><rect x="${x+b}" y="${y+b}" width="${w-2*b}" height="${h-2*b}" rx="${r-b*.6}" fill="url(#berry)"/><rect x="${x+b}" y="${y+b}" width="${w-2*b}" height="${h-2*b}" rx="${r-b*.6}" fill="url(#kissP)"/><rect x="${x+b}" y="${y+b}" width="${w-2*b}" height="${h-2*b}" rx="${r-b*.6}" fill="url(#satin)"/><rect x="${x+b}" y="${y+b}" width="${w-2*b}" height="${h-2*b}" rx="${r-b*.6}" fill="#000" filter="url(#grain)"/>`;
// glossy lips token (like the Home Run token)
const lips=(x,y,s,fill='url(#lipG)')=>`<g transform="translate(${x} ${y}) scale(${s/22})"><path d="${LIPS}" fill="${fill}" stroke="#FFE1EA" stroke-width=".7"/><path d="M-11 0C-7-.6-3-1 0-.2C3-1 7-.6 11 0" stroke="#6E0630" stroke-width=".9" fill="none"/><path d="M-7-2.6C-5-4.2-3-4.2-1.8-3.4" stroke="#fff" stroke-width="1.1" opacity=".7" fill="none" stroke-linecap="round"/><path d="M-4 4.2C-1 5.3 2 5.3 4.5 4.3" stroke="#fff" stroke-width=".8" opacity=".45" fill="none" stroke-linecap="round"/></g>`;
const items={};

// 1 App theme
items.theme=()=>{const W=300,Hh=600;H.setSeed(3);let b=`<rect width="${W}" height="${Hh}" rx="34" fill="#160210"/><rect x="8" y="8" width="${W-16}" height="${Hh-16}" rx="28" fill="#FFF6F9"/>`;
 b+=`<clipPath id="scr"><rect x="8" y="8" width="${W-16}" height="${Hh-16}" rx="28"/></clipPath><g clip-path="url(#scr)">`;
 b+=`<rect x="8" y="8" width="${W-16}" height="150" fill="url(#berry)"/><rect x="8" y="8" width="${W-16}" height="150" fill="url(#kissP)"/><rect x="8" y="156" width="${W-16}" height="2.5" fill="url(#rg)"/>`;
 b+=`<circle cx="40" cy="62" r="17" fill="url(#rg)"/><circle cx="40" cy="62" r="14.5" fill="#3E0729"/>${lips(40,62,22)}`;
 b+=rgText(150,58,'HOUSIE',22)+rgText(150,84,'TAMBOLA KING',15);
 b+=`<circle cx="262" cy="62" r="16" fill="url(#rg)"/><circle cx="262" cy="62" r="13.5" fill="#FFD6E3"/><text x="262" y="63" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="13" fill="#7A1050">R</text>`;
 b+=`<rect x="214" y="86" width="70" height="20" rx="10" fill="#2A0420" stroke="url(#rg)"/><circle cx="227" cy="96" r="6" fill="url(#rg)"/><text x="253" y="97" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="10" fill="#FFE1EA">1.2K</text>`;
 const card=(x,y,w,h,g,t,icon)=>`<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="url(#${g})"/></g><rect x="${x}" y="${y}" width="${w}" height="${h/2}" rx="16" fill="url(#shine)" opacity=".3"/><rect x="${x+.5}" y="${y+.5}" width="${w-1}" height="${h-1}" rx="15.5" fill="none" stroke="#FFD6E3" stroke-opacity=".6"/>${kiss(x+w-28,y+26,30,'#fff',-14,.2,0)}<rect x="${x+12}" y="${y+12}" width="30" height="30" rx="9" fill="#fff" fill-opacity=".22"/><text x="${x+27}" y="${y+28}" text-anchor="middle" dominant-baseline="central" font-size="16" fill="#fff" font-family="${SANS}" font-weight="700">${icon}</text><text x="${x+12}" y="${y+h-22}" font-family="${SANS}" font-weight="700" font-size="15" fill="#fff">${t}</text>`;
 b+=card(22,176,124,96,'pinkC','Create Room','+')+card(154,176,124,96,'plumC','Join Room','→');
 b+=`<text x="24" y="300" font-family="${SANS}" font-weight="700" font-size="14" fill="#3E0729">My rooms</text><rect x="24" y="308" width="40" height="2.5" rx="1" fill="url(#rg)"/>`;
 const room=(y,t,s,live)=>`<g filter="url(#sh)"><rect x="22" y="${y}" width="256" height="62" rx="14" fill="#fff"/></g><rect x="22.5" y="${y+.5}" width="255" height="61" rx="13.5" fill="none" stroke="#F6C9D6"/><rect x="34" y="${y+11}" width="40" height="40" rx="12" fill="url(#berry)"/>${lips(54,y+31,22)}<text x="86" y="${y+26}" font-family="${SANS}" font-weight="700" font-size="13" fill="#2A0420">${t}</text><text x="86" y="${y+44}" font-family="${SANS}" font-size="11" fill="#9A5A78">${s}</text><rect x="${live?222:214}" y="${y+21}" width="${live?44:52}" height="20" rx="10" fill="${live?'#E0105A':'#F8DCE6'}"/><text x="${live?244:240}" y="${y+31.5}" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="10" fill="${live?'#fff':'#8A2A55'}">${live?'LIVE':'Series'}</text>`;
 b+=room(322,'Kisses Housie','8 players · Game 3',1)+room(394,'Family Night','5 players · Lobby',0)+room(466,'Kitty Party','12 players · Ended',0);
 b+=`<rect x="22" y="540" width="256" height="40" rx="12" fill="url(#berry)" stroke="url(#rg)"/>${lips(44,560,20)}<text x="64" y="561" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="12" fill="#FFE1EA">Daily bonus · 2 of 5</text>`;
 b+=`</g>`;return [svg(W,Hh,b),W,Hh];};

// 2 Profile ring: rose-gold ring set with glossy lips, a kiss seal on top, ribbon below
items.ring=()=>{const W=260,Hh=260,c=130;let b='';
 b+=`<circle cx="${c}" cy="${c}" r="98" fill="url(#rg)" filter="url(#sh)"/><circle cx="${c}" cy="${c}" r="92" fill="url(#berry)"/><circle cx="${c}" cy="${c}" r="92" fill="url(#kissP)"/><circle cx="${c}" cy="${c}" r="80" fill="url(#rg)"/>`;
 for(let i=0;i<12;i++){if(i===0)continue;const a=i/12*Math.PI*2-Math.PI/2;const x=c+Math.cos(a)*86,y=c+Math.sin(a)*86;b+=`<g transform="rotate(${a*180/Math.PI+90} ${x} ${y})">${lips(x,y,i%3===0?16:11)}</g>`;}
 b+=`<circle cx="${c}" cy="${c}" r="74" fill="#FFD6E3"/><circle cx="${c}" cy="${c-18}" r="26" fill="#D98AA6"/><path d="M${c-50} ${c+62} Q${c} ${c-6} ${c+50} ${c+62}" fill="#D98AA6"/><circle cx="${c}" cy="${c}" r="74" fill="none" stroke="#7A3A4A" stroke-width="2"/>`;
 b+=seal(c,c-98,24,`<g transform="translate(${c} ${c-98}) scale(1.05)"><path d="${LIPS}" fill="#FFC2D1" opacity=".9"/></g>`);
 b+=`<path d="M${c-60} ${c+90} Q${c} ${c+112} ${c+60} ${c+90}" stroke="url(#rg)" stroke-width="10" fill="none" stroke-linecap="round"/>${lips(c,c+101,22)}`;
 return [svg(W,Hh,b),W,Hh];};

// 3 Name badge "Sweet Kiss"
items.badge=()=>{const W=300,Hh=90;let b=`<g filter="url(#sh)"><rect x="10" y="18" width="280" height="54" rx="27" fill="url(#rg)"/></g><linearGradient id="bdg2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7A1050"/><stop offset=".5" stop-color="#D81B60"/><stop offset="1" stop-color="#7A1050"/></linearGradient><rect x="13" y="21" width="274" height="48" rx="24" fill="url(#bdg2)"/><rect x="13" y="21" width="274" height="48" rx="24" fill="url(#kissP)"/><rect x="13" y="21" width="274" height="22" rx="11" fill="url(#shine)" opacity=".4"/>`;
 b+=`<circle cx="45" cy="45" r="19" fill="url(#rg)"/><circle cx="45" cy="45" r="16" fill="#3E0729"/>${lips(45,45,24)}<text x="164" y="46" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="24" fill="#FFF1F5" stroke="#4A0830" stroke-width="1.2" paint-order="stroke" letter-spacing="1">Sweet Kiss</text>`;
 return [svg(W,Hh,b),W,Hh];};

// 4 Winner card with the PK02 ticket (every number kissed = Full Housie)
const ticketBody=()=>{const s=H.ticketAll()[0];const W=+s.match(/viewBox="0 0 (\d+) (\d+)"/)[1],Hh=+s.match(/viewBox="0 0 (\d+) (\d+)"/)[2];return [s.replace(/^<svg[^>]*><defs>[\s\S]*?<\/defs>/,'').replace(/<\/svg>$/,''),W,Hh];};
items.win=()=>{const W=420,Hh=640;H.setSeed(11);let b=`<rect width="${W}" height="${Hh}" fill="#160210"/><rect width="${W}" height="${Hh}" fill="url(#kissP)"/>`;
 b+=`${panel(30,70,360,520,26,10)}<rect x="40" y="80" width="340" height="500" rx="18" fill="url(#wglow2)"/>`;
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;b+=`<path d="M210 220 L${210+Math.cos(a)*260} ${220+Math.sin(a)*260} L${210+Math.cos(a+.09)*260} ${220+Math.sin(a+.09)*260}Z" fill="#FFD6E3" opacity=".06"/>`;}
 // big glossy lips with a rose-gold crown
 b+=`<g filter="url(#sh)"><path d="M168 176 L162 140 L186 156 L210 128 L234 156 L258 140 L252 176Z" fill="url(#rg)"/><rect x="164" y="172" width="92" height="12" rx="4" fill="url(#rg)"/></g>${lips(210,152,14)}`;
 b+=`<ellipse cx="210" cy="236" rx="74" ry="30" fill="#FF3D7F" opacity=".25"/>${lips(210,232,128)}`;
 b+=rgText(210,310,'CONGRATULATIONS!',30);
 b+=`<rect x="64" y="340" width="292" height="74" rx="16" fill="#1C0414" stroke="url(#rg)" stroke-width="1.6"/><circle cx="104" cy="377" r="24" fill="url(#rg)"/><circle cx="104" cy="377" r="21" fill="#FFD6E3"/><text x="104" y="378" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="18" fill="#7A1050">R</text><text x="142" y="368" font-family="${SANS}" font-weight="700" font-size="20" fill="#FFF1F5">Ravi</text><text x="142" y="392" font-family="${SANS}" font-size="14" fill="#F6B2C8">Full Housie</text><rect x="268" y="362" width="76" height="30" rx="15" fill="url(#rg)"/><text x="306" y="378" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="800" font-size="15" fill="#3E0729">₹250</text>`;
 {H.setSeed(5);const [tb,tw,th]=ticketBody();const w=300,sc=w/tw,h=th*sc;b+=`<g transform="translate(${(W-w)/2} 428) scale(${sc})">${tb}</g>`;}
 b+=`<g filter="url(#sh)"><path d="M110 60 L310 60 L326 78 L310 96 L110 96 L94 78Z" fill="url(#rg)"/></g><text x="210" y="79" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="17" letter-spacing="3" fill="#3E0729">FULL HOUSIE</text>${lips(124,78,22,'url(#lipG)')}${lips(296,78,22,'url(#lipG)')}`;
 b+=`<circle cx="356" cy="114" r="16" fill="#1C0414" stroke="url(#rg)" stroke-width="1.5"/><path d="M350 108 L362 120 M362 108 L350 120" stroke="#FFE1EA" stroke-width="2.2" stroke-linecap="round"/>`;
 b+=lips(70,566,30)+lips(350,566,30);
 return [svg(W,Hh,b),W,Hh];};

// Colour Rush: card back + faces in the ticket look (berry velvet, colour only on the borders)
const COL={r:['#FF5A7A','#C3123A'],y:['#FFD66B','#D89B12'],g:['#43D18A','#0F8A4E'],b:['#5AA8FF','#1F5FD1']};
const back=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><rect x="-38" y="-56" width="76" height="112" rx="9" fill="url(#rg)"/><rect x="-34" y="-52" width="68" height="104" rx="7" fill="url(#berry)"/><rect x="-34" y="-52" width="68" height="104" rx="7" fill="url(#kissP)"/><rect x="-29" y="-47" width="58" height="94" rx="5" fill="none" stroke="url(#rg)" stroke-width=".8"/><g transform="translate(0 -4)"><circle cx="0" cy="-2" r="19" fill="url(#rg)"/><circle cx="0" cy="-2" r="16" fill="#2A0420"/>${lips(0,-2,24)}<path d="M-12 23 L12 23 L16 30 L12 37 L-12 37 L-16 30Z" fill="url(#rg)"/><text x="0" y="30.5" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="8.5" letter-spacing="1.5" fill="#3E0729">RUSH</text></g></g>`;
const face=(x,y,r,c,v)=>{const wild=c==='w';const id=`fc${c}`;const band=wild?'url(#wildB)':`url(#${id})`,glow=wild?'#FF5C93':COL[c][0],lt=wild?'#FFE1EA':COL[c][0];
 return `<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><rect x="-38" y="-56" width="76" height="112" rx="9" fill="url(#rg)"/><rect x="-35" y="-53" width="70" height="106" rx="7" fill="url(#berry)"/><rect x="-35" y="-53" width="70" height="106" rx="7" fill="url(#kissP)"/><rect x="-32" y="-50" width="64" height="100" rx="6" fill="none" stroke="${glow}" stroke-width="7.5" opacity=".5"/><rect x="-32" y="-50" width="64" height="100" rx="6" fill="none" stroke="${band}" stroke-width="3.6"/><rect x="-32" y="-50" width="64" height="100" rx="6" fill="none" stroke="#fff" stroke-width=".7" opacity=".35"/><rect x="-27" y="-45" width="54" height="90" rx="4" fill="none" stroke="url(#rg)" stroke-width=".7" opacity=".8"/>${kiss(0,0,62,wild?'#FF2E6E':COL[c][1],-6,.95,.14)}<text x="0" y="1" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="22" fill="#fff" filter="url(#tsh)">${v}</text><text x="-23" y="-36" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="12" fill="${lt}">${v}</text><text x="23" y="36" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="12" fill="${lt}" transform="rotate(180 23 36)">${v}</text></g>`;};
items.rush=()=>{const W=620,Hh=420;let b=`<linearGradient id="wildB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF5A7A"/><stop offset=".33" stop-color="#FFD66B"/><stop offset=".66" stop-color="#43D18A"/><stop offset="1" stop-color="#5AA8FF"/></linearGradient>`;
 for(const c of 'rygb')b+=`<linearGradient id="fc${c}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${COL[c][0]}"/><stop offset="1" stop-color="${COL[c][1]}"/></linearGradient>`;
 b+=`<rect width="${W}" height="${Hh}" rx="24" fill="url(#rg)"/><rect x="6" y="6" width="${W-12}" height="${Hh-12}" rx="20" fill="#1A0312"/>`;
 // oval table: rose-gold rim, plum leather rail with pearl studs, berry felt with kiss pattern
 b+=`<ellipse cx="300" cy="200" rx="262" ry="160" fill="#000" opacity=".4"/><ellipse cx="300" cy="196" rx="262" ry="160" fill="url(#rg)"/><ellipse cx="300" cy="196" rx="252" ry="150" fill="#4A0A30"/><ellipse cx="300" cy="196" rx="226" ry="128" fill="url(#rg)"/><ellipse cx="300" cy="196" rx="222" ry="124" fill="url(#berry)"/><ellipse cx="300" cy="196" rx="222" ry="124" fill="url(#kissP)"/><ellipse cx="300" cy="196" rx="206" ry="110" fill="none" stroke="url(#rg)" stroke-width=".8" opacity=".6"/>`;
 for(let i=0;i<22;i++){const a=i/22*Math.PI*2;b+=`<circle cx="${300+Math.cos(a)*239}" cy="${196+Math.sin(a)*139}" r="3.2" fill="#FFF1F5"/><circle cx="${300+Math.cos(a)*239-1}" cy="${196+Math.sin(a)*139-1}" r="1.1" fill="#fff"/>`;}
 b+=rgText(300,286,'COLOUR RUSH',15,'middle',5);
 b+=`<path d="M232 160 A78 60 0 0 1 368 160" stroke="url(#rg)" stroke-width="2.4" fill="none"/><path d="M362 150 l10 12 l-14 2z" fill="url(#rg)"/><path d="M368 232 A78 60 0 0 1 232 232" stroke="url(#rg)" stroke-width="2.4" fill="none"/><path d="M238 242 l-10 -12 l14 -2z" fill="url(#rg)"/>`;
 b+=back(140,190,-8)+back(146,186,-2)+back(152,182,4);
 b+=`<text x="148" y="262" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="12" fill="#F6B2C8">DRAW PILE</text>`;
 b+=face(290,196,-10,'g','4')+face(306,192,6,'r','7');
 [['b','2',-24],['y','5',-14],['g','9',-4],['r','+2',6],['w','W',16],['r','⇄',26]].forEach(([c,v,r],i)=>b+=face(446+i*21,330+Math.abs(i-2.5)*4,r,c,v));
 return [svg(W,Hh,b),W,Hh];};

// Show card back
items.show=()=>{const W=200,Hh=290;H.setSeed(9);let b=`<g filter="url(#sh)"><rect x="6" y="6" width="188" height="278" rx="16" fill="url(#rg)"/></g><rect x="12" y="12" width="176" height="266" rx="12" fill="url(#berry)"/><rect x="12" y="12" width="176" height="266" rx="12" fill="url(#kissP)"/><rect x="12" y="12" width="176" height="266" rx="12" fill="url(#satin)"/>`;
 b+=`<rect x="22" y="22" width="156" height="246" rx="9" fill="none" stroke="url(#rg)" stroke-width="1.4"/><rect x="27" y="27" width="146" height="236" rx="7" fill="none" stroke="url(#rg)" stroke-width=".6" opacity=".7"/>`;
 b+=`<circle cx="100" cy="145" r="46" fill="url(#rg)"/><circle cx="100" cy="145" r="41" fill="#2A0420"/>${lips(100,145,62)}`;
 [[38,38],[162,38],[38,252],[162,252]].forEach(([x,y],i)=>b+=lips(x,y,16));
 return [svg(W,Hh,b),W,Hh];};

// Find the Spy card: a pink love-letter envelope, sealed with a kiss, TOP SECRET ribbon
items.spy=()=>{const W=320,Hh=220;H.setSeed(4);let b=`<g filter="url(#sh)"><rect x="6" y="6" width="308" height="208" rx="14" fill="url(#rg)"/></g><rect x="11" y="11" width="298" height="198" rx="11" fill="url(#berry)"/><rect x="11" y="11" width="298" height="198" rx="11" fill="url(#kissP)"/>`;
 b+=`<path d="M11 22 L160 126 L309 22" fill="none" stroke="url(#rg)" stroke-width="1.6"/><path d="M11 22 L160 120 L309 22 L309 11 L11 11Z" fill="#5A0A3C" opacity=".55"/><path d="M11 209 L128 120 M309 209 L192 120" stroke="url(#rg)" stroke-width="1" opacity=".55"/>`;
 b+=`<rect x="18" y="18" width="284" height="184" rx="8" fill="none" stroke="url(#rg)" stroke-width=".7" opacity=".6"/>`;
 b+=`<text x="160" y="38" text-anchor="middle" font-family="${SER}" font-style="italic" font-size="13" fill="#F6B2C8">sealed with a kiss</text>`;
 b+=seal(160,118,34,`<g transform="translate(160 118) scale(1.9)"><path d="${LIPS}" fill="#FFC2D1" opacity=".9"/></g>`);
 const ry=176;b+=`<path d="M58 ${ry-12} L44 ${ry-12} L52 ${ry} L44 ${ry+12} L58 ${ry+12}Z" fill="#7A1050"/><path d="M262 ${ry-12} L276 ${ry-12} L268 ${ry} L276 ${ry+12} L262 ${ry+12}Z" fill="#7A1050"/><g filter="url(#sh)"><rect x="56" y="${ry-15}" width="208" height="30" rx="6" fill="url(#rg)"/></g><rect x="60" y="${ry-11}" width="200" height="22" rx="4" fill="url(#plumC)"/>${rgText(160,ry,'TOP SECRET',14,'middle',3)}`;
 return [svg(W,Hh,b),W,Hh];};

for(const [name,fn] of Object.entries(items)){const [s,w,h]=fn();const k=2;const W=w*k,Hh=h*k;const html=path.join(OUT,name+'.html');
 fs.writeFileSync(html,`<html><body style="margin:0;background:transparent">${s.replace('<svg ','<svg style="width:'+W+'px;height:'+Hh+'px;display:block" ')}</body></html>`);
 execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+W+','+Hh,'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');
