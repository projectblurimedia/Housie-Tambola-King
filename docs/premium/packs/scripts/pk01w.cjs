const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const src=fs.readFileSync(path.join(__dirname,'pk01i.cjs'),'utf8').split('\n').slice(2,19).join('\n');
const {H,heart,hc,DEFS,gem,frame,svg}=new Function(src+';return {H,heart,hc,DEFS,gem,frame,svg};')();
const OUT=path.join(__dirname,'pk01w');fs.mkdirSync(OUT,{recursive:true});
const SER='Cambria, Georgia, serif',SANS='Segoe UI, Arial, sans-serif';
const goldText=(x,y,t,fs,anchor='middle',w=800)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central" font-family="${SER}" font-weight="${w}" font-size="${fs}" fill="url(#goldt)" stroke="#2A0610" stroke-width="${fs*.06}" paint-order="stroke">${t}</text>`;
const hearts=(W,Hh,n,seed,op=.12,col='#FF6B8A')=>{let o='';let s=seed;const r=()=>(s=(s*9301+49297)%233280)/233280;for(let i=0;i<n;i++)o+=hc(r()*W,r()*Hh,6+r()*10,col,`opacity="${op}" transform-origin="0 0"`);return o;};
const items={};

// 1 App theme: a phone home screen
items.theme=()=>{const W=300,Hh=600;let b=`<rect width="${W}" height="${Hh}" rx="34" fill="#140308"/><rect x="8" y="8" width="${W-16}" height="${Hh-16}" rx="28" fill="#FFF7F8"/>`;
 b+=`<clipPath id="scr"><rect x="8" y="8" width="${W-16}" height="${Hh-16}" rx="28"/></clipPath><g clip-path="url(#scr)">`;
 b+=`<rect x="8" y="8" width="${W-16}" height="150" fill="url(#vel)"/>${hearts(W,150,14,7,.22)}<rect x="8" y="156" width="${W-16}" height="2.5" fill="url(#gold)"/>`;
 b+=`<circle cx="40" cy="62" r="17" fill="url(#gold)"/><circle cx="40" cy="62" r="14.5" fill="#3A0A16"/>${gem(40,62,16)}`;
 b+=goldText(150,58,'HOUSIE',22)+goldText(150,84,'TAMBOLA KING',15);
 b+=`<circle cx="262" cy="62" r="16" fill="url(#gold)"/><circle cx="262" cy="62" r="13.5" fill="#F6C1CC"/><text x="262" y="63" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="13" fill="#7A0F2A">R</text>`;
 b+=`<rect x="225" y="86" width="74" height="20" rx="10" fill="#2A0610" stroke="url(#gold)"/><circle cx="238" cy="96" r="6" fill="url(#gold)"/><text x="262" y="97" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="10" fill="#FFE7A8">1.2K</text>`;
 // create / join
 const card=(x,y,w,h,c1,c2,t,icon)=>`<defs><linearGradient id="cg${t.replace(/\W/g,"")}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="url(#cg${t.replace(/\W/g,"")})"/></g><rect x="${x}" y="${y}" width="${w}" height="${h/2}" rx="16" fill="url(#sheen)" opacity=".35"/><rect x="${x+.5}" y="${y+.5}" width="${w-1}" height="${h-1}" rx="15.5" fill="none" stroke="#FFE3EA" stroke-opacity=".5"/>${hc(x+w-24,y+24,26,'#fff','opacity=".18"')}<rect x="${x+12}" y="${y+12}" width="30" height="30" rx="9" fill="#fff" fill-opacity=".22"/><text x="${x+27}" y="${y+28}" text-anchor="middle" dominant-baseline="central" font-size="16" fill="#fff" font-family="${SANS}" font-weight="700">${icon}</text><text x="${x+12}" y="${y+h-22}" font-family="${SANS}" font-weight="700" font-size="15" fill="#fff">${t}</text>`;
 b+=card(22,176,124,96,'#E0143E','#7A0A27','Create Room','+')+card(154,176,124,96,'#F25A7A','#B0103A','Join Room','→');
 // section + room cards
 b+=`<text x="24" y="300" font-family="${SANS}" font-weight="700" font-size="14" fill="#3A0A16">My rooms</text><rect x="24" y="308" width="40" height="2.5" rx="1" fill="url(#gold)"/>`;
 const room=(y,t,s,live)=>`<g filter="url(#sh)"><rect x="22" y="${y}" width="256" height="62" rx="14" fill="#fff"/></g><rect x="22.5" y="${y+.5}" width="255" height="61" rx="13.5" fill="none" stroke="#F3C6D0"/><rect x="34" y="${y+11}" width="40" height="40" rx="12" fill="url(#ruby)"/>${hc(54,y+31,20,'#fff','opacity=".9"')}<text x="86" y="${y+26}" font-family="${SANS}" font-weight="700" font-size="13" fill="#2A0610">${t}</text><text x="86" y="${y+44}" font-family="${SANS}" font-size="11" fill="#9A5A6A">${s}</text><rect x="${live?222:214}" y="${y+21}" width="${live?44:52}" height="20" rx="10" fill="${live?'#E0143E':'#F6E3B8'}"/><text x="${live?244:240}" y="${y+31.5}" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="10" fill="${live?'#fff':'#7A5214'}">${live?'LIVE':'Series'}</text>`;
 b+=room(322,'Valentine Housie','8 players · Game 3','live')+room(394,'Family Night','5 players · Lobby','')+room(466,'Kitty Party','12 players · Ended','');
 // daily bonus strip
 b+=`<rect x="22" y="540" width="256" height="40" rx="12" fill="url(#vel)" stroke="url(#gold)"/>${gem(44,560,16)}<text x="64" y="561" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="12" fill="#FFE7A8">Daily bonus · 2 of 5</text>`;
 b+=`</g>`;return [svg(`0 0 ${W} ${Hh}`,b),W,Hh];};

// 2 Profile ring
items.ring=()=>{const W=260,Hh=260,c=130;let b=`<rect width="${W}" height="${Hh}" fill="none"/>`;
 b+=`<circle cx="${c}" cy="${c}" r="98" fill="url(#gold)" filter="url(#sh)"/><circle cx="${c}" cy="${c}" r="92" fill="url(#vel)"/><circle cx="${c}" cy="${c}" r="80" fill="url(#gold)"/>`;
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2-Math.PI/2;const x=c+Math.cos(a)*86,y=c+Math.sin(a)*86;b+=`<g transform="rotate(${a*180/Math.PI+90} ${x} ${y})">${gem(x,y,i%3===0?15:10,false)}</g>`;}
 b+=`<circle cx="${c}" cy="${c}" r="74" fill="#F6C1CC"/><circle cx="${c}" cy="${c-18}" r="26" fill="#C97A8A"/><path d="M${c-50} ${c+62} Q${c} ${c-6} ${c+50} ${c+62}" fill="#C97A8A"/><circle cx="${c}" cy="${c}" r="74" fill="none" stroke="#3A2408" stroke-width="2"/>`;
 b+=`<g filter="url(#sh)">${gem(c,c-100,30,false)}</g>${gem(c-24,c-94,13,false)}${gem(c+24,c-94,13,false)}`;
 b+=`<path d="M${c-60} ${c+90} Q${c} ${c+112} ${c+60} ${c+90}" stroke="url(#gold)" stroke-width="10" fill="none" stroke-linecap="round"/>${gem(c,c+101,18,false)}`;
 return [svg(`0 0 ${W} ${Hh}`,b),W,Hh];};

// 3 Name badge
items.badge=()=>{const W=300,Hh=90;let b=`<g filter="url(#sh)"><rect x="10" y="18" width="280" height="54" rx="27" fill="url(#gold)"/></g><defs><linearGradient id="bdg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9A0A27"/><stop offset=".5" stop-color="#E0143E"/><stop offset="1" stop-color="#9A0A27"/></linearGradient></defs><rect x="13" y="21" width="274" height="48" rx="24" fill="url(#bdg)"/><rect x="13" y="21" width="274" height="22" rx="11" fill="url(#sheen)" opacity=".45"/>${hearts(300,90,8,3,.18,'#fff')}`;
 b+=`<circle cx="45" cy="45" r="19" fill="url(#gold)"/><circle cx="45" cy="45" r="16" fill="#5E0416"/>${gem(45,45,22,false)}<text x="164" y="46" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="24" fill="#FFF3D6" stroke="#4A0414" stroke-width="1.2" paint-order="stroke" letter-spacing="1">Sweetheart</text>`;
 return [svg(`0 0 ${W} ${Hh}`,b),W,Hh];};


const ticketBody=()=>{const rows=[[3,0,24,0,45,51,0,72,0],[0,15,0,33,0,58,64,0,88],[8,0,27,39,0,0,67,79,0]];
 const cw=56,x0=34,y0=34,W=x0*2+9*cw,Hh=y0*2+3*cw;
 let o=frame(W,Hh,18,10)+'<rect x="18" y="18" width="'+(W-36)+'" height="'+(Hh-36)+'" rx="8" fill="none" stroke="url(#gold)" stroke-width="1"/>';
 [1,2].forEach(i=>o+='<path d="M'+(x0+8)+' '+(y0+i*cw)+'H'+(x0+9*cw-8)+'" stroke="url(#gold)" stroke-width=".6" stroke-dasharray="1 4" opacity=".7"/>');
 rows.forEach((r,ri)=>r.forEach((n,ci)=>{const x=x0+ci*cw+cw/2,y=y0+ri*cw+cw/2;
  if(!n){o+=hc(x,y,9,'none','stroke="#C9A14A" stroke-width="2" opacity=".25"');return;}
  o+='<circle cx="'+x+'" cy="'+y+'" r="24" fill="#E0143E" opacity=".12"/>'+gem(x,y,46)+'<text x="'+x+'" y="'+y+'" dominant-baseline="central" text-anchor="middle" font-family="Cambria, Times New Roman" font-weight="700" font-size="18" fill="#FFF6E6" filter="url(#emb)">'+n+'</text>';}));
 o+='<g transform="translate('+(W/2)+' 10)"><rect x="-26" y="-7" width="52" height="14" rx="7" fill="url(#gold)"/>'+hc(0,0,10,'#8E0A24')+'</g>';
 return [o,W,Hh];};
// 4 Winner card (Full Housie)
items.win=()=>{const W=420,Hh=640;let b=`<rect width="${W}" height="${Hh}" fill="#12030A"/>${hearts(W,Hh,40,11,.16)}`;
 b+=`<defs><radialGradient id="wglow" cx=".5" cy=".28" r=".6"><stop offset="0" stop-color="#E0143E" stop-opacity=".55"/><stop offset="1" stop-color="#E0143E" stop-opacity="0"/></radialGradient></defs>`;
 b+=`<g transform="translate(30 70)">${frame(360,520,26,12)}</g><rect x="42" y="82" width="336" height="496" rx="18" fill="url(#wglow)"/>`;
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;b+=`<path d="M210 220 L${210+Math.cos(a)*260} ${220+Math.sin(a)*260} L${210+Math.cos(a+.09)*260} ${220+Math.sin(a+.09)*260}Z" fill="#FFD9A0" opacity=".07"/>`;}
 b+=`<g filter="url(#sh)"><path d="M150 250 L140 180 L178 210 L210 160 L242 210 L280 180 L270 250Z" fill="url(#gold)"/><rect x="146" y="246" width="128" height="18" rx="5" fill="url(#gold)"/></g>`;
 b+=gem(210,214,34)+gem(160,256,12,false)+gem(260,256,12,false)+gem(140,178,10,false)+gem(280,178,10,false)+gem(210,158,12,false);
 b+=goldText(210,310,'CONGRATULATIONS!',30);
 b+=`<rect x="64" y="340" width="292" height="74" rx="16" fill="#1E050B" stroke="url(#gold)" stroke-width="1.6"/><circle cx="104" cy="377" r="24" fill="url(#gold)"/><circle cx="104" cy="377" r="21" fill="#F6C1CC"/><text x="104" y="378" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="18" fill="#7A0F2A">R</text><text x="142" y="368" font-family="${SANS}" font-weight="700" font-size="20" fill="#FFF3D6">Ravi</text><text x="142" y="392" font-family="${SANS}" font-size="14" fill="#F3B6C4">Full Housie</text><rect x="268" y="362" width="76" height="30" rx="15" fill="url(#gold)"/><text x="306" y="378" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="800" font-size="15" fill="#3A0A16">₹250</text>`;
 // the winner's ticket, drawn exactly like the PK01 Housie ticket (all numbers struck = Full Housie)
 {const [tb,tw,th]=ticketBody();const w=300,sc=w/tw,h=th*sc;b+='<g transform="translate('+((W-w)/2)+' 428) scale('+sc+')">'+tb+'</g>';
  b+='<text x="210" y="'+(428+h+18)+'" text-anchor="middle" font-family="'+SANS+'" font-size="14" fill="#F3B6C4">Full Housie</text>';}
 b+=`<g filter="url(#sh)"><path d="M110 60 L310 60 L326 78 L310 96 L110 96 L94 78Z" fill="url(#gold)"/></g><text x="210" y="79" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="17" letter-spacing="3" fill="#3A0A16">♥ FULL HOUSIE ♥</text>`;
 b+=`<circle cx="356" cy="114" r="16" fill="#1E050B" stroke="url(#gold)" stroke-width="1.5"/><path d="M350 108 L362 120 M362 108 L350 120" stroke="#FFE7A8" stroke-width="2.2" stroke-linecap="round"/>`;
 b+=gem(70,566,22)+gem(350,566,22);
 return [svg(`0 0 ${W} ${Hh}`,b),W,Hh];};

for(const [name,fn] of Object.entries(items)){const [s,w,h]=fn();const k=2;const W=w*k,Hh=h*k;const html=path.join(OUT,name+'.html');
 fs.writeFileSync(html,`<html><body style="margin:0;background:transparent">${s.replace('<svg ','<svg style="width:'+W+'px;height:'+Hh+'px;display:block" ')}</body></html>`);
 execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+W+','+Hh,'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');
