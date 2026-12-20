// PK03 Royal Gold — the rest of the pack in the approved look (black lacquer + damask, polished gold, gold laurel coins, crimson accents)
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const src=fs.readFileSync(path.join(__dirname,'pk03v.cjs'),'utf8');
const helpers=src.slice(src.indexOf("const F="),src.indexOf('// ---------- HOME RUN'));
const allT=helpers.slice(helpers.indexOf('function ticket(){')).replace('function ticket(){','function ticketAll(){').replace('st=new Set([3,24,51,15,58,64,27,79])','st={has:()=>true}');
const H=new Function(helpers+allT+';return {F,DEFS,ground,frame,laurel,coin,die,P6,P3,fleuron,ticket,ticketAll};')();
const {F,ground,frame,laurel,coin}=H;
const OUT=path.join(__dirname,'pk03all');fs.mkdirSync(OUT,{recursive:true});
const SANS='Segoe UI, Arial, sans-serif';
const X=`<linearGradient id="goldBtn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1B8"/><stop offset=".28" stop-color="#F2C557"/><stop offset=".62" stop-color="#C08A1E"/><stop offset="1" stop-color="#E9BE58"/></linearGradient>
<linearGradient id="crimB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9E0F1C"/><stop offset="1" stop-color="#4A060D"/></linearGradient>
<linearGradient id="onyx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2C2418"/><stop offset="1" stop-color="#0B0804"/></linearGradient>
<linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="ruby" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#FF9A9A"/><stop offset=".45" stop-color="#D01A2A"/><stop offset="1" stop-color="#5A0610"/></radialGradient>
<radialGradient id="emer" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#9AF2C8"/><stop offset=".45" stop-color="#10915A"/><stop offset="1" stop-color="#053A22"/></radialGradient>
<radialGradient id="sapp" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#A8C8FF"/><stop offset=".45" stop-color="#2550C8"/><stop offset="1" stop-color="#0A1F5C"/></radialGradient>
<radialGradient id="pearl" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#F6EEDC"/><stop offset="1" stop-color="#BFAE8C"/></radialGradient>
<radialGradient id="wglow" cx=".5" cy=".32" r=".6"><stop offset="0" stop-color="#F5C76A" stop-opacity=".45"/><stop offset="1" stop-color="#F5C76A" stop-opacity="0"/></radialGradient>
<radialGradient id="ph" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#E7DCCB"/><stop offset="1" stop-color="#9C8F7A"/></radialGradient>
<linearGradient id="wildB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A3121F"/><stop offset=".33" stop-color="#B07A12"/><stop offset=".66" stop-color="#0F6B47"/><stop offset="1" stop-color="#1D3F94"/></linearGradient>`;
const svg=(W,Hh,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}"><defs>${H.DEFS}${X}</defs>${body}</svg>`;
const gText=(x,y,t,fs,ls=0,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central" font-family="${F}" font-weight="700" font-size="${fs}" letter-spacing="${ls}" fill="url(#goldt)" stroke="#1A1206" stroke-width="${fs*.05}" paint-order="stroke">${t}</text>`;
const glint=(x,y,r)=>`<path d="M${x} ${y-r}Q${x+r*.16} ${y-r*.16} ${x+r} ${y}Q${x+r*.16} ${y+r*.16} ${x} ${y+r}Q${x-r*.16} ${y+r*.16} ${x-r} ${y}Q${x-r*.16} ${y-r*.16} ${x} ${y-r}Z" fill="#FFF8E0"/>`;
// a gold frame for any box (not only full images)
const gbox=(x,y,w,h,r,b=5)=>`<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#gold)"/></g><rect x="${x+b*.45}" y="${y+b*.45}" width="${w-b*.9}" height="${h-b*.9}" rx="${r-b*.4}" fill="none" stroke="#5A3C0E" stroke-width=".8"/>${ground(x+b,y+b,w-2*b,h-2*b,r-b*.7)}<rect x="${x+b+3}" y="${y+b+3}" width="${w-2*b-6}" height="${h-2*b-6}" rx="${r-b}" fill="none" stroke="#C9A24E" stroke-width=".6" opacity=".7"/>`;
const items={};

// 1 App theme: black lacquer header, gold lettering, gold-edged cards
items.theme=()=>{const W=300,Hh=600;let b=`<rect width="${W}" height="${Hh}" rx="34" fill="#0B0804"/><clipPath id="scr"><rect x="8" y="8" width="${W-16}" height="${Hh-16}" rx="28"/></clipPath><g clip-path="url(#scr)">`;
 b+=ground(8,8,W-16,Hh-16,0)+`<rect x="8" y="8" width="${W-16}" height="150" fill="#000" opacity=".35"/><rect x="8" y="156" width="${W-16}" height="2.5" fill="url(#gold)"/>`;
 b+=coin(40,62,17)+gText(150,58,'HOUSIE',22,2)+gText(150,84,'TAMBOLA KING',14,1);
 b+=`<circle cx="262" cy="62" r="16" fill="url(#gold)"/><circle cx="262" cy="62" r="13.5" fill="#2A2014"/><text x="262" y="63" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="13" fill="#F5D489">R</text>`;
 b+=`<rect x="214" y="88" width="70" height="20" rx="10" fill="#1A1206" stroke="url(#gold)"/>${coin(227,98,7)}<text x="253" y="99" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="10" fill="#F5D489">1.2K</text>`;
 const card=(x,y,w,h,g,t,icon)=>{const gd=g==='goldBtn';return `<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="url(#gold)"/></g><rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="14" fill="url(#${g})"/><rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h/2}" rx="14" fill="url(#shine)" opacity=".18"/><g opacity=".22" transform="translate(${x+w-30} ${y+30})">${laurel(18,gd?'#5A3A08':'#F5D489')}</g><rect x="${x+12}" y="${y+12}" width="30" height="30" rx="9" fill="${gd?'url(#onyx)':'url(#gold)'}"/><text x="${x+27}" y="${y+28}" text-anchor="middle" dominant-baseline="central" font-size="16" fill="${gd?'#F5D489':'#2A1A04'}" font-family="${SANS}" font-weight="800">${icon}</text><text x="${x+12}" y="${y+h-22}" font-family="${SANS}" font-weight="700" font-size="15" fill="${gd?'#2A1A04':'#FFF3D6'}">${t}</text>`;};
 b+=card(22,176,124,96,'goldBtn','Create Room','+')+card(154,176,124,96,'onyx','Join Room','→');
 b+=`<text x="24" y="300" font-family="${SANS}" font-weight="700" font-size="14" fill="#F5D489">My rooms</text><rect x="24" y="308" width="40" height="2.5" rx="1" fill="url(#gold)"/>`;
 const room=(y,t,s,live)=>`<g filter="url(#sh)"><rect x="22" y="${y}" width="256" height="62" rx="14" fill="url(#gold)"/></g><rect x="23.5" y="${y+1.5}" width="253" height="59" rx="12.5" fill="url(#onyx)"/>${coin(54,y+31,19)}<text x="86" y="${y+26}" font-family="${SANS}" font-weight="700" font-size="13" fill="#FFF3D6">${t}</text><text x="86" y="${y+44}" font-family="${SANS}" font-size="11" fill="#C9A86A">${s}</text><rect x="${live?222:214}" y="${y+21}" width="${live?44:52}" height="20" rx="10" fill="${live?'url(#goldBtn)':'#2A2014'}" stroke="url(#gold)" stroke-width=".8"/><text x="${live?244:240}" y="${y+31.5}" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="10" fill="${live?'#2A1A04':'#F5D489'}">${live?'LIVE':'Series'}</text>`;
 b+=room(322,'Royal Housie','8 players · Game 3',1)+room(394,'Family Night','5 players · Lobby',0)+room(466,'Kitty Party','12 players · Ended',0);
 b+=`<rect x="22" y="540" width="256" height="40" rx="12" fill="url(#goldBtn)" stroke="#8A5A10"/>${coin(44,560,12)}<text x="64" y="561" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="12" fill="#2A1A04">Daily bonus · 2 of 5</text>`;
 return [svg(W,Hh,b+'</g>'),W,Hh];};

// 2 Profile ring: polished gold, black enamel band with gold laurel leaves, jewels, crown crest
items.ring=()=>{const W=300,Hh=336,c=[150,168],R=104;let b=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+28}" fill="url(#wglow)"/>`;
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+12}" fill="url(#gold)" filter="url(#sh)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R+12}" fill="none" stroke="#5A3C0E" stroke-width="1.2"/><circle cx="${c[0]}" cy="${c[1]}" r="${R+9.5}" fill="none" stroke="#FFF4D0" stroke-width="1.4" stroke-dasharray="0 6.2" stroke-linecap="round"/>`;
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+5}" fill="#0E0A05"/><circle cx="${c[0]}" cy="${c[1]}" r="${R+5}" fill="none" stroke="#5A3C0E" stroke-width=".8"/>`;
 // laurel leaves round the band
 for(let i=0;i<34;i++){const a=i/34*Math.PI*2-Math.PI/2;if(Math.abs(a+Math.PI/2)<0.32)continue;const x=c[0]+Math.cos(a)*(R-1.5),y=c[1]+Math.sin(a)*(R-1.5);b+=`<ellipse cx="${x}" cy="${y}" rx="5.4" ry="2.2" transform="rotate(${a*180/Math.PI+90+38} ${x} ${y})" fill="url(#goldt)"/>`;}
 [[0,'ruby'],[Math.PI/2,'emer'],[Math.PI,'sapp']].forEach(([a,g])=>{const x=c[0]+Math.cos(a)*(R-1.5),y=c[1]+Math.sin(a)*(R-1.5);b+=`<circle cx="${x}" cy="${y}" r="7" fill="url(#gold)" stroke="#5A3C0E" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="5" fill="url(#${g})"/><circle cx="${x-1.6}" cy="${y-1.6}" r="1.2" fill="#fff" opacity=".8"/>`;});
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R-9}" fill="url(#gold)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R-9}" fill="none" stroke="#FFF4D0" stroke-width="1.2" stroke-dasharray="3 2.2" opacity=".75"/><circle cx="${c[0]}" cy="${c[1]}" r="${R-14}" fill="#5A3C0E"/>`;
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R-15}" fill="url(#ph)"/><circle cx="${c[0]}" cy="${c[1]-20}" r="27" fill="#857862"/><path d="M${c[0]-52} ${c[1]+66} Q${c[0]} ${c[1]-4} ${c[0]+52} ${c[1]+66}" fill="#857862"/>`;
 // crest: laurel wings + crown on a gold coin
 const top=c[1]-R-12;
 for(const m of [1,-1]){const Xx=v=>c[0]+m*v;b+=`<g filter="url(#sh)">`;for(let i=0;i<5;i++){const x=Xx(30+i*10),y=top+8-i*1.5+i*i*.9;b+=`<ellipse cx="${x}" cy="${y}" rx="9" ry="3.6" transform="rotate(${m*(-18+i*12)} ${x} ${y})" fill="url(#gold)" stroke="#5A3C0E" stroke-width=".5"/>`;}b+=`</g>`;}
 b+=coin(c[0],top+4,30);
 // bottom: gold laurel tie with a ruby
 const by=c[1]+R+12;b+=`<g filter="url(#sh)">`;for(const m of [1,-1])for(let i=0;i<3;i++){const x=c[0]+m*(12+i*9),y=by-2+i*2;b+=`<ellipse cx="${x}" cy="${y}" rx="8" ry="3.2" transform="rotate(${m*(20-i*14)} ${x} ${y})" fill="url(#gold)" stroke="#5A3C0E" stroke-width=".5"/>`;}b+=`</g><circle cx="${c[0]}" cy="${by+2}" r="9" fill="url(#gold)" stroke="#5A3C0E" stroke-width=".7" filter="url(#sh)"/><circle cx="${c[0]}" cy="${by+2}" r="6.4" fill="url(#ruby)"/><circle cx="${c[0]-2}" cy="${by}" r="1.5" fill="#fff" opacity=".8"/>`;
 b+=glint(c[0]+20,top-36,7)+glint(c[0]+80,c[1]-60,6)+glint(c[0]-84,c[1]+50,5);
 return [svg(W,Hh,b),W,Hh];};

// 3 Name badge
items.badge=()=>{const W=300,Hh=90;let b=`<g filter="url(#sh)"><rect x="10" y="18" width="280" height="54" rx="27" fill="url(#gold)"/></g><rect x="13" y="21" width="274" height="48" rx="24" fill="url(#onyx)"/><rect x="13" y="21" width="274" height="48" rx="24" fill="url(#damask)"/><rect x="13" y="21" width="274" height="22" rx="11" fill="url(#shine)" opacity=".18"/>`;
 b+=coin(45,45,19)+`<text x="164" y="46" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="24" fill="url(#goldt)" stroke="#120C04" stroke-width="1" paint-order="stroke" letter-spacing="1">Royal Majesty</text>`;
 return [svg(W,Hh,b),W,Hh];};

// 4 Winner card with the PK03 ticket, every number a gold coin (Full Housie)
const ticketBody=()=>{const s=H.ticketAll()[0];const m=s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);return [s.replace(/^<svg[^>]*>(<defs>[\s\S]*?<\/defs>)?/,'').replace(/<\/svg>$/,''),+m[1],+m[2]];};
items.win=()=>{const W=420,Hh=640;let b=`<rect width="${W}" height="${Hh}" fill="#0B0804"/>`+gbox(30,70,360,520,26,10)+`<rect x="40" y="80" width="340" height="500" rx="18" fill="url(#wglow)"/>`;
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;b+=`<path d="M210 210 L${210+Math.cos(a)*260} ${210+Math.sin(a)*260} L${210+Math.cos(a+.09)*260} ${210+Math.sin(a+.09)*260}Z" fill="#F5D489" opacity=".07"/>`;}
 b+=coin(210,200,72);
 b+=gText(210,312,'CONGRATULATIONS!',29,1);
 b+=`<rect x="64" y="340" width="292" height="74" rx="16" fill="#120C04" stroke="url(#gold)" stroke-width="1.6"/><circle cx="104" cy="377" r="24" fill="url(#gold)"/><circle cx="104" cy="377" r="21" fill="#2A2014"/><text x="104" y="378" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="18" fill="#F5D489">R</text><text x="142" y="368" font-family="${SANS}" font-weight="700" font-size="20" fill="#FFF3D6">Ravi</text><text x="142" y="392" font-family="${SANS}" font-size="14" fill="#C9A86A">Full Housie</text><rect x="268" y="362" width="76" height="30" rx="15" fill="url(#gold)"/><text x="306" y="378" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="800" font-size="15" fill="#2A1A04">₹250</text>`;
 {const [tb,tw,th]=ticketBody();const w=316,sc=w/tw;b+=`<g transform="translate(${(W-w)/2} 430) scale(${sc})">${tb}</g>`;}
 b+=`<g filter="url(#sh)"><path d="M110 60 L310 60 L326 78 L310 96 L110 96 L94 78Z" fill="url(#gold)"/></g><path d="M114 64 L306 64 L319 78 L306 92 L114 92 L101 78Z" fill="none" stroke="#5A3C0E" stroke-width=".8"/><text x="210" y="79" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="17" letter-spacing="3" fill="#2A1A04">FULL HOUSIE</text>${coin(124,78,11)}${coin(296,78,11)}`;
 b+=`<circle cx="356" cy="114" r="16" fill="#120C04" stroke="url(#gold)" stroke-width="1.5"/><path d="M350 108 L362 120 M362 108 L350 120" stroke="#F5D489" stroke-width="2.2" stroke-linecap="round"/>`;
 return [svg(W,Hh,b),W,Hh];};

// 5 Colour Rush: gold-framed jewel enamel cards on a black lacquer table
const COL={r:['#FF6B6B','#B3121F','#4E040C'],y:['#FFE08A','#C99419','#5E3F04'],g:['#7CE8B4','#0F7A4E','#03331F'],b:['#9CC0FF','#2349B8','#0A1A52']};
const back=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><rect x="-38" y="-56" width="76" height="112" rx="9" fill="url(#gold)"/><rect x="-35" y="-53" width="70" height="106" rx="7" fill="url(#onyx)"/><rect x="-35" y="-53" width="70" height="106" rx="7" fill="url(#damask)"/><rect x="-30" y="-48" width="60" height="96" rx="5" fill="none" stroke="#C9A24E" stroke-width=".8"/>${coin(0,-6,20)}<path d="M-14 21 L14 21 L18 28 L14 35 L-14 35 L-18 28Z" fill="url(#gold)"/><text x="0" y="28.5" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="8.5" letter-spacing="1.5" fill="#2A1A04">RUSH</text></g>`;
const face=(x,y,r,c,v)=>{const wild=c==='w';const body=wild?'url(#wildB)':`url(#fc${c})`;
 return `<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><rect x="-38" y="-56" width="76" height="112" rx="9" fill="url(#gold)"/><rect x="-35" y="-53" width="70" height="106" rx="7" fill="${body}"/><path d="M-35 -46Q-35 -53 -28 -53H28Q35 -53 35 -46V-8Q0 4 -35 -12Z" fill="#fff" opacity=".13"/><rect x="-31" y="-49" width="62" height="98" rx="5" fill="none" stroke="url(#goldt)" stroke-width="1"/><g transform="rotate(22)"><ellipse rx="25" ry="37" fill="url(#gold)"/><ellipse rx="22.5" ry="34.5" fill="#120C04"/><g opacity=".35">${laurel(17,'#C9A24E')}</g></g><text x="0" y="1" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="25" fill="url(#goldt)" stroke="#120C04" stroke-width="1.6" paint-order="stroke">${v}</text><text x="-22" y="-37" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="14" fill="#FFF3D6" stroke="#120C04" stroke-width="2.2" paint-order="stroke">${v}</text><text x="22" y="37" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="14" fill="#FFF3D6" stroke="#120C04" stroke-width="2.2" paint-order="stroke" transform="rotate(180 22 37)">${v}</text></g>`;};
items.rush=()=>{const W=620,Hh=420;let b='';for(const c of 'rygb')b+=`<radialGradient id="fc${c}" cx=".35" cy=".25" r="1"><stop offset="0" stop-color="${COL[c][0]}"/><stop offset=".5" stop-color="${COL[c][1]}"/><stop offset="1" stop-color="${COL[c][2]}"/></radialGradient>`;
 b+=frame(W,Hh,24,9)+ground(10,10,W-20,Hh-20,18);
 b+=`<ellipse cx="300" cy="200" rx="262" ry="160" fill="#000" opacity=".45"/><ellipse cx="300" cy="196" rx="262" ry="160" fill="url(#gold)"/><ellipse cx="300" cy="196" rx="252" ry="150" fill="#2A0A0E"/><ellipse cx="300" cy="196" rx="226" ry="128" fill="url(#gold)"/><ellipse cx="300" cy="196" rx="222" ry="124" fill="#5C0A14"/><ellipse cx="300" cy="196" rx="222" ry="124" fill="url(#damask)"/><ellipse cx="300" cy="196" rx="206" ry="110" fill="none" stroke="#C9A24E" stroke-width=".8" opacity=".7"/>`;
 for(let i=0;i<22;i++){const a=i/22*Math.PI*2;b+=`<circle cx="${300+Math.cos(a)*239}" cy="${196+Math.sin(a)*139}" r="3.2" fill="url(#gold)"/>`;}
 b+=gText(300,286,'COLOUR RUSH',15,5);
 b+=`<path d="M232 160 A78 60 0 0 1 368 160" stroke="url(#gold)" stroke-width="2.4" fill="none"/><path d="M362 150 l10 12 l-14 2z" fill="url(#gold)"/><path d="M368 232 A78 60 0 0 1 232 232" stroke="url(#gold)" stroke-width="2.4" fill="none"/><path d="M238 242 l-10 -12 l14 -2z" fill="url(#gold)"/>`;
 b+=back(140,190,-8)+back(146,186,-2)+back(152,182,4)+`<text x="148" y="262" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="12" fill="#E8C468">DRAW PILE</text>`;
 b+=face(290,196,-10,'g','4')+face(306,192,6,'r','7');
 [['b','2',-24],['y','5',-14],['g','9',-4],['r','+2',6],['w','W',16],['r','⇄',26]].forEach(([c,v,r],i)=>b+=face(446+i*21,330+Math.abs(i-2.5)*4,r,c,v));
 return [svg(W,Hh,b),W,Hh];};

// 6 Show card back: black lacquer + damask in a gold frame, a crown over a laurel coin
items.show=()=>{const W=200,Hh=290;let b=frame(W,Hh,16,8)+ground(9,9,W-18,Hh-18,11)+`<rect x="16" y="16" width="${W-32}" height="${Hh-32}" rx="8" fill="none" stroke="#C9A24E" stroke-width=".8" opacity=".8"/>`;
 b+=`<g opacity=".9">${H.fleuron(22,22,0)}${H.fleuron(178,22,90)}${H.fleuron(178,268,180)}${H.fleuron(22,268,270)}</g>`;
 b+=`<circle cx="100" cy="152" r="60" fill="url(#glowG)"/>`+coin(100,148,62);
 b+=`<path d="M58 222 L142 222 L150 234 L142 246 L58 246 L50 234Z" fill="url(#gold)" filter="url(#sh)"/><text x="100" y="234.5" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="13" letter-spacing="4" fill="#2A1A04">ROYAL</text>`;
 return [svg(W,Hh,b),W,Hh];};

// 7 Find the Spy card: a royal sealed decree — parchment scroll with a crimson wax seal, TOP SECRET on a black plate
items.spy=()=>{const W=320,Hh=220;let b=frame(W,Hh,14,8)+ground(9,9,W-18,Hh-18,9);
 b+=`<text x="160" y="28" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-style="italic" font-size="13" fill="#E8C468">by order of the crown</text>`;
 // parchment decree
 b+=`<g filter="url(#sh)"><rect x="92" y="44" width="136" height="112" rx="4" fill="url(#parch)"/></g><rect x="86" y="40" width="148" height="12" rx="6" fill="url(#gold)"/><rect x="86" y="150" width="148" height="12" rx="6" fill="url(#gold)"/>`;
 for(let i=0;i<5;i++)b+=`<rect x="106" y="${66+i*14}" width="${i===4?60:108}" height="3" rx="1.5" fill="#B89A6A" opacity=".55"/>`;
 b+=`<g filter="url(#sh)"><circle cx="160" cy="118" r="23" fill="url(#crimB)"/></g><circle cx="160" cy="118" r="23" fill="url(#crim)"/><circle cx="160" cy="118" r="17" fill="none" stroke="#7A0A14" stroke-width="1.4"/>`+coin(160,118,18);
 b+=`<path d="M150 138 L144 156 L152 151 L156 160 L160 140Z" fill="url(#crim)"/><path d="M170 138 L176 156 L168 151 L164 160 L160 140Z" fill="url(#crim)"/>`;
 // TOP SECRET plate with small gold-edged crimson flags
 const ry=187;for(const m of [1,-1]){const Xx=x=>160+m*(x-160);b+=`<path d="M${Xx(76)} ${ry-8} C${Xx(66)} ${ry-14} ${Xx(58)} ${ry-3} ${Xx(46)} ${ry-10} L${Xx(53)} ${ry+1} L${Xx(44)} ${ry+10} C${Xx(56)} ${ry+14} ${Xx(64)} ${ry+5} ${Xx(76)} ${ry+8}Z" fill="url(#crimB)" stroke="#C9A24E" stroke-width="1.1" filter="url(#sh)"/>`;}
 b+=`<g filter="url(#sh)"><rect x="71" y="${ry-14}" width="178" height="28" rx="7" fill="#B8913E"/></g><rect x="73.5" y="${ry-11.5}" width="173" height="23" rx="5.5" fill="#120C04"/><text x="160" y="${ry-.4}" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="14" letter-spacing="4" fill="#F5D489">TOP SECRET</text>`;
 return [svg(W,Hh,b),W,Hh];};

const only=process.argv.slice(2);
for(const [name,fn] of Object.entries(items)){if(only.length&&!only.includes(name))continue;const [s,w,h]=fn();const k=2;const W=w*k,Hh=h*k;const html=path.join(OUT,name+'.html');
 fs.writeFileSync(html,`<html><head><meta charset="utf-8"></head><body style="margin:0;background:transparent">${s.replace('<svg ','<svg style="width:'+W+'px;height:'+Hh+'px;display:block" ')}</body></html>`);
 execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+W+','+Hh,'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');
