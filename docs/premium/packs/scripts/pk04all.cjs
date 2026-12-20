// PK04 Frozen Ice — the rest of the pack in the approved look (arctic night + aurora, polished silver, clear ice cubes, snowman)
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const src=fs.readFileSync(path.join(__dirname,'pk04v.cjs'),'utf8');
const helpers=src.slice(src.indexOf("const F="),src.indexOf('// ---------- HOME RUN'));
const allT=helpers.slice(helpers.indexOf('function ticket(){')).replace('function ticket(){','function ticketAll(){').replace('st=new Set([3,24,51,15,58,64,27,79])','st={has:()=>true}');
const H=new Function(helpers+allT+';return {F,DEFS,ground,frame,flake,frost,icicles,snowcap,cube,snowman,die,P6,P3,hexP,ticketAll};')();
const {F,ground,frame,flake,frost,icicles,snowcap,cube,snowman,hexP}=H;
const OUT=path.join(__dirname,'pk04all');fs.mkdirSync(OUT,{recursive:true});
const SANS='Segoe UI, Arial, sans-serif';
const X=`<linearGradient id="iceBtn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".3" stop-color="#D8F1FF"/><stop offset=".7" stop-color="#8ECFF2"/><stop offset="1" stop-color="#C7E9FB"/></linearGradient>
<linearGradient id="navy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16406F"/><stop offset="1" stop-color="#061631"/></linearGradient>
<linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="aqua" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".4" stop-color="#7DD3FC"/><stop offset="1" stop-color="#0B4F86"/></radialGradient>
<radialGradient id="wglow" cx=".5" cy=".32" r=".6"><stop offset="0" stop-color="#9BE1FF" stop-opacity=".5"/><stop offset="1" stop-color="#9BE1FF" stop-opacity="0"/></radialGradient>
<radialGradient id="ph" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#DCE6F0"/><stop offset="1" stop-color="#8697AA"/></radialGradient>
<linearGradient id="wildB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E11D48"/><stop offset=".33" stop-color="#F59E0B"/><stop offset=".66" stop-color="#10B981"/><stop offset="1" stop-color="#2563EB"/></linearGradient>
<linearGradient id="frostC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4FBFF"/><stop offset="1" stop-color="#C9E6F8"/></linearGradient>`;
const svg=(W,Hh,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}"><defs>${H.DEFS}${X}</defs>${body}</svg>`;
const sText=(x,y,t,fs,ls=0,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central" font-family="${F}" font-weight="700" font-size="${fs}" letter-spacing="${ls}" fill="url(#silvT)" stroke="#06152C" stroke-width="${fs*.05}" paint-order="stroke" filter="url(#glw)">${t}</text>`;
const glint=(x,y,r)=>`<path d="M${x} ${y-r}Q${x+r*.16} ${y-r*.16} ${x+r} ${y}Q${x+r*.16} ${y+r*.16} ${x} ${y+r}Q${x-r*.16} ${y+r*.16} ${x-r} ${y}Q${x-r*.16} ${y-r*.16} ${x} ${y-r}Z" fill="#FFFFFF"/>`;
const sbox=(x,y,w,h,r,b=5)=>`<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#silver)"/></g><rect x="${x+b*.45}" y="${y+b*.45}" width="${w-b*.9}" height="${h-b*.9}" rx="${r-b*.4}" fill="none" stroke="#FFFFFF" stroke-width=".8" opacity=".7"/>`+ground(x+b,y+b,w-2*b,h-2*b,r-b*.8);
// snowflake inside a silver hexagon medallion
const medal=(x,y,r)=>`<g transform="translate(${x} ${y})"><circle r="${r*1.5}" fill="url(#glowI)"/><g filter="url(#sh)"><path d="${hexP(0,0,r,30)}" fill="url(#silver)"/></g><path d="${hexP(0,0,r*.86,30)}" fill="url(#navy)"/><path d="${hexP(0,0,r*.78,30)}" fill="none" stroke="#BFE6FB" stroke-width="${r*.02}" opacity=".7"/><g filter="url(#glw)">${flake(r*.6,'#EAF7FF',r*.06)}</g></g>`;
const items={};

// 1 App theme
items.theme=()=>{const W=300,Hh=600;let b=`<rect width="${W}" height="${Hh}" rx="34" fill="#030B1C"/><clipPath id="scr"><rect x="8" y="8" width="${W-16}" height="${Hh-16}" rx="28"/></clipPath><g clip-path="url(#scr)">`;
 b+=ground(8,8,W-16,Hh-16,0)+`<rect x="8" y="8" width="${W-16}" height="150" fill="#000814" opacity=".35"/><rect x="8" y="156" width="${W-16}" height="2.5" fill="url(#silver)"/>`+icicles(12,W-12,158.5,14);
 b+=cube(40,62,30)+sText(150,58,'HOUSIE',22,2)+sText(150,84,'TAMBOLA KING',14,1);
 b+=`<circle cx="262" cy="62" r="16" fill="url(#silver)"/><circle cx="262" cy="62" r="13.5" fill="#0B2545"/><text x="262" y="63" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="13" fill="#DDF4FF">R</text>`;
 b+=`<rect x="214" y="88" width="70" height="20" rx="10" fill="#061631" stroke="url(#silver)"/>${cube(227,98,12)}<text x="253" y="99" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="10" fill="#DDF4FF">1.2K</text>`;
 for(let i=0;i<14;i++)b+=`<circle cx="${20+((i*67)%260)}" cy="${20+((i*37)%120)}" r="${.8+(i%3)*.5}" fill="#fff" opacity="${.4+(i%4)*.12}"/>`;
 const card=(x,y,w,h,g,t,icon)=>{const light=g==='iceBtn';const tc=light?'#0B2545':'#EAF7FF';return `<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="url(#silver)"/></g><rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="14" fill="url(#${g})"/><rect x="${x+2}" y="${y+2}" width="${w-4}" height="${(h-4)*.45}" rx="14" fill="url(#shine)" opacity=".35"/>`+snowcap(x+6,y+2,w-12,7)+`<circle cx="${x+28}" cy="${y+42}" r="15" fill="${light?'#0B2545':'#DDF4FF'}" opacity=".9"/><text x="${x+28}" y="${y+43}" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="17" fill="${light?'#DDF4FF':'#0B2545'}">${icon}</text><text x="${x+14}" y="${y+78}" font-family="${SANS}" font-weight="700" font-size="14" fill="${tc}">${t}</text>`;};
 b+=card(22,176,124,96,'iceBtn','Create Room','+')+card(154,176,124,96,'navy','Join Room','→');
 b+=`<text x="24" y="300" font-family="${SANS}" font-weight="700" font-size="14" fill="#DDF4FF">My rooms</text><rect x="24" y="308" width="40" height="2.5" rx="1" fill="url(#silver)"/>`;
 const room=(y,t,s,live)=>`<g filter="url(#sh)"><rect x="22" y="${y}" width="256" height="62" rx="14" fill="url(#silver)"/></g><rect x="23.5" y="${y+1.5}" width="253" height="59" rx="12.5" fill="url(#navy)"/><rect x="23.5" y="${y+1.5}" width="253" height="59" rx="12.5" fill="url(#flakes)"/>${cube(54,y+31,32)}<text x="86" y="${y+26}" font-family="${SANS}" font-weight="700" font-size="13" fill="#F4FBFF">${t}</text><text x="86" y="${y+44}" font-family="${SANS}" font-size="10.5" fill="#9CC9EE">${s}</text>`+(live?`<rect x="222" y="${y+21}" width="44" height="20" rx="10" fill="url(#iceBtn)"/><text x="244" y="${y+31.5}" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="800" font-size="10" fill="#0B2545">LIVE</text>`:'');
 b+=room(322,'Snow Housie','8 players · Game 3',1)+room(394,'Family Night','5 players · Lobby',0)+room(466,'Kitty Party','12 players · Ended',0);
 b+=`<rect x="22" y="540" width="256" height="40" rx="12" fill="url(#iceBtn)" stroke="#6B86A6"/>${cube(44,560,20)}<text x="64" y="561" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="12" fill="#0B2545">Daily bonus · 2 of 5</text><rect x="196" y="553" width="68" height="14" rx="7" fill="#0B2545" opacity=".25"/><rect x="196" y="553" width="27" height="14" rx="7" fill="#0B2545"/>`;
 return [svg(W,Hh,b+'</g>'),W,Hh];};

// 2 Profile ring: polished silver, navy enamel band with snowflakes, ice crystals, snowflake crest, icicles
items.ring=()=>{const W=300,Hh=340,c=[150,170],R=104;let b=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+30}" fill="url(#wglow)"/>`;
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+12}" fill="url(#silver)" filter="url(#sh)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R+12}" fill="none" stroke="#3E5A7A" stroke-width="1.2"/><circle cx="${c[0]}" cy="${c[1]}" r="${R+9.5}" fill="none" stroke="#FFFFFF" stroke-width="1" opacity=".8"/>`;
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+5}" fill="url(#navy)"/>`;
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2-Math.PI/2;if(i%4===0)continue;const x=c[0]+Math.cos(a)*(R-1.5),y=c[1]+Math.sin(a)*(R-1.5);b+=`<g transform="translate(${x} ${y}) rotate(${a*180/Math.PI})">${flake(5.6,'#DDF4FF',.9)}</g>`;}
 [Math.PI/2,0,Math.PI].forEach(a=>{const x=c[0]+Math.cos(a)*(R-1.5),y=c[1]+Math.sin(a)*(R-1.5);b+=`<path d="${hexP(x,y,8,30)}" fill="url(#silver)" stroke="#3E5A7A" stroke-width=".6"/><path d="${hexP(x,y,6,30)}" fill="url(#aqua)"/><circle cx="${x-1.8}" cy="${y-2}" r="1.3" fill="#fff"/>`;});
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R-9}" fill="url(#silver)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R-14}" fill="#3E5A7A"/>`;
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R-15}" fill="url(#ph)"/><circle cx="${c[0]}" cy="${c[1]-20}" r="27" fill="#75879C"/><path d="M${c[0]-52} ${c[1]+66} Q${c[0]} ${c[1]-4} ${c[0]+52} ${c[1]+66}" fill="#75879C"/>`;
 // snow resting on the top of the ring: soft mounds along the upper arc
 {let o='';for(let i=0;i<=22;i++){const t=i/22,a=-Math.PI/2+(t-.5)*1.55,rr=R+11,x=c[0]+Math.cos(a)*rr,y=c[1]+Math.sin(a)*rr,k=Math.sin(t*Math.PI);const r=3.2+k*4.2+((i*5)%3)*.6;o+=`<circle cx="${x.toFixed(1)}" cy="${(y-r*.35).toFixed(1)}" r="${r.toFixed(1)}" fill="url(#snowG)"/>`;}
  b+=`<g filter="url(#sh)">${o}</g>`;}
 // icicles hanging under the ring
 {let o='';for(let i=0;i<11;i++){const a=Math.PI/2+(i/10-.5)*1.3,x=c[0]+Math.cos(a)*(R+11),y=c[1]+Math.sin(a)*(R+11),h=(i===5?26:8+((i*7)%5)*3.4);o+=`<path d="M${x-3.4} ${y-1}L${x+3.4} ${y-1}L${x} ${y+h}Z" fill="url(#icicle)"/>`;}b+=o;}
 // crest: crystal wings + snowflake medallion
 const top=c[1]-R-12;
 for(const m of [1,-1]){for(let i=0;i<4;i++){const x=c[0]+m*(34+i*13),y=top+6+i*2.6,s=13-i*2;b+=`<g filter="url(#sh)"><path d="M${x} ${y-s}L${x+m*s*.45} ${y}L${x} ${y+s*.5}L${x-m*s*.45} ${y}Z" fill="url(#iceG)" stroke="#FFFFFF" stroke-width=".6"/></g>`;}}
 b+=medal(c[0],top+2,27);
 b+=glint(c[0]+24,top-30,7)+glint(c[0]+82,c[1]-58,6)+glint(c[0]-86,c[1]+48,5);
 return [svg(W,Hh,b),W,Hh];};

// 3 Name badge
items.badge=()=>{const W=300,Hh=90;let b=`<g filter="url(#sh)"><rect x="10" y="18" width="280" height="54" rx="27" fill="url(#silver)"/></g><rect x="13" y="21" width="274" height="48" rx="24" fill="url(#navy)"/><rect x="13" y="21" width="274" height="48" rx="24" fill="url(#flakes)"/>`+snowcap(30,21,240,6)+icicles(40,262,69,7);
 b+=cube(45,45,34)+`<text x="164" y="47" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="25" fill="url(#silvT)" stroke="#06152C" stroke-width="1" paint-order="stroke" letter-spacing="1">Ice Cool</text>`+glint(268,32,5);
 return [svg(W,Hh,b),W,Hh];};

// 4 Winner card with the PK04 ticket, every snowman struck (Full Housie)
const ticketBody=()=>{const s=H.ticketAll()[0];const m=s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);return [s.replace(/^<svg[^>]*>(<defs>[\s\S]*?<\/defs>)?/,'').replace(/<\/svg>$/,''),+m[1],+m[2]];};
items.win=()=>{const W=420,Hh=660;let b=`<rect width="${W}" height="${Hh}" fill="#030B1C"/>`+sbox(30,70,360,540,26,10)+`<rect x="40" y="80" width="340" height="520" rx="18" fill="url(#wglow)"/>`+icicles(46,374,80,30);
 b+=`<clipPath id="wcl"><rect x="40" y="80" width="340" height="520" rx="18"/></clipPath><g clip-path="url(#wcl)">`;for(let i=0;i<16;i++){const a=i/16*Math.PI*2;b+=`<path d="M210 210 L${210+Math.cos(a)*260} ${210+Math.sin(a)*260} L${210+Math.cos(a+.09)*260} ${210+Math.sin(a+.09)*260}Z" fill="#CFEFFF" opacity=".07"/>`;}b+=`</g>`;
 for(let i=0;i<40;i++)b+=`<circle cx="${50+((i*83)%320)}" cy="${100+((i*47)%480)}" r="${.8+(i%3)*.6}" fill="#fff" opacity="${.3+(i%4)*.15}"/>`;
 b+=medal(210,200,66);
 b+=sText(210,312,'CONGRATULATIONS!',29,1);
 b+=`<rect x="64" y="340" width="292" height="74" rx="16" fill="#061631" stroke="url(#silver)" stroke-width="1.6"/><circle cx="104" cy="377" r="24" fill="url(#silver)"/><circle cx="104" cy="377" r="21" fill="#0B2545"/><text x="104" y="378" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="18" fill="#DDF4FF">R</text><text x="140" y="368" font-family="${SANS}" font-weight="700" font-size="17" fill="#F4FBFF">Ravi</text><text x="140" y="392" font-family="${SANS}" font-size="12.5" fill="#9CC9EE">won ₹250 · on number 64</text>`;
 {const [tb,tw,th]=ticketBody();const w=316,sc=w/tw;b+=`<g transform="translate(${(W-w)/2} 430) scale(${sc})">${tb}</g>`;}
 b+=`<g filter="url(#sh)"><path d="M110 60 L310 60 L326 78 L310 96 L110 96 L94 78Z" fill="url(#silver)"/></g>`+snowcap(112,60,196,6)+`<text x="210" y="80" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="16" letter-spacing="3" fill="#0B2545">FULL HOUSIE</text>`;
 b+=`<circle cx="356" cy="114" r="16" fill="#061631" stroke="url(#silver)" stroke-width="1.5"/><path d="M350 108 L362 120 M362 108 L350 120" stroke="#DDF4FF" stroke-width="2.2" stroke-linecap="round"/>`;
 return [svg(W,Hh,b),W,Hh];};

// 5 Colour Rush: frosted ice cards, colour on the edges, on a frozen lake table
const COL={r:'#E11D48',y:'#F59E0B',g:'#10B981',b:'#2563EB'};
const back=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><rect x="-38" y="-56" width="76" height="112" rx="9" fill="url(#silver)"/><rect x="-35" y="-53" width="70" height="106" rx="7" fill="url(#navy)"/><rect x="-35" y="-53" width="70" height="106" rx="7" fill="url(#flakes)"/><rect x="-30" y="-48" width="60" height="96" rx="5" fill="none" stroke="#BFE6FB" stroke-width=".8" opacity=".7"/>${cube(0,0,34)}</g>`;
// card fronts: a slab of coloured ice — deep tint at the bottom, frosted light at the top, snow on the top edge,
// small icicles hanging under it, frost in the corners, a clear ice-cube window holding the number
const ICE={r:['#FFE4EA','#F43F5E','#7F0A24'],y:['#FFF4D6','#F59E0B','#7A4304'],g:['#DDFBEF','#10B981','#05503A'],b:['#E0ECFF','#3B82F6','#102C7A']};
const face=(x,y,r,c,v)=>{const wild=c==='w';const id='ic'+c;const tint=wild?'url(#wildB)':`url(#${id})`;const ink=wild?'#0B2545':ICE[c][2];
 let o=`<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><rect x="-38" y="-56" width="76" height="112" rx="9" fill="url(#silver)"/><rect x="-35.5" y="-53.5" width="71" height="107" rx="7" fill="${tint}"/><rect x="-35.5" y="-53.5" width="71" height="107" rx="7" fill="url(#flakes)"/><rect x="-35.5" y="-53.5" width="71" height="50" rx="7" fill="url(#shine)" opacity=".35"/>`;
 o+=`<path d="M-35.5 -46Q-35.5 -53.5 -28 -53.5H28Q35.5 -53.5 35.5 -46V-44Q30 -38 24 -43Q18 -36 11 -42Q4 -35 -3 -42Q-10 -35 -17 -42Q-24 -36 -30 -42Q-33 -39 -35.5 -41Z" fill="url(#snowCap)"/>`;
 for(const [ix,h] of [[-24,7],[-12,10],[6,6],[19,9]])o+=`<path d="M${ix-2.4} -40L${ix+2.4} -40L${ix} ${-40+h}Z" fill="url(#icicle)"/>`;
 o+=`<g transform="translate(-26 44) rotate(-20)">${flake(5,'#fff',.8)}</g><g transform="translate(26 -26) rotate(10)" opacity=".8">${flake(3.6,'#fff',.7)}</g>`;
 o+=`<rect x="-22" y="-20" width="44" height="46" rx="11" fill="url(#iceIn)" opacity=".92"/><rect x="-22" y="-20" width="44" height="46" rx="11" fill="none" stroke="#fff" stroke-width="1.4"/><path d="M-19 -6Q-19 -17 -8 -17" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;
 o+=`<text y="${3+(v.length>1?22:28)*.34}" text-anchor="middle" font-family="${F}" font-weight="800" font-size="${v.length>1?22:28}" fill="${ink}" stroke="#fff" stroke-width="1.2" paint-order="stroke">${v}</text>`;
 o+=`<text x="-27" y="${-29+11*.34}" text-anchor="middle" font-family="${F}" font-weight="800" font-size="11" fill="#fff" stroke="${ink}" stroke-width="1.6" paint-order="stroke">${v}</text>`;
 return o+'</g>';};
items.rush=()=>{const W=620,Hh=420;let b='';for(const c of 'rygb')b+=`<linearGradient id="ic${c}" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${ICE[c][0]}"/><stop offset=".45" stop-color="${ICE[c][1]}"/><stop offset="1" stop-color="${ICE[c][2]}"/></linearGradient>`;b='<defs>'+b+'</defs>'+frame(W,Hh,24,9);
 b+=`<ellipse cx="300" cy="200" rx="262" ry="160" fill="#000814" opacity=".45"/><ellipse cx="300" cy="196" rx="262" ry="160" fill="url(#silver)"/><ellipse cx="300" cy="196" rx="252" ry="150" fill="url(#navy)"/><ellipse cx="300" cy="196" rx="226" ry="128" fill="url(#iceTile)" opacity=".18"/><ellipse cx="300" cy="196" rx="226" ry="128" fill="none" stroke="#BFE6FB" stroke-width="1.2" opacity=".6"/>`;
 b+=icicles(60,540,40,16);
 for(let i=0;i<22;i++){const a=i/22*Math.PI*2;b+=`<g transform="translate(${300+Math.cos(a)*239} ${196+Math.sin(a)*139})">${flake(4,'#EAF7FF',.8)}</g>`;}
 b+=sText(300,286,'COLOUR RUSH',15,5);
 b+=`<path d="M232 160 A78 60 0 0 1 368 160" stroke="url(#silver)" stroke-width="2.4" fill="none"/><path d="M362 150 l10 12 l-14 2z" fill="#DDF4FF"/><path d="M368 232 A78 60 0 0 1 232 232" stroke="url(#silver)" stroke-width="2.4" fill="none"/><path d="M238 242 l-10 -12 l14 -2z" fill="#DDF4FF"/>`;
 b+=back(140,190,-8)+back(146,186,-2)+back(152,182,4)+`<text x="148" y="262" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="12" fill="#BFE6FB">DRAW PILE</text>`;
 b+=face(290,196,-10,'g','4')+face(306,192,6,'r','7');
 [['b','2',-24],['y','5',-14],['g','9',-4],['r','+2',6],['w','W',16],['r','⇄',26]].forEach(([c,v,r],i)=>b+=face(446+i*21,330+Math.abs(i-2.5)*4,r,c,v));
 return [svg(W,Hh,b),W,Hh];};

// 6 Show card back: arctic night in a silver frame, snowflake medallion, frost ferns, snowman plate
items.show=()=>{const W=200,Hh=290;let b=frame(W,Hh,16,8)+`<rect x="16" y="16" width="${W-32}" height="${Hh-32}" rx="8" fill="none" stroke="#BFE6FB" stroke-width=".8" opacity=".8"/>`;
 b+=frost(18,18,0,.55)+frost(182,18,90,.55)+frost(182,272,180,.55)+frost(18,272,270,.55)+icicles(24,176,17,14);
 b+=medal(100,140,52);
 b+=`<path d="M52 220 L148 220 L156 233 L148 246 L52 246 L44 233Z" fill="url(#silver)" filter="url(#sh)"/>`+snowcap(54,220,92,5)+`<text x="102" y="237.42" text-anchor="middle" font-family="${F}" font-weight="800" font-size="13" letter-spacing="4" fill="#0B2545">FROZEN</text>`;
 return [svg(W,Hh,b),W,Hh];};

// 7 Find the Spy card: a secret letter frozen inside a block of ice, snowflake seal, TOP SECRET plate with small flags
items.spy=()=>{const W=320,Hh=220;let b=frame(W,Hh,14,8);
 b+=`<text x="160" y="28" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-style="italic" font-size="13" fill="#BFE6FB">sealed in ice</text>`;
 b+=`<g filter="url(#sh)"><rect x="84" y="40" width="152" height="122" rx="14" fill="url(#iceG)" opacity=".92"/></g><rect x="84" y="40" width="152" height="122" rx="14" fill="none" stroke="#fff" stroke-width="1.6"/>`;
 b+=`<g transform="rotate(-6 160 100)"><rect x="104" y="58" width="112" height="84" rx="3" fill="#F7FBFF" opacity=".9"/>`;for(let i=0;i<4;i++)b+=`<rect x="116" y="${70+i*12}" width="${i===3?48:88}" height="3" rx="1.5" fill="#7E98B6" opacity=".55"/>`;b+=`</g>`;
 b+=`<rect x="90" y="46" width="140" height="110" rx="10" fill="url(#iceIn)" opacity=".45"/><path d="M94 76Q94 50 120 50" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".9"/><path d="M200 70 L214 84 M190 120 L222 140 M108 132 L126 118" stroke="#fff" stroke-width="1" opacity=".55"/>`;
 b+=medal(160,118,20);
 const ry=187;for(const m of [1,-1]){const Xx=x=>160+m*(x-160);b+=`<path d="M${Xx(78)} ${ry-7} C${Xx(70)} ${ry-12} ${Xx(64)} ${ry-3} ${Xx(55)} ${ry-9} L${Xx(60)} ${ry+1} L${Xx(53)} ${ry+9} C${Xx(62)} ${ry+12} ${Xx(68)} ${ry+4} ${Xx(78)} ${ry+7}Z" fill="#2563EB" stroke="url(#silver)" stroke-width="1"/>`;}
 b+=`<g filter="url(#sh)"><rect x="74" y="${ry-14}" width="172" height="28" rx="7" fill="url(#silver)"/></g><rect x="76.5" y="${ry-11.5}" width="167" height="23" rx="5.5" fill="#061631"/><text x="162" y="${ry+14*.34}" text-anchor="middle" font-family="${F}" font-weight="800" font-size="14" letter-spacing="4" fill="#DDF4FF">TOP SECRET</text>`;
 return [svg(W,Hh,b),W,Hh];};

const only=process.argv.slice(2);
for(const [name,fn] of Object.entries(items)){if(only.length&&!only.includes(name))continue;const [s,w,h]=fn();const k=2;const W=w*k,Hh=h*k;const html=path.join(OUT,name+'.html');
 fs.writeFileSync(html,`<html><head><meta charset="utf-8"></head><body style="margin:0;background:transparent">${s.replace('<svg ','<svg style="width:'+W+'px;height:'+Hh+'px;display:block" ')}</body></html>`);
 execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+W+','+Hh,'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');
