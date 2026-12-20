// PK05 Galaxy — the rest of the pack in the approved look (deep space + nebulae, holographic pink-violet frames, glowing eclipse symbol)
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const src=fs.readFileSync(path.join(__dirname,'pk05v.cjs'),'utf8');
const helpers=src.slice(src.indexOf("let seed="),src.indexOf('// ---------- HOUSIE TICKET'))+src.slice(src.indexOf('function galaxy('),src.indexOf('// ---------- DRAW'));
const tk=src.slice(src.indexOf('// ---------- HOUSIE TICKET'),src.indexOf('// ---------- HOME RUN'));
const allT=tk.replace('function ticket(){','function ticketAll(){').replace('st=new Set([3,24,51,15,58,64,27,79])','st={has:()=>true}');
const H=new Function("const F='Cambria, Times New Roman, serif';"+helpers+allT+';return {F,DEFS,ground,frame,stars,comet,planet,die,star4,galaxy,P6,P3,ticketAll,setSeed:v=>{seed=v}};')();
const {F,ground,frame,stars,comet,planet,star4,galaxy}=H;
const OUT=path.join(__dirname,'pk05all');fs.mkdirSync(OUT,{recursive:true});
const SANS='Segoe UI, Arial, sans-serif';
const X=`<linearGradient id="holoBtn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F472B6"/><stop offset=".5" stop-color="#C026D3"/><stop offset="1" stop-color="#7C3AED"/></linearGradient>
<linearGradient id="deep" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2A1450"/><stop offset="1" stop-color="#0B0418"/></linearGradient>
<linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="wglow" cx=".5" cy=".32" r=".6"><stop offset="0" stop-color="#E879F9" stop-opacity=".45"/><stop offset="1" stop-color="#E879F9" stop-opacity="0"/></radialGradient>
<radialGradient id="ph" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#D9CCE8"/><stop offset="1" stop-color="#8A7A9E"/></radialGradient>
<linearGradient id="wildB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EC4899"/><stop offset=".33" stop-color="#F59E0B"/><stop offset=".66" stop-color="#10B981"/><stop offset="1" stop-color="#3B82F6"/></linearGradient>`;
const svg=(W,Hh,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}"><defs>${H.DEFS}${X}</defs>${body}</svg>`;
const hText=(x,y,t,fs,ls=0)=>`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="700" font-size="${fs}" letter-spacing="${ls}" fill="url(#holoT)" stroke="#2E0A3E" stroke-width="${fs*.05}" paint-order="stroke" filter="url(#glw)">${t}</text>`;
const hbox=(x,y,w,h,r,b=5)=>`<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#holo)"/></g><rect x="${x+b*.45}" y="${y+b*.45}" width="${w-b*.9}" height="${h-b*.9}" rx="${r-b*.4}" fill="none" stroke="#FFFFFF" stroke-width=".8" opacity=".6"/>`+ground(x+b,y+b,w-2*b,h-2*b,r-b*.8);
// orbit ring round an eclipse (the pack medallion)
const ecl=(r)=>`<circle r="${r*1.62}" fill="url(#corona)"/><circle r="${r}" fill="#120320"/><circle r="${r}" fill="none" stroke="#FDF4FF" stroke-width="${Math.max(1,r*.06)}"/><circle r="${r*.94}" fill="none" stroke="#F472B6" stroke-width="${r*.03}" opacity=".5"/><g transform="translate(${r*.7} ${-r*.7})" filter="url(#glw)"><circle r="${r*.12}" fill="#fff"/>${star4(0,0,r*.42,'#FFFFFF')}</g>`;
const medal=(x,y,r)=>`<g transform="translate(${x} ${y})"><circle r="${r*2}" fill="url(#nebV)"/><ellipse rx="${r*1.75}" ry="${r*.5}" transform="rotate(-18)" fill="none" stroke="url(#ring)" stroke-width="${r*.06}" opacity=".9"/>${ecl(r)}<circle cx="${-r*1.62}" cy="${r*.5}" r="${r*.11}" fill="#F5D0FE" filter="url(#glw)"/></g>`;
const items={};

// 1 App theme
items.theme=()=>{H.setSeed(7);const W=300,Hh=600;let b=`<rect width="${W}" height="${Hh}" rx="34" fill="#040108"/><clipPath id="scr"><rect x="8" y="8" width="${W-16}" height="${Hh-16}" rx="28"/></clipPath><g clip-path="url(#scr)">`;
 b+=ground(8,8,W-16,Hh-16,0)+`<rect x="8" y="8" width="${W-16}" height="150" fill="#000" opacity=".3"/><rect x="8" y="156" width="${W-16}" height="2.5" fill="url(#holo)"/>`;
 b+=comet(42,64,15)+hText(150,58,'HOUSIE',22,2)+hText(150,84,'TAMBOLA KING',14,1)+`<path d="M190 22L240 34" stroke="url(#holoT)" stroke-width="1.2" opacity=".7" stroke-linecap="round"/><circle cx="240" cy="34" r="1.6" fill="#fff"/>`;
 b+=`<circle cx="262" cy="62" r="16" fill="url(#holo)"/><circle cx="262" cy="62" r="13.5" fill="#1A0A2E"/><text x="262" y="63" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="13" fill="#F5D0FE">R</text>`;
 b+=`<rect x="214" y="88" width="70" height="20" rx="10" fill="#140726" stroke="url(#holo)"/>${comet(229,99,6)}<text x="255" y="99" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="10" fill="#F5D0FE">1.2K</text>`;
 const card=(x,y,w,h,g,t,icon)=>`<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="url(#holo)"/></g><rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="14" fill="url(#${g})"/>${g==='deep'?stars(x+6,y+6,w-12,h-12,20):''}<rect x="${x+2}" y="${y+2}" width="${w-4}" height="${(h-4)*.45}" rx="14" fill="url(#shine)" opacity=".3"/><circle cx="${x+28}" cy="${y+36}" r="15" fill="#fff" opacity=".92"/><text x="${x+28}" y="${y+37}" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="17" fill="#6B21A8">${icon}</text><text x="${x+14}" y="${y+76}" font-family="${SANS}" font-weight="700" font-size="14" fill="#FFFFFF">${t}</text>`;
 b+=card(22,176,124,96,'holoBtn','Create Room','+')+card(154,176,124,96,'deep','Join Room','→');
 b+=`<text x="24" y="300" font-family="${SANS}" font-weight="700" font-size="14" fill="#F5D0FE">My rooms</text><rect x="24" y="308" width="40" height="2.5" rx="1" fill="url(#holo)"/>`;
 const room=(y,t,s,live)=>`<g filter="url(#sh)"><rect x="22" y="${y}" width="256" height="62" rx="14" fill="url(#holo)"/></g><rect x="23.5" y="${y+1.5}" width="253" height="59" rx="12.5" fill="url(#deep)"/>${comet(54,y+31,14)}<text x="86" y="${y+26}" font-family="${SANS}" font-weight="700" font-size="13" fill="#FDF4FF">${t}</text><text x="86" y="${y+44}" font-family="${SANS}" font-size="10.5" fill="#C4B5FD">${s}</text>`+(live?`<rect x="222" y="${y+21}" width="44" height="20" rx="10" fill="url(#holoBtn)"/><text x="244" y="${y+31.5}" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="800" font-size="10" fill="#fff">LIVE</text>`:'');
 b+=room(322,'Star Housie','8 players · Game 3',1)+room(394,'Family Night','5 players · Lobby',0)+room(466,'Kitty Party','12 players · Ended',0);
 b+=`<rect x="22" y="540" width="256" height="40" rx="12" fill="url(#holoBtn)" stroke="#F5D0FE" stroke-opacity=".5"/>${comet(45,561,9)}<text x="64" y="561" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="12" fill="#fff">Daily bonus · 2 of 5</text><rect x="196" y="553" width="68" height="14" rx="7" fill="#fff" opacity=".25"/><rect x="196" y="553" width="27" height="14" rx="7" fill="#fff"/>`;
 return [svg(W,Hh,b+'</g>'),W,Hh];};

// 2 Profile ring: holographic ring, a band of deep space with stars, planets set in it, an eclipse crest with an orbit
items.ring=()=>{H.setSeed(9);const W=300,Hh=330,c=[150,172],R=104;let b=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+30}" fill="url(#wglow)"/>`;
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+12}" fill="url(#holo)" filter="url(#sh)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R+9.5}" fill="none" stroke="#FFFFFF" stroke-width="1" opacity=".7"/>`;
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+5}" fill="#0B0418"/>`;
 {let o='';for(let i=0;i<70;i++){const a=i/70*Math.PI*2+i*.7,rr=R-1.5+(((i*37)%11)-5)*.9,x=c[0]+Math.cos(a)*rr,y=c[1]+Math.sin(a)*rr;o+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.5+(i%4)*.3).toFixed(1)}" fill="${i%5?'#fff':'#F5D0FE'}" opacity="${(.5+(i%3)*.2).toFixed(2)}"/>`;}b+=o;}
 [[Math.PI*.75,'#F472B6'],[Math.PI*.25,'#22D3EE']].forEach(([a,col])=>{const x=c[0]+Math.cos(a)*(R-1.5),y=c[1]+Math.sin(a)*(R-1.5);b+=planet(x,y,7,'',0);});
 {const a=Math.PI/2,x=c[0],y=c[1]+R-1.5;b+=comet(x+2,y+2,7.5);}
 [Math.PI*1.15,Math.PI*1.85,Math.PI*.05,Math.PI*.95].forEach(a=>{b+=star4(c[0]+Math.cos(a)*(R-1.5),c[1]+Math.sin(a)*(R-1.5),5,'#FDF4FF');});
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R-9}" fill="url(#holo)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R-14}" fill="#2E1065"/>`;
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R-15}" fill="url(#ph)"/><circle cx="${c[0]}" cy="${c[1]-20}" r="27" fill="#7A6A8E"/><path d="M${c[0]-52} ${c[1]+66} Q${c[0]} ${c[1]-4} ${c[0]+52} ${c[1]+66}" fill="#7A6A8E"/>`;
 // crest: an eclipse inside a tilted orbit with a little moon
 const top=c[1]-R-14;b+=`<g filter="url(#sh)">${medal(c[0],top+4,22)}</g>`;
 b+=star4(c[0]+96,c[1]-70,7)+star4(c[0]-92,c[1]+60,5)+star4(c[0]+70,c[1]+98,4);
 return [svg(W,Hh,b),W,Hh];};

// 3 Name badge
items.badge=()=>{H.setSeed(3);const W=300,Hh=90;let b=`<g filter="url(#sh)"><rect x="10" y="18" width="280" height="54" rx="27" fill="url(#holo)"/></g><rect x="13" y="21" width="274" height="48" rx="24" fill="url(#space)"/>`+stars(20,24,260,42,40)+`<ellipse cx="210" cy="45" rx="70" ry="20" fill="url(#nebP)"/>`;
 b+=comet(46,46,16)+`<text x="164" y="47" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="25" fill="url(#holoT)" stroke="#2E0A3E" stroke-width="1" paint-order="stroke" letter-spacing="1" filter="url(#glw)">Star Gazer</text>`;
 return [svg(W,Hh,b),W,Hh];};

// 4 Winner card with the PK05 ticket, every number an eclipse (Full Housie)
const ticketBody=()=>{const s=H.ticketAll()[0];const m=s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);return [s.replace(/^<svg[^>]*>(<defs>[\s\S]*?<\/defs>)?/,'').replace(/<\/svg>$/,''),+m[1],+m[2]];};
items.win=()=>{H.setSeed(13);const W=420,Hh=640;let b=`<rect width="${W}" height="${Hh}" fill="#040108"/>`+hbox(30,70,360,520,26,10)+`<rect x="40" y="80" width="340" height="500" rx="18" fill="url(#wglow)"/>`;
 b+=`<clipPath id="wcl"><rect x="40" y="80" width="340" height="500" rx="18"/></clipPath><g clip-path="url(#wcl)">`;for(let i=0;i<16;i++){const a=i/16*Math.PI*2;b+=`<path d="M210 200 L${210+Math.cos(a)*300} ${200+Math.sin(a)*300} L${210+Math.cos(a+.09)*300} ${200+Math.sin(a+.09)*300}Z" fill="#F5D0FE" opacity=".06"/>`;}b+=galaxy(210,200,120,160)+`</g>`;
 b+=medal(210,200,50);
 b+=hText(210,312,'CONGRATULATIONS!',29,1);
 b+=`<rect x="64" y="340" width="292" height="74" rx="16" fill="#12071F" stroke="url(#holo)" stroke-width="1.6"/><circle cx="104" cy="377" r="24" fill="url(#holo)"/><circle cx="104" cy="377" r="21" fill="#1A0A2E"/><text x="104" y="378" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="18" fill="#F5D0FE">R</text><text x="140" y="368" font-family="${SANS}" font-weight="700" font-size="17" fill="#FDF4FF">Ravi</text><text x="140" y="392" font-family="${SANS}" font-size="12.5" fill="#C4B5FD">won ₹250 · on number 64</text>`;
 {const [tb,tw,th]=ticketBody();const w=316,sc=w/tw;b+=`<g transform="translate(${(W-w)/2} 430) scale(${sc})">${tb}</g>`;}
 b+=`<g filter="url(#sh)"><path d="M110 60 L310 60 L326 78 L310 96 L110 96 L94 78Z" fill="url(#holo)"/></g><path d="M114 64 L306 64 L319 78 L306 92 L114 92 L101 78Z" fill="none" stroke="#fff" stroke-width=".8" opacity=".7"/><text x="210" y="79" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="16" letter-spacing="3" fill="#fff" filter="url(#tsh2)">FULL HOUSIE</text>`;
 b+=`<circle cx="356" cy="114" r="16" fill="#12071F" stroke="url(#holo)" stroke-width="1.5"/><path d="M350 108 L362 120 M362 108 L350 120" stroke="#F5D0FE" stroke-width="2.2" stroke-linecap="round"/>`;
 return [svg(W,Hh,b),W,Hh];};

// 5 Colour Rush: dark glass cards with neon colour edges on a nebula table
const COL={r:'#EC4899',y:'#F59E0B',g:'#10B981',b:'#3B82F6'};
const back=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><rect x="-38" y="-56" width="76" height="112" rx="9" fill="url(#holo)"/><rect x="-35" y="-53" width="70" height="106" rx="7" fill="url(#space)"/><ellipse cx="0" cy="0" rx="34" ry="44" fill="url(#nebV)"/><circle cx="-20" cy="-34" r=".9" fill="#fff"/><circle cx="22" cy="-26" r="1.1" fill="#fff"/><circle cx="-16" cy="38" r=".9" fill="#fff"/><circle cx="18" cy="40" r=".7" fill="#fff"/><circle cx="-26" cy="10" r=".7" fill="#fff"/>${comet(2,2,15)}</g>`;
const face=(x,y,r,c,v)=>{const wild=c==='w';const edge=wild?'url(#wildB)':COL[c];
 return `<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><rect x="-38" y="-56" width="76" height="112" rx="9" fill="${edge}"/><rect x="-35" y="-53" width="70" height="106" rx="7" fill="#0E0520"/><rect x="-35" y="-53" width="70" height="106" rx="7" fill="url(#shine)" opacity=".12"/>`
 +`<ellipse rx="25" ry="33" transform="rotate(28)" fill="${edge}" opacity=".95"/><ellipse rx="25" ry="33" transform="rotate(28)" fill="url(#shine)" opacity=".35"/><ellipse rx="29" ry="37" transform="rotate(28)" fill="none" stroke="${edge}" stroke-width="1.4" opacity=".6" filter="url(#glw)"/>`
 +`<text y="1.5" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="${v.length>1?24:30}" fill="#fff" stroke="#1A0A2E" stroke-width="1.4" paint-order="stroke">${v}</text>`
 +`<text x="-25" y="-38" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="12" fill="#fff">${v}</text><text x="25" y="39" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-weight="800" font-size="12" fill="#fff" transform="rotate(180 25 39)">${v}</text></g>`;};
items.rush=()=>{H.setSeed(19);const W=620,Hh=420;let b=frame(W,Hh,24,9);
 b+=`<ellipse cx="300" cy="200" rx="262" ry="160" fill="#000" opacity=".5"/><ellipse cx="300" cy="196" rx="262" ry="160" fill="url(#holo)"/><ellipse cx="300" cy="196" rx="252" ry="150" fill="#0B0418"/><ellipse cx="300" cy="196" rx="226" ry="128" fill="url(#space)"/><ellipse cx="240" cy="170" rx="150" ry="90" fill="url(#nebV)"/><ellipse cx="380" cy="230" rx="130" ry="80" fill="url(#nebP)"/>`+`<clipPath id="tb"><ellipse cx="300" cy="196" rx="226" ry="128"/></clipPath><g clip-path="url(#tb)">${stars(74,68,452,256,120)}</g>`;
 for(let i=0;i<22;i++){const a=i/22*Math.PI*2;b+=star4(300+Math.cos(a)*239,196+Math.sin(a)*139,3.4,'#FDF4FF');}
 b+=hText(300,286,'COLOUR RUSH',15,5);
 b+=`<path d="M232 160 A78 60 0 0 1 368 160" stroke="url(#holoT)" stroke-width="2.4" fill="none"/><path d="M362 150 l10 12 l-14 2z" fill="#F5D0FE"/><path d="M368 232 A78 60 0 0 1 232 232" stroke="url(#holoT)" stroke-width="2.4" fill="none"/><path d="M238 242 l-10 -12 l14 -2z" fill="#F5D0FE"/>`;
 b+=back(140,190,-8)+back(146,186,-2)+back(152,182,4)+`<text x="148" y="262" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="12" fill="#F5D0FE">DRAW PILE</text>`;
 b+=face(290,196,-10,'g','4')+face(306,192,6,'r','7');
 [['b','2',-24],['y','5',-14],['g','9',-4],['r','+2',6],['w','W',16],['r','⇄',26]].forEach(([c,v,r],i)=>b+=face(446+i*21,330+Math.abs(i-2.5)*4,r,c,v));
 return [svg(W,Hh,b),W,Hh];};

// 6 Show card back: a spiral galaxy round a big eclipse, holographic frame, GALAXY plate
items.show=()=>{H.setSeed(23);const W=200,Hh=290;let b=frame(W,Hh,16,8)+`<rect x="16" y="16" width="${W-32}" height="${Hh-32}" rx="8" fill="none" stroke="#F5D0FE" stroke-width=".8" opacity=".6"/>`;
 b+=galaxy(100,140,80,140)+medal(100,140,36);
 b+=star4(32,34,6)+star4(168,34,6)+star4(32,256,6)+star4(168,256,6);
 b+=`<g filter="url(#sh)"><rect x="46" y="220" width="108" height="28" rx="7" fill="url(#holo)"/></g><rect x="48.5" y="222.5" width="103" height="23" rx="5.5" fill="#12071F"/><text x="102" y="${234+13*.34}" text-anchor="middle" font-family="${F}" font-weight="800" font-size="13" letter-spacing="4" fill="#F5D0FE">GALAXY</text>`;
 return [svg(W,Hh,b),W,Hh];};

// 7 Find the Spy card: a classified transmission — dark glass panel with a radar, the eclipse as the seal, TOP SECRET plate with small flags
items.spy=()=>{H.setSeed(29);const W=320,Hh=220;let b=frame(W,Hh,14,8);
 b+=`<text x="160" y="28" text-anchor="middle" dominant-baseline="central" font-family="${F}" font-style="italic" font-size="13" fill="#F5D0FE">transmission from deep space</text>`;
 b+=`<g filter="url(#sh)"><rect x="84" y="42" width="152" height="118" rx="12" fill="url(#holo)"/></g><rect x="86.5" y="44.5" width="147" height="113" rx="10" fill="#0B0418"/>`;
 b+=`<g opacity=".8">`;for(const r of [18,34,50])b+=`<circle cx="160" cy="101" r="${r}" fill="none" stroke="#E879F9" stroke-width=".8" opacity=".5"/>`;b+=`<path d="M110 101H210M160 51V151" stroke="#E879F9" stroke-width=".6" opacity=".4"/><path d="M160 101L203 76A50 50 0 0 1 210 101Z" fill="#E879F9" opacity=".22"/></g>`;
 for(let i=0;i<5;i++)b+=`<rect x="96" y="${54+i*7}" width="${10+((i*7)%4)*5}" height="2.2" rx="1" fill="#F5D0FE" opacity=".45"/>`;
 b+=`<g transform="translate(160 101)">${ecl(20)}</g>`;
 const ry=187;for(const m of [1,-1]){const Xx=x=>160+m*(x-160);b+=`<path d="M${Xx(78)} ${ry-7} C${Xx(70)} ${ry-12} ${Xx(64)} ${ry-3} ${Xx(55)} ${ry-9} L${Xx(60)} ${ry+1} L${Xx(53)} ${ry+9} C${Xx(62)} ${ry+12} ${Xx(68)} ${ry+4} ${Xx(78)} ${ry+7}Z" fill="#C026D3" stroke="#F5D0FE" stroke-width=".8"/>`;}
 b+=`<g filter="url(#sh)"><rect x="74" y="${ry-14}" width="172" height="28" rx="7" fill="url(#holo)"/></g><rect x="76.5" y="${ry-11.5}" width="167" height="23" rx="5.5" fill="#12071F"/><text x="162" y="${ry+14*.34}" text-anchor="middle" font-family="${F}" font-weight="800" font-size="14" letter-spacing="4" fill="#F5D0FE">TOP SECRET</text>`;
 return [svg(W,Hh,b),W,Hh];};

const only=process.argv.slice(2);
for(const [name,fn] of Object.entries(items)){if(only.length&&!only.includes(name))continue;const [s,w,h]=fn();const k=2;const W=w*k,Hh=h*k;const html=path.join(OUT,name+'.html');
 fs.writeFileSync(html,`<html><head><meta charset="utf-8"></head><body style="margin:0;background:transparent">${s.replace('<svg ','<svg style="width:'+W+'px;height:'+Hh+'px;display:block" ')}</body></html>`);
 execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+W+','+Hh,'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');
