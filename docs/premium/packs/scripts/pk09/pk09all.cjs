// PK09 Black Rose — the rest of the pack: app theme, profile ring, name badge, winner card, Colour Rush, Show back, Spy card.
// Uses the approved boards and the gold-edged closed rose from pk09v.cjs.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
let src=fs.readFileSync(path.join(__dirname,'pk09v.cjs'),'utf8');
src=src.slice(0,src.indexOf("for(const [name,fn] of [['ticket'"));
src=src.replace("const OUT=path.join(__dirname,'pk09v');fs.mkdirSync(OUT,{recursive:true});","");
src=src.replace('st=new Set([3,24,51,15,58,64,27,79])','st=globalThis.ALLST9?{has:()=>true}:new Set([3,24,51,15,58,64,27,79])');
// ROSE41: owner's pick — the rose pair symbol everywhere, a single gold-edged cupped rose under numbers
{const a=src.indexOf('function rose(x,y,r'),b=src.indexOf('return o;}',a)+10;
 src=src.slice(0,a)+"const RP=require('./rosepair.cjs');function rose(x,y,r,num='',fs=0,rot=0){if(num){let o=RP.roseCup(x,y,r*.95);o+='<text x=\"'+x+'\" y=\"'+f2(y+r*.2)+'\" dominant-baseline=\"central\" text-anchor=\"middle\" font-family=\"'+FN+'\" font-weight=\"700\" font-size=\"'+fs+'\" fill=\"#FFF3C4\" stroke=\"#1A0205\" stroke-width=\"'+f2(fs*.2)+'\" paint-order=\"stroke\">'+num+'</text>';return o;}return RP.roseSym(x,y,r);}"+src.slice(b);}
const H9=new Function('require','__dirname',src+';return {svg,rose,frame,goldLine,seal,rosette,die,ticket,ludo,draw,biz,FN,DEFS};')(require,__dirname);
const {svg,rose,frame,goldLine,seal,rosette,FN}=H9;
const F='Segoe UI, Arial, sans-serif';
const f=v=>(+v).toFixed(2);
const OUT=path.join(__dirname,'pk09all');fs.mkdirSync(OUT,{recursive:true});
const goldText=(x,y,t,fs,ls=0)=>`<text x="${x+ls/2}" y="${f(y+fs*.34)}" text-anchor="middle" font-family="${FN}" font-weight="700" font-size="${fs}" letter-spacing="${ls}" fill="url(#goldV)" stroke="#1A0205" stroke-width="${f(fs*.12)}" paint-order="stroke">${t}</text>`;
const velvet=(x,y,w,h,r,fill='url(#velvet)')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#damask)" opacity=".7"/>`;
// small gold filigree leaf (no green anywhere)
const gleaf=(x,y,len,rot,w=.34)=>`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})" filter="url(#sh)"><path d="M0 0C${f(len*.3)} ${f(-len*w)} ${f(len*.75)} ${f(-len*w*.9)} ${len} 0C${f(len*.75)} ${f(len*w*.9)} ${f(len*.3)} ${f(len*w)} 0 0Z" fill="url(#gold)" stroke="#6E4A12" stroke-width=".7"/><path d="M2 0H${f(len-3)}" stroke="#6E4A12" stroke-width=".8"/></g>`;
const ruby=(x,y,r)=>{const n=8;let o=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r+1.6)}" fill="url(#gold)"/>`;const sh=['#FCA5A5','#E11D48','#9F1239','#4C0519','#881337','#BE123C','#F43F5E','#FECDD3'];
 for(let k=0;k<n;k++){const a0=k/n*Math.PI*2,a1=(k+1)/n*Math.PI*2;o+=`<path d="M${f(x)} ${f(y)}L${f(x+Math.cos(a0)*r)} ${f(y+Math.sin(a0)*r)}L${f(x+Math.cos(a1)*r)} ${f(y+Math.sin(a1)*r)}Z" fill="${sh[k]}"/>`;}
 return o+`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r*.5)}" fill="#BE123C" stroke="#FECDD3" stroke-width=".4" stroke-opacity=".7"/><circle cx="${f(x-r*.25)}" cy="${f(y-r*.3)}" r="${f(r*.18)}" fill="#fff" opacity=".85"/>`;};
const items={};

// ---------- APP THEME ----------
items.theme=()=>{const W=300,Hh=600;let b=`<rect width="${W}" height="${Hh}" rx="34" fill="#0B0306"/><clipPath id="scr"><rect x="8" y="8" width="${W-16}" height="${Hh-16}" rx="28"/></clipPath><g clip-path="url(#scr)">`;
 b+=velvet(8,8,W-16,Hh-16,0);
 b+=`<rect x="8" y="8" width="${W-16}" height="150" fill="url(#crim)"/><rect x="8" y="8" width="${W-16}" height="150" fill="url(#damask)" opacity=".6"/><rect x="8" y="156" width="${W-16}" height="3" fill="url(#gold)"/>`;
 b+=rose(44,64,20)+goldText(150,56,'HOUSIE',22,2)+goldText(150,84,'TAMBOLA KING',12,1);
 b+=`<circle cx="262" cy="62" r="16" fill="url(#gold)"/><circle cx="262" cy="62" r="13" fill="#7F1D1D"/><text x="262" y="${62+13*.34}" text-anchor="middle" font-family="${FN}" font-weight="700" font-size="13" fill="#FFF3C4">R</text>`;
 b+=`<rect x="214" y="88" width="70" height="20" rx="10" fill="#14050A" stroke="url(#gold)"/>`+rose(228,97,7)+`<text x="254" y="${98+10*.34}" text-anchor="middle" font-family="${F}" font-weight="700" font-size="10" fill="#F6D77B">1.2K</text>`;
 b+=`<g filter="url(#shD)"><rect x="22" y="176" width="124" height="96" rx="16" fill="url(#crim)"/></g><rect x="22" y="176" width="124" height="96" rx="16" fill="url(#damask)" opacity=".6"/><rect x="22" y="176" width="124" height="96" rx="16" fill="none" stroke="url(#gold)" stroke-width="1.8"/>`+rose(50,212,14)+`<text x="36" y="254" font-family="${F}" font-weight="800" font-size="14" fill="#FFF3C4">Create Room</text>`;
 b+=`<g filter="url(#shD)"><rect x="154" y="176" width="124" height="96" rx="16" fill="#0D0306"/></g><rect x="154" y="176" width="124" height="96" rx="16" fill="url(#damask)" opacity=".8"/><rect x="154" y="176" width="124" height="96" rx="16" fill="none" stroke="url(#gold)" stroke-width="1.2"/><circle cx="182" cy="214" r="15" fill="url(#gold)"/><text x="182" y="${214+17*.34}" text-anchor="middle" font-family="${F}" font-weight="700" font-size="17" fill="#2A0306">→</text><text x="168" y="254" font-family="${F}" font-weight="800" font-size="14" fill="#F6D77B">Join Room</text>`;
 b+=`<text x="24" y="300" font-family="${F}" font-weight="700" font-size="14" fill="#F3E7D3">My rooms</text><rect x="24" y="308" width="40" height="2.5" rx="1" fill="url(#gold)"/>`;
 const room=(y,t,s,live)=>`<g filter="url(#sh)"><rect x="22" y="${y}" width="256" height="62" rx="14" fill="#14050A"/></g><rect x="22" y="${y}" width="256" height="62" rx="14" fill="url(#damask)" opacity=".5"/><rect x="22" y="${y}" width="256" height="62" rx="14" fill="none" stroke="#9A6B1F" stroke-width="1.1"/>${rose(54,y+31,17)}<text x="86" y="${y+26}" font-family="${F}" font-weight="700" font-size="13" fill="#FFF3C4">${t}</text><text x="86" y="${y+44}" font-family="${F}" font-size="10.5" fill="#C9A46A">${s}</text>`+(live?`<rect x="222" y="${y+21}" width="44" height="20" rx="10" fill="url(#gold)"/><text x="244" y="${y+31+10*.34}" text-anchor="middle" font-family="${F}" font-weight="800" font-size="10" fill="#2A0306">LIVE</text>`:'');
 b+=room(322,'Rose Night','8 players · Game 3',1)+room(394,'Family Night','5 players · Lobby',0)+room(466,'Kitty Party','12 players · Ended',0);
 b+=`<g filter="url(#sh)"><rect x="22" y="540" width="256" height="40" rx="12" fill="url(#crim)"/></g><rect x="22" y="540" width="256" height="40" rx="12" fill="none" stroke="url(#gold)" stroke-width="1.2"/>${rose(44,560,10)}<text x="64" y="${560+12*.34}" font-family="${F}" font-weight="700" font-size="12" fill="#FFF3C4">Daily bonus · 2 of 5</text><rect x="196" y="553" width="68" height="14" rx="7" fill="#000" opacity=".4"/><rect x="196" y="553" width="27" height="14" rx="7" fill="url(#gold)"/>`;
 return [svg(W,Hh,b+'</g>'),W,Hh];};

// ---------- PROFILE RING: gold rim, black velvet band with a gold rose vine and rubies, rose medal on top between gold leaf wings, ruby sides, rose-bud pendant
items.ring=()=>{const W=300,Hh=340,cx=150,cy=180,R=104;let b=`<defs><radialGradient id="halo9r" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#BE123C" stop-opacity=".22"/><stop offset="1" stop-color="#BE123C" stop-opacity="0"/></radialGradient></defs>`;
 b+=`<circle cx="${cx}" cy="${cy}" r="${R+40}" fill="url(#halo9r)"/>`;
 const ann=(r0,r1,fill)=>`<path d="M${cx-r1} ${cy}a${r1} ${r1} 0 1 0 ${2*r1} 0a${r1} ${r1} 0 1 0 ${-2*r1} 0ZM${cx-r0} ${cy}a${r0} ${r0} 0 1 1 ${2*r0} 0a${r0} ${r0} 0 1 1 ${-2*r0} 0Z" fill="${fill}" fill-rule="evenodd"/>`;
 b+=`<g filter="url(#shD)">${ann(R-14,R+11,'url(#gold)')}</g>`+ann(R-9,R+5,'#0D0306')+ann(R-9,R+5,'url(#damask)');
 b+=`<circle cx="${cx}" cy="${cy}" r="${R+10.4}" fill="none" stroke="#FFF3C4" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="${R-13.5}" fill="none" stroke="#6E4A12" stroke-width="1"/>`;
 // gold vine with tiny leaves winding round the band, rubies every 45°
 {let d='';for(let i=0;i<=360;i++){const an=i/360*Math.PI*2;const rr=R-2+3.2*Math.sin(an*16);d+=(i?'L':'M')+f(cx+Math.cos(an)*rr)+' '+f(cy+Math.sin(an)*rr);}b+=`<path d="${d}" fill="none" stroke="url(#goldV)" stroke-width="1.3"/>`;
  for(let i=0;i<32;i++){const an=(i+.25)/32*Math.PI*2;const rr=R-2+(i%2?-3.6:3.6);const x=cx+Math.cos(an)*rr,y=cy+Math.sin(an)*rr;b+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="3" ry="1.4" transform="rotate(${f(an*180/Math.PI+(i%2?40:-40))} ${f(x)} ${f(y)})" fill="url(#gold)"/>`;}
  for(let k=0;k<8;k++){if(k===6||k===0||k===4||k===2)continue;const an=k/8*Math.PI*2;b+=ruby(cx+Math.cos(an)*(R-2),cy+Math.sin(an)*(R-2),3.6);}}
 b+=`<circle cx="${cx}" cy="${cy}" r="${R-14}" fill="#B8A9A1"/><circle cx="${cx}" cy="${cy-20}" r="27" fill="#7A6A66"/><path d="M${cx-52} ${cy+66} Q${cx} ${cy-4} ${cx+52} ${cy+66}" fill="#7A6A66"/><circle cx="${cx}" cy="${cy}" r="${R-14}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="2"/>`;
 // side rubies in gold claws
 for(const m of [-1,1])b+=ruby(cx+m*(R-2),cy,7);
 // top: gold leaf wings, then the rose medal
 const top=cy-R-10;
 for(const m of [-1,1])for(let k=0;k<5;k++){const th=(-90+m*(20+k*10))*Math.PI/180,rr=R+14;const ox=cx+Math.cos(th)*rr,oy=cy+Math.sin(th)*rr;const dir=th*180/Math.PI+m*90-m*24;b+=gleaf(ox,oy,30-k*2.8,dir);}
 b+=`<g filter="url(#shD)"><circle cx="${cx}" cy="${top+2}" r="31" fill="url(#gold)"/></g><circle cx="${cx}" cy="${top+2}" r="30.4" fill="none" stroke="#FFF3C4" stroke-width="1"/><circle cx="${cx}" cy="${top+2}" r="26" fill="#0D0306"/><circle cx="${cx}" cy="${top+2}" r="26" fill="url(#damask)"/>`;
 for(let i=0;i<24;i++){const an=i/24*Math.PI*2;b+=`<circle cx="${f(cx+Math.cos(an)*28.3)}" cy="${f(top+2+Math.sin(an)*28.3)}" r="1" fill="#FFF3C4" opacity=".9"/>`;}
 b+=rose(cx,top-1,21);
 // bottom: rose-bud pendant
 const by=cy+R+16;b+=`<path d="M${cx-9} ${by-12}L${cx+9} ${by-12}L${cx} ${by-4}Z" fill="url(#gold)"/>`+rose(cx,by+1,11);
 return [svg(W,Hh,b),W,Hh];};

// ---------- NAME BADGE: Black Rose ----------
items.badge=()=>{const W=300,Hh=90;let b=`<g filter="url(#shD)"><rect x="10" y="18" width="280" height="54" rx="27" fill="url(#gold)"/></g><rect x="13" y="21" width="274" height="48" rx="24" fill="#0D0306"/><rect x="13" y="21" width="274" height="48" rx="24" fill="url(#damask)"/><rect x="18" y="26" width="264" height="38" rx="19" fill="none" stroke="#9A6B1F" stroke-width=".8"/>`;
 b+=rose(46,43,19)+goldText(160,45,'Black Rose',24,1)+ruby(266,45,5);
 return [svg(W,Hh,b),W,Hh];};

// ---------- WINNER CARD: no crown — a big rose in a gold medal, and the real Housie ticket ----------
items.win=()=>{const W=420,Hh=640,cx=W/2;let o='<rect width="'+W+'" height="'+Hh+'" fill="#050003"/>'+frame(W,Hh,30,14)+velvet(14,14,W-28,Hh-28,16,'url(#winBg)');
 o+=`<clipPath id="wcl"><rect x="14" y="14" width="${W-28}" height="${Hh-28}" rx="16"/></clipPath><g clip-path="url(#wcl)">`;let rays='';for(let i=0;i<24;i++){const a=i*15*Math.PI/180;rays+='M'+cx+' 200L'+f(cx+420*Math.cos(a-.05))+' '+f(200+420*Math.sin(a-.05))+'L'+f(cx+420*Math.cos(a+.05))+' '+f(200+420*Math.sin(a+.05))+'Z';}o+=`<path d="${rays}" fill="#F6D77B" opacity=".07"/><circle cx="${cx}" cy="200" r="150" fill="url(#crownGlow)"/></g>`;
 const petal=(x,y,s,rot,op)=>'<path transform="translate('+x+' '+y+') rotate('+rot+')" d="M0 '+(-s)+'C'+(s*.8)+' '+(-s*.6)+' '+(s*.7)+' '+(s*.6)+' 0 '+s+'C'+(-s*.5)+' '+(s*.3)+' '+(-s*.7)+' '+(-s*.6)+' 0 '+(-s)+'Z" fill="url(#budL)" opacity="'+op+'"/>';
 [[60,150,9,20,.7],[360,250,8,-40,.6],[54,420,8,60,.5],[370,440,9,-10,.6]].forEach(a=>o+=petal(...a));
 // rose medal with gold leaf wings
 for(const m of [-1,1])for(let k=0;k<5;k++){const ang=m*(26+k*12),rr=70;const th=(-90+ang)*Math.PI/180;o+=gleaf(cx+Math.cos(th)*rr,200+Math.sin(th)*rr,36-k*3,th*180/Math.PI+m*90-m*24);}
 o+=`<g filter="url(#shD)"><circle cx="${cx}" cy="200" r="64" fill="url(#gold)"/></g><circle cx="${cx}" cy="200" r="63" fill="none" stroke="#FFF3C4" stroke-width="1.4"/><circle cx="${cx}" cy="200" r="55" fill="#0D0306"/><circle cx="${cx}" cy="200" r="55" fill="url(#damask)"/>`;
 for(let i=0;i<36;i++){const an=i/36*Math.PI*2;o+=`<circle cx="${f(cx+Math.cos(an)*59.5)}" cy="${f(200+Math.sin(an)*59.5)}" r="1.4" fill="#FFF3C4" opacity=".9"/>`;}
 o+=rose(cx,192,46);
 o+=goldText(cx,310,'CONGRATULATIONS!',28,1);
 o+=`<rect x="56" y="340" width="308" height="74" rx="16" fill="#14050A" stroke="url(#gold)" stroke-width="1.6"/><circle cx="104" cy="377" r="24" fill="url(#gold)"/><circle cx="104" cy="377" r="20.5" fill="#7F1D1D"/><text x="104" y="${377+18*.34}" text-anchor="middle" font-family="${FN}" font-weight="700" font-size="18" fill="#FFF3C4">R</text><text x="140" y="368" font-family="${F}" font-weight="700" font-size="17" fill="#FFF3C4">Ravi</text><text x="140" y="392" font-family="${F}" font-size="12.5" fill="#E9C46A">won ₹250 · on number 64</text>`;
 {globalThis.ALLST9=true;const [s,tw]=H9.ticket();globalThis.ALLST9=false;const body=s.replace(/^<svg[^>]*>(<defs>[\s\S]*?<\/defs>)?/,'').replace(/<\/svg>$/,'');const w=330,sc=w/tw;o+=`<g transform="translate(${(W-w)/2} 432) scale(${sc})">${body}</g>`;}
 o+=`<g filter="url(#sh)"><path d="M${cx-110} 34H${cx+110}L${cx+98} 54L${cx+110} 74H${cx-110}L${cx-98} 54Z" fill="url(#goldV)"/></g><text x="${cx+1.5}" y="${54+15*.34}" text-anchor="middle" font-family="${FN}" font-weight="700" font-size="15" letter-spacing="3" fill="#2A0306">FULL HOUSIE</text>`;
 o+=`<circle cx="372" cy="110" r="16" fill="#14050A" stroke="url(#gold)" stroke-width="1.4"/><path d="M366 104L378 116M378 104L366 116" stroke="#FFF3C4" stroke-width="2.2" stroke-linecap="round"/>`;
 return [svg(W,Hh,o),W,Hh];};

// ---------- COLOUR RUSH: crimson velvet table in a gold rim; cards = jewel lacquer with a gold frame and an ivory oval ----------
const RC={red:['#FB7185','#BE123C','#4C0519'],green:['#6EE7B7','#047857','#022C22'],blue:['#93C5FD','#1D4ED8','#172554'],gold:['#FDE68A','#D4A23A','#6E4A12']};
let cn=0;
const cback=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><rect x="-38" y="-56" width="76" height="112" rx="9" fill="#0D0306"/><rect x="-38" y="-56" width="76" height="112" rx="9" fill="url(#damask)"/><rect x="-38" y="-56" width="76" height="112" rx="9" fill="none" stroke="url(#gold)" stroke-width="2.6"/><rect x="-32" y="-50" width="64" height="100" rx="6" fill="none" stroke="#9A6B1F" stroke-width=".8"/>${rose(0,-2,18)}</g>`;
const cface=(x,y,r,k,v)=>{const id='cf9'+(cn++);const wild=k==='w';let o=`<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><clipPath id="${id}"><rect x="-38" y="-56" width="76" height="112" rx="9"/></clipPath><g clip-path="url(#${id})">`;
 const fill=(cols,x0,y0,w,h)=>{const g='cg9'+(cn++);return `<radialGradient id="${g}" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="${cols[0]}"/><stop offset=".5" stop-color="${cols[1]}"/><stop offset="1" stop-color="${cols[2]}"/></radialGradient><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="url(#${g})"/>`;};
 if(wild)o+=fill(RC.red,-38,-56,38,56)+fill(RC.green,0,-56,38,56)+fill(RC.gold,-38,0,38,56)+fill(RC.blue,0,0,38,56);else o+=fill(RC[k],-38,-56,76,112);
 o+=`<rect x="-38" y="-56" width="76" height="112" fill="url(#damask)" opacity=".35"/></g><rect x="-38" y="-56" width="76" height="112" rx="9" fill="none" stroke="url(#gold)" stroke-width="2.6"/>`;
 o+=`<ellipse cx="0" cy="0" rx="24" ry="34" fill="url(#ivory)" stroke="url(#gold)" stroke-width="1.6"/>`;
 const ink=wild?'#2A0306':RC[k][2];const fs=v.length>1?22:30;
 o+=wild?rose(0,-2,15):`<text y="${f(fs*.34)}" text-anchor="middle" font-family="${FN}" font-weight="700" font-size="${fs}" fill="${ink}">${v}</text>`;
 o+=`<text x="-27" y="${f(-42+12*.34)}" text-anchor="middle" font-family="${FN}" font-weight="700" font-size="12" fill="#FFF3C4" stroke="#000" stroke-opacity=".4" stroke-width="1.4" paint-order="stroke">${v}</text>`;
 return o+'</g>';};
items.rush=()=>{const W=620,Hh=420;let b=frame(W,Hh,24,14)+velvet(14,14,W-28,Hh-28,12);
 b+=`<ellipse cx="300" cy="202" rx="262" ry="160" fill="#000" opacity=".45"/><g filter="url(#shD)"><ellipse cx="300" cy="196" rx="262" ry="160" fill="url(#gold)"/></g><ellipse cx="300" cy="196" rx="262" ry="160" fill="none" stroke="#FFF3C4" stroke-width="1.4"/>`;
 b+=`<ellipse cx="300" cy="196" rx="246" ry="144" fill="url(#crim)"/><ellipse cx="300" cy="196" rx="246" ry="144" fill="url(#damask)" opacity=".7"/><ellipse cx="300" cy="196" rx="238" ry="136" fill="none" stroke="#9A6B1F" stroke-width="1"/>`;
 for(let i=0;i<20;i++){const a=i/20*Math.PI*2;b+=`<circle cx="${f(300+Math.cos(a)*254)}" cy="${f(196+Math.sin(a)*152)}" r="2.6" fill="#7F1D1D" stroke="#FFF3C4" stroke-width=".6"/>`;}
 b+=goldText(300,286,'COLOUR RUSH',15,5);
 b+=`<path d="M232 160 A78 60 0 0 1 368 160" stroke="url(#gold)" stroke-width="2.4" fill="none"/><path d="M362 150 l10 12 l-14 2z" fill="#E9C46A"/><path d="M368 232 A78 60 0 0 1 232 232" stroke="url(#gold)" stroke-width="2.4" fill="none"/><path d="M238 242 l-10 -12 l14 -2z" fill="#E9C46A"/>`;
 b+=cback(140,190,-8)+cback(146,186,-2)+cback(152,182,4)+`<text x="148" y="262" text-anchor="middle" font-family="${F}" font-weight="700" font-size="12" fill="#F3E7D3">DRAW PILE</text>`;
 b+=cface(290,196,-10,'green','4')+cface(306,192,6,'red','7');
 [['blue','2',-24],['gold','5',-14],['green','9',-4],['red','+2',6],['w','W',16],['red','⇄',26]].forEach(([c,v,r],i)=>b+=cface(446+i*21,330+Math.abs(i-2.5)*4,r,c,v));
 return [svg(W,Hh,b),W,Hh];};

// ---------- SHOW CARD BACK: black velvet damask in a gold filigree frame, a rose medal, a gold-edged ROSE plate (border only)
items.show=()=>{const W=200,Hh=290;let b=frame(W,Hh,18,11)+velvet(11,11,W-22,Hh-22,8,'#0D0306');
 b+=`<rect x="20" y="20" width="${W-40}" height="${Hh-40}" rx="6" fill="none" stroke="#9A6B1F" stroke-width=".8"/>`;
 for(const m of [-1,1])for(let k=0;k<4;k++){const th=(-90+m*(30+k*13))*Math.PI/180;b+=gleaf(100+Math.cos(th)*48,128+Math.sin(th)*48,26-k*3,th*180/Math.PI+m*90-m*24);}
 b+=`<g filter="url(#shD)"><circle cx="100" cy="128" r="44" fill="url(#gold)"/></g><circle cx="100" cy="128" r="38" fill="#0D0306"/><circle cx="100" cy="128" r="38" fill="url(#damask)"/>`+rose(100,122,32);
 b+=`<rect x="44" y="224" width="112" height="30" rx="8" fill="none" stroke="url(#gold)" stroke-width="1.8"/><rect x="48" y="228" width="104" height="22" rx="5" fill="none" stroke="#9A6B1F" stroke-width=".7"/>`+goldText(100,239,'ROSE',15,5);
 return [svg(W,Hh,b),W,Hh];};

// ---------- FIND THE SPY: a letter sealed with crimson wax and a rose, TOP SECRET on a gold-edged plate with gold ribbon flags
items.spy=()=>{const W=320,Hh=220;let b=frame(W,Hh,18,10)+velvet(10,10,W-20,Hh-20,10,'#0D0306');
 b+=`<text x="160" y="${f(32+13*.34)}" text-anchor="middle" font-family="${FN}" font-style="italic" font-size="13" fill="#E9C46A">for your eyes only</text>`;
 b+=`<g transform="rotate(-4 160 104)" filter="url(#shD)"><rect x="92" y="58" width="136" height="88" rx="4" fill="url(#ivory)"/><path d="M92 58L160 106L228 58" fill="none" stroke="#B89A6A" stroke-width="1.4"/><rect x="96" y="62" width="128" height="80" rx="2" fill="none" stroke="#D4B98A" stroke-width=".6"/></g>`;
 b+=seal(160,108,17,0)+rose(160,106,11);
 const cx=160,cy=181,w=150,h=26,x0=cx-w/2,x1=cx+w/2,t=cy-h/2+4,bt=cy+h/2+2;
 b+=`<path d="M${x0+10} ${t}H${x0-18}L${x0-10} ${(t+bt)/2}L${x0-18} ${bt}H${x0+10}Z" fill="url(#goldV)" stroke="#6E4A12" stroke-width=".8"/><path d="M${x0+10} ${bt}L${x0} ${bt+4}V${bt}Z" fill="#6E4A12"/>`;
 b+=`<path d="M${x1-10} ${t}H${x1+18}L${x1+10} ${(t+bt)/2}L${x1+18} ${bt}H${x1-10}Z" fill="url(#goldV)" stroke="#6E4A12" stroke-width=".8"/><path d="M${x1-10} ${bt}L${x1} ${bt+4}V${bt}Z" fill="#6E4A12"/>`;
 b+=`<rect x="${x0}" y="${cy-h/2}" width="${w}" height="${h}" rx="6" fill="#14050A" stroke="url(#gold)" stroke-width="1.6"/><rect x="${x0+3}" y="${cy-h/2+3}" width="${w-6}" height="${h-6}" rx="4" fill="none" stroke="#9A6B1F" stroke-width=".6"/>`+goldText(cx,cy,'TOP SECRET',13,4);
 return [svg(W,Hh,b),W,Hh];};
items.ticket=()=>H9.ticket();items.ludo=()=>H9.ludo();items.draw=()=>H9.draw();items.biz=()=>H9.biz();
module.exports={items,H9};
if(require.main===module){const only=process.argv.slice(2);
for(const [name,fn] of Object.entries(items)){if(only.length&&!only.includes(name))continue;const [s,w,h]=fn();const k=2;const W=w*k,Hh=h*k;const html=path.join(OUT,name+'.html');
 fs.writeFileSync(html,`<html><head><meta charset="utf-8"></head><body style="margin:0;background:transparent">${s.replace('<svg ','<svg style="width:'+W+'px;height:'+Hh+'px;display:block" ')}</body></html>`);
 execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--virtual-time-budget=5000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+W+','+Hh,'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');}
