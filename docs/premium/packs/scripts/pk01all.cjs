const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const src=fs.readFileSync(path.join(__dirname,'pk01i.cjs'),'utf8').split('\n').slice(2,19).join('\n');
const {H,heart,hc,DEFS,gem,frame,svg}=new Function(src+';return {H,heart,hc,DEFS,gem,frame,svg};')();
const OUT=path.join(__dirname,'pk01all');fs.mkdirSync(OUT,{recursive:true});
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

// 4 Winner card (Full Housie)
items.win=()=>{const W=420,Hh=640;let b=`<rect width="${W}" height="${Hh}" fill="#12030A"/>${hearts(W,Hh,40,11,.16)}`;
 b+=`<defs><radialGradient id="wglow" cx=".5" cy=".28" r=".6"><stop offset="0" stop-color="#E0143E" stop-opacity=".55"/><stop offset="1" stop-color="#E0143E" stop-opacity="0"/></radialGradient></defs>`;
 b+=`<g transform="translate(30 70)">${frame(360,520,26,12)}</g><rect x="42" y="82" width="336" height="496" rx="18" fill="url(#wglow)"/>`;
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;b+=`<path d="M210 220 L${210+Math.cos(a)*260} ${220+Math.sin(a)*260} L${210+Math.cos(a+.09)*260} ${220+Math.sin(a+.09)*260}Z" fill="#FFD9A0" opacity=".07"/>`;}
 b+=`<g filter="url(#sh)"><path d="M150 250 L140 180 L178 210 L210 160 L242 210 L280 180 L270 250Z" fill="url(#gold)"/><rect x="146" y="246" width="128" height="18" rx="5" fill="url(#gold)"/></g>`;
 b+=gem(210,214,34)+gem(160,256,12,false)+gem(260,256,12,false)+gem(140,178,10,false)+gem(280,178,10,false)+gem(210,158,12,false);
 b+=goldText(210,310,'CONGRATULATIONS!',30);
 b+=`<rect x="64" y="340" width="292" height="74" rx="16" fill="#1E050B" stroke="url(#gold)" stroke-width="1.6"/><circle cx="104" cy="377" r="24" fill="url(#gold)"/><circle cx="104" cy="377" r="21" fill="#F6C1CC"/><text x="104" y="378" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="700" font-size="18" fill="#7A0F2A">R</text><text x="142" y="368" font-family="${SANS}" font-weight="700" font-size="20" fill="#FFF3D6">Ravi</text><text x="142" y="392" font-family="${SANS}" font-size="14" fill="#F3B6C4">Full Housie</text><rect x="268" y="362" width="76" height="30" rx="15" fill="url(#gold)"/><text x="306" y="378" text-anchor="middle" dominant-baseline="central" font-family="${SANS}" font-weight="800" font-size="15" fill="#3A0A16">₹250</text>`;
 // mini ticket pattern of hearts
 b+=`<rect x="94" y="432" width="232" height="84" rx="12" fill="url(#ivory)" stroke="url(#gold)" stroke-width="1.6"/>`;
 const on=[[1,1,1,1,1,0,0,0,0],[1,1,1,0,0,0,0,1,1],[1,0,0,0,0,1,1,1,1]];
 on.forEach((r,ri)=>r.forEach((v,ci)=>{const x=110+ci*25,y=450+ri*24;b+=v?gem(x,y,17,false):`<circle cx="${x}" cy="${y}" r="2.5" fill="#E7C9A8"/>`;}));
 b+=`<text x="210" y="540" text-anchor="middle" font-family="${SANS}" font-size="14" fill="#F3B6C4">Full Housie</text>`;
 b+=`<g filter="url(#sh)"><path d="M110 60 L310 60 L326 78 L310 96 L110 96 L94 78Z" fill="url(#gold)"/></g><text x="210" y="79" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="17" letter-spacing="3" fill="#3A0A16">♥ FULL HOUSIE ♥</text>`;
 b+=`<circle cx="356" cy="114" r="16" fill="#1E050B" stroke="url(#gold)" stroke-width="1.5"/><path d="M350 108 L362 120 M362 108 L350 120" stroke="#FFE7A8" stroke-width="2.2" stroke-linecap="round"/>`;
 b+=gem(70,566,22)+gem(350,566,22);
 return [svg(`0 0 ${W} ${Hh}`,b),W,Hh];};

// 5 Show card back
items.show=()=>{const W=200,Hh=290;let b=`<g filter="url(#sh)"><rect x="6" y="6" width="188" height="278" rx="16" fill="url(#gold)"/></g><rect x="12" y="12" width="176" height="266" rx="12" fill="url(#vel)"/>`;
 b+=`<defs><pattern id="hp" width="22" height="22" patternUnits="userSpaceOnUse"><g opacity=".22">${hc(11,11,9,'#FF8DA4')}</g></pattern></defs><rect x="12" y="12" width="176" height="266" rx="12" fill="url(#hp)"/>`;
 b+=`<rect x="22" y="22" width="156" height="246" rx="9" fill="none" stroke="url(#gold)" stroke-width="1.4"/><rect x="27" y="27" width="146" height="236" rx="7" fill="none" stroke="url(#gold)" stroke-width=".6" opacity=".7"/>`;
 b+=`<circle cx="100" cy="145" r="46" fill="url(#gold)"/><circle cx="100" cy="145" r="41" fill="#3A0A16"/>${gem(100,145,58)}`;
 [[34,34],[166,34],[34,256],[166,256]].forEach(([x,y])=>b+=gem(x,y,14,false));
 return [svg(`0 0 ${W} ${Hh}`,b),W,Hh];};

// 6 Spy card
items.spy=()=>{const W=300,Hh=210;let b=`<g filter="url(#sh)"><rect x="8" y="8" width="284" height="194" rx="14" fill="url(#gold)"/></g><rect x="12" y="12" width="276" height="186" rx="11" fill="url(#ivory)"/><rect x="12" y="12" width="276" height="186" rx="11" fill="#000" filter="url(#pgrain)"/>`;
 b+=`<path d="M12 22 L150 116 L288 22" fill="none" stroke="#D9B98E" stroke-width="2"/><path d="M12 198 L120 108 M288 198 L180 108" stroke="#E6CFAE" stroke-width="1.5"/>`;
 b+=`<g filter="url(#sh)"><circle cx="150" cy="116" r="34" fill="#9A0A27"/></g>`;
 let blob='';for(let k=0;k<16;k++){const a=k/16*Math.PI*2,r=34+(k%2?3:-1);blob+=(k?'L':'M')+(150+Math.cos(a)*r).toFixed(1)+' '+(116+Math.sin(a)*r).toFixed(1);}
 b+=`<path d="${blob}Z" fill="url(#ruby)"/><circle cx="150" cy="116" r="24" fill="none" stroke="#5E0416" stroke-width="1.5" opacity=".7"/>${hc(150,116,26,'#5E0416','opacity=".75"')}`;
 b+=goldText(150,172,'TOP SECRET',18)+`<text x="150" y="40" text-anchor="middle" font-family="${SER}" font-style="italic" font-size="13" fill="#9A5A3A">for your eyes only</text>`;
 return [svg(`0 0 ${W} ${Hh}`,b),W,Hh];};

// 7 Colour Rush: deck back + hand on a velvet table
items.rush=()=>{const W=520,Hh=330;let b=`<rect width="${W}" height="${Hh}" rx="22" fill="url(#gold)"/><rect x="6" y="6" width="${W-12}" height="${Hh-12}" rx="18" fill="url(#vel)"/>${hearts(W,Hh,18,5,.1)}`;
 const back=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><rect x="-38" y="-56" width="76" height="112" rx="10" fill="url(#gold)"/><rect x="-34" y="-52" width="68" height="104" rx="8" fill="#3A0A16"/><rect x="-34" y="-52" width="68" height="104" rx="8" fill="url(#hp2)"/><ellipse cx="0" cy="0" rx="26" ry="38" fill="url(#ruby)" stroke="url(#gold)" stroke-width="2" transform="rotate(20)"/>${goldText(0,0,'RUSH',13)}</g>`;
 b+=`<defs><pattern id="hp2" width="14" height="14" patternUnits="userSpaceOnUse"><g opacity=".25">${hc(7,7,6,'#FF8DA4')}</g></pattern></defs>`;
 b+=back(92,140,-6)+back(98,136,4);
 b+=`<text x="95" y="222" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="12" fill="#F3B6C4">Draw pile</text>`;
 const COL={r:['#FF5A7A','#C3123A'],y:['#FFD66B','#D89B12'],g:['#43D18A','#0F8A4E'],b:['#5AA8FF','#1F5FD1']};
 const face=(x,y,r,c,v)=>{const [l,d]=COL[c];return `<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><defs><linearGradient id="f${c}${v}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l}"/><stop offset="1" stop-color="${d}"/></linearGradient></defs><rect x="-38" y="-56" width="76" height="112" rx="10" fill="url(#gold)"/><rect x="-34" y="-52" width="68" height="104" rx="8" fill="url(#f${c}${v})"/><path d="${H}" transform="scale(2.6) translate(0 1)" fill="#fff" opacity=".92"/><text x="0" y="0" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="26" fill="${d}">${v}</text><text x="-24" y="-38" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="13" fill="#fff">${v}</text><text x="24" y="40" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="13" fill="#fff" transform="rotate(180 24 40)">${v}</text></g>`;};
 b+=face(220,136,0,'r','7');
 b+=`<text x="220" y="222" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="12" fill="#F3B6C4">Top card</text>`;
 b+=`<circle cx="220" cy="136" r="78" fill="none" stroke="url(#gold)" stroke-width="1.5" stroke-dasharray="4 6" opacity=".6"/>`;
 // hand fan
 [['r','2',-24],['y','5',-12],['g','9',0],['b','+2',12],['r','⇄',24]].forEach(([c,v,r],i)=>b+=face(392+i*14,236,r,c,v));
 return [svg(`0 0 ${W} ${Hh}`,b),W,Hh];};

for(const [name,fn] of Object.entries(items)){const [s,w,h]=fn();const k=2;const W=w*k,Hh=h*k;const html=path.join(OUT,name+'.html');
 fs.writeFileSync(html,`<html><body style="margin:0;background:transparent">${s.replace('<svg ','<svg style="width:'+W+'px;height:'+Hh+'px;display:block" ')}</body></html>`);
 execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+W+','+Hh,'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');
