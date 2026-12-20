// PK08 Brushed Steel — the rest of the pack (theme, ring, badge, winner card, Colour Rush, Show back, Spy card)
// Uses the approved board helpers from pk08v.cjs: brushed steel, carbon fibre, hex bolts, amber lume watch-plate symbol.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
let src=fs.readFileSync(path.join(__dirname,'pk08v.cjs'),'utf8');
src=src.slice(0,src.indexOf('for(const [name,fn] of [['));
src=src.replace("const OUT=path.join(__dirname,'pk08v');fs.mkdirSync(OUT,{recursive:true});","");
src=src.replace(/function bezel\(x,y,r,num='',fs=0\)\{[^}]*\}/,"function bezel(x,y,r,num='',fs=0){return num?globalThis.PK08STRIKE(x,y,r,String(num)):globalThis.PK08SYM(x,y,r*.95);}");
src=src.replace('<defs>${DEFS}</defs>','<defs>${DEFS}${globalThis.PK08EX||""}</defs>');
src=src.replace('st=new Set([3,24,51,15,58,64,27,79])','st=globalThis.ALLST?{has:()=>true}:new Set([3,24,51,15,58,64,27,79])');
const H8=new Function('require','__dirname',src+';return {svg,plate,carbon,bolt,frame,bplate,bezel,die,P6,P3,AN,AMB,piece,ticket,ludo,draw,biz,F,FN,DEFS};')(require,__dirname);
const {svg,plate,carbon,bolt,frame,bplate,die,P6,P3,AN,F,FN}=H8;
// engraved gear on the amber lume plate (Iron Will / watch-movement symbol)
function gear(x,y,r){const T=8,ro=r,ri=r*.78;let d='';for(let i=0;i<T*4;i++){const a=i/(T*4)*Math.PI*2-Math.PI/2;const rad=(i%4<2)?ro:ri;d+=(i?'L':'M')+(x+Math.cos(a)*rad).toFixed(2)+' '+(y+Math.sin(a)*rad).toFixed(2);}
 return '<path d="'+d+'Z" fill="#2A1A06" opacity=".82"/><path d="'+d+'Z" fill="none" stroke="#FDE68A" stroke-opacity=".55" stroke-width="'+(r*.06)+'" transform="translate(0 '+(r*.05)+')"/><circle cx="'+x+'" cy="'+y+'" r="'+(r*.42)+'" fill="url(#amber)"/><circle cx="'+x+'" cy="'+y+'" r="'+(r*.42)+'" fill="none" stroke="#2A1A06" stroke-width="'+(r*.08)+'"/><circle cx="'+x+'" cy="'+y+'" r="'+(r*.14)+'" fill="#2A1A06"/>';}
let GAL=null;const gal=()=>GAL||(GAL=require('./g8b/gal.cjs'));
let RG=null;const rg=()=>RG||(RG=require('./g8b/rings20.cjs'));
globalThis.PK08SYM=(x,y,r)=>rg().sym(x,y,r);globalThis.PK08STRIKE=(x,y,r,t)=>gal().STR[9][1](x,y,r,t);Object.defineProperty(globalThis,'PK08EX',{get:()=>gal().EX+rg().G,configurable:true});
const bezel=(x,y,r)=>rg().sym(x,y,r*.95);
const OUT=path.join(__dirname,'pk08all');fs.mkdirSync(OUT,{recursive:true});
let n=0;const uid=p=>p+(n++);
const lume=(x,y,r,o=.55)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#amberGlow)" opacity="${o}"/>`;
const steelText=(x,y,t,fs,ls=0,col='#1A1D22')=>`<text x="${x+ls/2}" y="${y+fs*.34}" text-anchor="middle" font-family="${FN}" font-weight="800" font-size="${fs}" letter-spacing="${ls}" fill="${col}" stroke="#fff" stroke-opacity=".45" stroke-width="${fs*.03}" paint-order="stroke">${t}</text>`;
const amberText=(x,y,t,fs,ls=0)=>`<text x="${x+ls/2}" y="${y+fs*.34}" text-anchor="middle" font-family="${FN}" font-weight="800" font-size="${fs}" letter-spacing="${ls}" fill="url(#amber)" stroke="#000" stroke-width="${fs*.05}" paint-order="stroke" filter="url(#glw)">${t}</text>`;
// steel name plate with bolts each end (TOP SECRET, STEEL …)
const nplate=(cx,cy,w,h,t,fs,ls=4)=>`<g filter="url(#sh)">${plate(cx-w/2,cy-h/2,w,h,6,'url(#steelV)')}</g><rect x="${cx-w/2}" y="${cy-h/2}" width="${w}" height="${h}" rx="6" fill="none" stroke="#fff" stroke-width="1"/>`+bolt(cx-w/2+9,cy,3.2)+bolt(cx+w/2-9,cy,3.2)+steelText(cx,cy,t,fs,ls);
const items={};

// ---------- APP THEME ----------
items.theme=()=>{const W=300,Hh=600;let b=`<rect width="${W}" height="${Hh}" rx="34" fill="#0B0C0E"/><clipPath id="scr"><rect x="8" y="8" width="${W-16}" height="${Hh-16}" rx="28"/></clipPath><g clip-path="url(#scr)">`;
 b+=carbon(8,8,W-16,Hh-16,0);
 b+=plate(8,8,W-16,150,0,'url(#steelV)')+`<rect x="8" y="156" width="${W-16}" height="3" fill="url(#amber)"/>`+lume(150,157,90,.35);
 [[22,22],[278,22],[22,144],[278,144]].forEach(([x,y])=>b+=bolt(x,y,4));
 b+=bezel(42,64,18)+steelText(150,58,'HOUSIE',22,2)+steelText(150,84,'TAMBOLA KING',13,1,'#2B2F36');
 b+=`<circle cx="262" cy="62" r="16" fill="url(#ringS)"/><circle cx="262" cy="62" r="13" fill="#1A1D22"/><text x="262" y="${62+13*.34}" text-anchor="middle" font-family="${F}" font-weight="700" font-size="13" fill="#FDE68A">R</text>`;
 b+=`<rect x="214" y="88" width="70" height="20" rx="10" fill="#1A1D22" stroke="url(#ringS)"/>${bezel(227,98,7)}<text x="253" y="${98+10*.34}" text-anchor="middle" font-family="${F}" font-weight="700" font-size="10" fill="#FDE68A">1.2K</text>`;
 b+=`<g filter="url(#shD)">${plate(22,176,124,96,16,'url(#steelV)')}</g><rect x="22" y="176" width="124" height="96" rx="16" fill="none" stroke="#fff" stroke-width="1.2"/>`+bolt(134,188,3.2)+`<circle cx="50" cy="214" r="15" fill="url(#amber)"/><text x="50" y="${214+17*.34}" text-anchor="middle" font-family="${F}" font-weight="700" font-size="17" fill="#1A1D22">+</text><text x="36" y="254" font-family="${F}" font-weight="800" font-size="14" fill="#1A1D22">Create Room</text>`;
 b+=`<g filter="url(#shD)">${carbon(154,176,124,96,16)}</g><rect x="154" y="176" width="124" height="96" rx="16" fill="none" stroke="url(#amber)" stroke-width="1.6"/>`+lume(216,224,60,.25)+`<circle cx="182" cy="214" r="15" fill="url(#ringS)"/><text x="182" y="${214+17*.34}" text-anchor="middle" font-family="${F}" font-weight="700" font-size="17" fill="#1A1D22">→</text><text x="168" y="254" font-family="${F}" font-weight="800" font-size="14" fill="#F2F3F5">Join Room</text>`;
 b+=`<text x="24" y="300" font-family="${F}" font-weight="700" font-size="14" fill="#E5E7EB">My rooms</text><rect x="24" y="308" width="40" height="2.5" rx="1" fill="url(#amber)"/>`;
 const room=(y,t,s,live)=>`<g filter="url(#sh)"><rect x="22" y="${y}" width="256" height="62" rx="14" fill="#1A1D22"/></g><rect x="22" y="${y}" width="256" height="62" rx="14" fill="url(#cfShade)"/><rect x="22" y="${y}" width="256" height="62" rx="14" fill="none" stroke="url(#ringS)" stroke-width="1.2"/>${bezel(54,y+31,19)}<text x="86" y="${y+26}" font-family="${F}" font-weight="700" font-size="13" fill="#F2F3F5">${t}</text><text x="86" y="${y+44}" font-family="${F}" font-size="10.5" fill="#9AA0A8">${s}</text>`+(live?`<rect x="222" y="${y+21}" width="44" height="20" rx="10" fill="url(#amber)"/><text x="244" y="${y+31+10*.34}" text-anchor="middle" font-family="${F}" font-weight="800" font-size="10" fill="#1A1D22">LIVE</text>`:'');
 b+=room(322,'Steel Night','8 players · Game 3',1)+room(394,'Family Night','5 players · Lobby',0)+room(466,'Kitty Party','12 players · Ended',0);
 b+=`<g filter="url(#sh)">${plate(22,540,256,40,12,'url(#steelV)')}</g><rect x="22" y="540" width="256" height="40" rx="12" fill="none" stroke="#fff" stroke-width="1"/>${bezel(44,560,12)}<text x="64" y="${560+12*.34}" font-family="${F}" font-weight="700" font-size="12" fill="#1A1D22">Daily bonus · 2 of 5</text><rect x="196" y="553" width="68" height="14" rx="7" fill="#1A1D22" opacity=".3"/><rect x="196" y="553" width="27" height="14" rx="7" fill="url(#amber)"/>`;
 return [svg(W,Hh,b+'</g>'),W,Hh];};

// ---------- PROFILE RING: knurled watch bezel with minute ticks and amber lume markers, a steel plate crest ----------
items.ring=()=>{const W=300,Hh=340;return [svg(W,Hh,rg().one(rg().RING12)),W,Hh];};

// ---------- NAME BADGE: Iron Will ----------
items.badge=()=>{const W=300,Hh=90;let b=`<g filter="url(#shD)">${plate(10,18,280,54,27,'url(#steelV)')}</g><rect x="10" y="18" width="280" height="54" rx="27" fill="none" stroke="#fff" stroke-width="1.4"/><rect x="16" y="24" width="268" height="42" rx="21" fill="none" stroke="#2B2F36" stroke-width="1" opacity=".6"/>`;
 b+=bezel(46,45,19)+steelText(164,45,'Iron Will',25,1)+bolt(270,45,4.2);
 return [svg(W,Hh,b),W,Hh];};

// ---------- WINNER CARD ----------
items.win=()=>{const W=420,Hh=640;let b=`<rect width="${W}" height="${Hh}" fill="#08090B"/>`+frame(W,Hh,30,16).replace(/^/,'')+carbon(16,16,W-32,Hh-32,16);
 b+=`<clipPath id="wcl"><rect x="16" y="16" width="${W-32}" height="${Hh-32}" rx="16"/></clipPath><g clip-path="url(#wcl)">`;for(let i=0;i<16;i++){const a=i/16*Math.PI*2;b+=`<path d="M210 200 L${210+Math.cos(a)*340} ${200+Math.sin(a)*340} L${210+Math.cos(a+.09)*340} ${200+Math.sin(a+.09)*340}Z" fill="#F59E0B" opacity=".07"/>`;}b+=lume(210,200,150,.45)+`</g>`;
 b+=bezel(210,200,62);
 b+=amberText(210,310,'CONGRATULATIONS!',28,1);
 b+=`<g filter="url(#sh)">${plate(56,340,308,74,16,'url(#steelV)')}</g><rect x="56" y="340" width="308" height="74" rx="16" fill="none" stroke="#fff" stroke-width="1.2"/>`+bolt(68,352,3)+bolt(352,352,3)+bolt(68,402,3)+bolt(352,402,3)+`<circle cx="104" cy="377" r="24" fill="url(#ringS)"/><circle cx="104" cy="377" r="20.5" fill="#1A1D22"/><text x="104" y="${377+18*.34}" text-anchor="middle" font-family="${F}" font-weight="700" font-size="18" fill="#FDE68A">R</text><text x="140" y="368" font-family="${F}" font-weight="700" font-size="17" fill="#1A1D22">Ravi</text><text x="140" y="392" font-family="${F}" font-size="12.5" fill="#3B4048">won ₹250 · on number 64</text>`;
 {globalThis.ALLST=true;const [s,tw]=H8.ticket();globalThis.ALLST=false;const body=s.replace(/^<svg[^>]*>(<defs>[\s\S]*?<\/defs>)?/,'').replace(/<\/svg>$/,'');const w=330,sc=w/tw;b+=`<g transform="translate(${(W-w)/2} 432) scale(${sc})">${body}</g>`;}
 b+=`<g filter="url(#sh)">${plate(110,40,200,34,8,'url(#steelV)')}</g><rect x="110" y="40" width="200" height="34" rx="8" fill="none" stroke="#fff" stroke-width="1"/>`+bolt(122,57,3)+bolt(298,57,3)+steelText(210,57,'FULL HOUSIE',15,3);
 b+=`<circle cx="372" cy="104" r="16" fill="url(#ringS)"/><circle cx="372" cy="104" r="13" fill="#1A1D22"/><path d="M366 98 L378 110 M378 98 L366 110" stroke="#FDE68A" stroke-width="2.2" stroke-linecap="round"/>`;
 return [svg(W,Hh,b),W,Hh];};

// ---------- COLOUR RUSH: carbon table in a bolted steel rim; cards = anodised brushed aluminium with a steel frame ----------
const RC={red:AN[1],green:AN[3],blue:AN[2],amber:AN[0]};
const cback=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)">${carbon(-38,-56,76,112,9)}<rect x="-38" y="-56" width="76" height="112" rx="9" fill="none" stroke="url(#ringS)" stroke-width="2.4"/>${bezel(0,0,18)}${bolt(-30,-48,2.6)}${bolt(30,-48,2.6)}${bolt(-30,48,2.6)}${bolt(30,48,2.6)}</g>`;
const cface=(x,y,r,k,v)=>{const id=uid('cf');const wild=k==='w';let o=`<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><clipPath id="${id}"><rect x="-38" y="-56" width="76" height="112" rx="9"/></clipPath><g clip-path="url(#${id})">`;
 const fill=(cols,x0,y0,w,h)=>{const g=uid('cg');return `<linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cols[0]}"/><stop offset=".55" stop-color="${cols[1]}"/><stop offset="1" stop-color="${cols[2]}"/></linearGradient><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="url(#${g})"/>`;};
 if(wild)o+=fill(RC.red,-38,-56,38,56)+fill(RC.green,0,-56,38,56)+fill(RC.amber,-38,0,38,56)+fill(RC.blue,0,0,38,56);else o+=fill(RC[k],-38,-56,76,112);
 o+=`<rect x="-38" y="-56" width="76" height="112" fill="#fff" filter="url(#brush)" opacity=".35"/></g><rect x="-38" y="-56" width="76" height="112" rx="9" fill="none" stroke="url(#ringS)" stroke-width="2.6"/>`;
 o+=`<g filter="url(#sh)">${plate(-23,-30,46,60,12,'url(#steelV)')}</g><rect x="-23" y="-30" width="46" height="60" rx="12" fill="none" stroke="#fff" stroke-width="1"/>`;
 const ink=wild?'#1A1D22':RC[k][2];const fs=v.length>1?22:28;
 o+=`<text y="${fs*.34}" text-anchor="middle" font-family="${FN}" font-weight="800" font-size="${fs}" fill="${ink}">${v}</text>`;
 o+=`<text x="-27" y="${-42+12*.34}" text-anchor="middle" font-family="${FN}" font-weight="800" font-size="12" fill="#fff" stroke="#000" stroke-opacity=".4" stroke-width="1.4" paint-order="stroke">${v}</text>`;
 return o+'</g>';};
items.rush=()=>{const W=620,Hh=420;let b=frame(W,Hh,24,14)+carbon(14,14,W-28,Hh-28,12);
 b+=`<ellipse cx="300" cy="202" rx="262" ry="160" fill="#000" opacity=".45"/><g filter="url(#shD)"><ellipse cx="300" cy="196" rx="262" ry="160" fill="url(#steel)"/></g><ellipse cx="300" cy="196" rx="262" ry="160" fill="#fff" filter="url(#brushR)" opacity=".4"/><ellipse cx="300" cy="196" rx="262" ry="160" fill="none" stroke="#fff" stroke-width="1.4"/>`;
 b+=`<ellipse cx="300" cy="196" rx="236" ry="134" fill="url(#carbon)"/><ellipse cx="300" cy="196" rx="236" ry="134" fill="url(#cfShade)"/><ellipse cx="300" cy="196" rx="236" ry="134" fill="none" stroke="url(#amber)" stroke-width="2"/>`+lume(300,196,160,.18);
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;b+=bolt(300+Math.cos(a)*249,196+Math.sin(a)*147,3.6);}
 b+=amberText(300,286,'COLOUR RUSH',15,5);
 b+=`<path d="M232 160 A78 60 0 0 1 368 160" stroke="url(#ringS)" stroke-width="2.4" fill="none"/><path d="M362 150 l10 12 l-14 2z" fill="#E5E7EB"/><path d="M368 232 A78 60 0 0 1 232 232" stroke="url(#ringS)" stroke-width="2.4" fill="none"/><path d="M238 242 l-10 -12 l14 -2z" fill="#E5E7EB"/>`;
 b+=cback(140,190,-8)+cback(146,186,-2)+cback(152,182,4)+`<text x="148" y="262" text-anchor="middle" font-family="${F}" font-weight="700" font-size="12" fill="#E5E7EB">DRAW PILE</text>`;
 b+=cface(290,196,-10,'green','4')+cface(306,192,6,'red','7');
 [['blue','2',-24],['amber','5',-14],['green','9',-4],['red','+2',6],['w','W',16],['red','⇄',26]].forEach(([c,v,r],i)=>b+=cface(446+i*21,330+Math.abs(i-2.5)*4,r,c,v));
 return [svg(W,Hh,b),W,Hh];};

// ---------- SHOW CARD BACK: carbon fibre in a brushed steel frame, a big watch plate, STEEL plate ----------
items.show=()=>{const W=200,Hh=290;let b=frame(W,Hh,18,12)+carbon(12,12,W-24,Hh-24,8)+lume(100,128,90,.3);
 const cx=100,cy=128;b+=`<circle cx="${cx}" cy="${cy}" r="62" fill="none" stroke="url(#ringS)" stroke-width="3"/>`;for(let i=0;i<60;i++){const a=i/60*Math.PI*2,L=i%5?3:7;b+=`<path d="M${cx+Math.cos(a)*58} ${cy+Math.sin(a)*58}L${cx+Math.cos(a)*(58-L)} ${cy+Math.sin(a)*(58-L)}" stroke="#C9CDD3" stroke-width="${i%5?.7:1.5}"/>`;}
 b+=bezel(cx,cy,34);
 b+=nplate(100,240,120,30,'STEEL',14,5);
 return [svg(W,Hh,b),W,Hh];};

// ---------- FIND THE SPY: a steel vault door with a dial, the letter clipped on, TOP SECRET plate with steel ribbon flags ----------
items.spy=()=>{const W=320,Hh=220;let b=frame(W,Hh,18,10)+carbon(10,10,W-20,Hh-20,10);
 b+=`<text x="160" y="${30+13*.34}" text-anchor="middle" font-family="${FN}" font-style="italic" font-size="13" fill="#E5E7EB">classified</text>`;
 b+=`<g filter="url(#shD)">${plate(80,44,160,112,12,'url(#steelV)')}</g><rect x="80" y="44" width="160" height="112" rx="12" fill="none" stroke="#fff" stroke-width="1"/>`+bolt(90,54,3)+bolt(230,54,3)+bolt(90,146,3)+bolt(230,146,3);
 b+=`<g transform="rotate(-5 152 100)" filter="url(#sh)"><rect x="100" y="66" width="104" height="68" rx="3" fill="#F4F1EA"/><path d="M100 66L152 102L204 66" fill="none" stroke="#9AA0A8" stroke-width="1.2"/></g>`;
 b+=`<g filter="url(#sh)"><rect x="140" y="58" width="24" height="12" rx="3" fill="url(#steelV)" stroke="#fff" stroke-width=".6"/></g>`;
 b+=bezel(200,118,16);
 const cx=160,cy=181,w=150,h=26,x0=cx-w/2,x1=cx+w/2,t=cy-h/2+4,bt=cy+h/2+2;
 b+=`<path d="M${x0+10} ${t}H${x0-18}L${x0-10} ${(t+bt)/2}L${x0-18} ${bt}H${x0+10}Z" fill="url(#steelV)" stroke="#2B2F36" stroke-width=".8"/><path d="M${x0+10} ${bt}L${x0} ${bt+4}V${bt}Z" fill="#3B4048"/>`;
 b+=`<path d="M${x1-10} ${t}H${x1+18}L${x1+10} ${(t+bt)/2}L${x1+18} ${bt}H${x1-10}Z" fill="url(#steelV)" stroke="#2B2F36" stroke-width=".8"/><path d="M${x1-10} ${bt}L${x1} ${bt+4}V${bt}Z" fill="#3B4048"/>`;
 b+=nplate(cx,cy,w,h,'TOP SECRET',13,4);
 return [svg(W,Hh,b),W,Hh];};

items.ticket=()=>H8.ticket();items.biz=()=>H8.biz();items.ludo=()=>H8.ludo();items.draw=()=>H8.draw();
module.exports={items,H8};
if(require.main===module){const only=process.argv.slice(2);
for(const [name,fn] of Object.entries(items)){if(only.length&&!only.includes(name))continue;let [s,w,h]=fn();const k=2;const W=w*k,Hh=h*k;const html=path.join(OUT,name+'.html');
 fs.writeFileSync(html,`<html><head><meta charset="utf-8"></head><body style="margin:0;background:transparent">${s.replace('<svg ','<svg style="width:'+W+'px;height:'+Hh+'px;display:block" ')}</body></html>`);
 execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--virtual-time-budget=5000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+W+','+Hh,'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');}
