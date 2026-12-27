// The approved new Hearts ring design (heart2.cjs) applied to all 15 ultra packs.
// Hearts keeps its drawn hearts; the others use the pack symbol (u{n}_strike.png) in round gold / metal settings.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const A='d:/Bablu/Free Lancing Projects/Housie Tambola King/app/assets/ultra';
const src=fs.readFileSync(path.join(__dirname,'../rings/rings.cjs'),'utf8');
eval(src.slice(src.indexOf('const H='),src.indexOf('function ring(')).replace(/^const /gm,'var '));
const uri=i=>i===2?'data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,'../q03/Q03.webp')).toString('base64'):'data:image/png;base64,'+fs.readFileSync(`${A}/u${i}_strike.png`).toString('base64');
const imgRaw=(u,x,y,s)=>`<image href="${u}" x="${x-s/2}" y="${y-s/2}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid meet"/>`;
let CUR=null;const img=(u,x,y,s)=>CUR&&CUR.svg?CUR.svg(x,y,s):imgRaw(u,x,y,s);
const heartPt=(t,k,cx,cy)=>[cx+16*Math.pow(Math.sin(t),3)*k,cy-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*k];
function build(M){CUR=M;
 const W=300,Hh=340,c=[150,170],R=100;
 const isH=M.hearts;
 let b=defs(M).replace('</defs>',`<radialGradient id="dia" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#EAF4FF"/><stop offset=".8" stop-color="#9FB6CF"/><stop offset="1" stop-color="#5E7186"/></radialGradient><radialGradient id="cit" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#FFF7D6"/><stop offset=".35" stop-color="#FCD34D"/><stop offset=".7" stop-color="#F59E0B"/><stop offset="1" stop-color="#92400E"/></radialGradient><radialGradient id="glow2" cx=".5" cy=".5" r=".5"><stop offset=".6" stop-color="${M.glow}" stop-opacity=".7"/><stop offset=".8" stop-color="${M.glow2||M.glow}" stop-opacity=".18"/><stop offset="1" stop-color="${M.glow}" stop-opacity="0"/></radialGradient></defs>`);
 const dia=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#dia)" stroke="${M.edge}" stroke-width=".35"/><path d="M${x-r*.5} ${y-r*.15}L${x} ${y-r*.6}L${x+r*.5} ${y-r*.15}" stroke="#fff" stroke-width=".35" fill="none" opacity=".8"/>`;
 // a set gem: ruby heart in gold for Hearts, the pack symbol in a round metal bezel for the rest
 const setGem=(x,y,s)=>isH
  ?`<g filter="url(#sh)">${heart(x,y,s+5,'url(#m)',`stroke="${M.edge}" stroke-width=".5"`)}</g>`+heart(x,y,s,'url(#gem)','stroke="#FFE7A8" stroke-width=".4"')+`<path d="M${x-s*.26} ${y-s*.18} Q${x-s*.22} ${y-s*.36} ${x-s*.04} ${y-s*.33}" stroke="#fff" stroke-width="${s*.07}" stroke-linecap="round" fill="none" opacity=".85"/>`
  :`<g filter="url(#sh)"><circle cx="${x}" cy="${y}" r="${s*.62}" fill="url(#m)"/></g><circle cx="${x}" cy="${y}" r="${s*.62}" fill="none" stroke="${M.edge}" stroke-width=".5"/><circle cx="${x}" cy="${y}" r="${s*.5}" fill="${M.seat}"/>`+img(M.u,x,y,s*.92);
 const bandMark=(x,y)=>isH?heart(x,y,7.5,'url(#m)','stroke="#FFF4D0" stroke-width=".35"'):img(M.u,x,y,8.5);
 const wingSym=(x,y,z)=>setGem(x,y,z+1);
 function bigWing(cx,cy,m){const X=x=>cx+m*x;let s='';
  s+=`<path d="M${X(18)} ${cy+6} C${X(44)} ${cy-24} ${X(80)} ${cy-18} ${X(92)} ${cy+6} C${X(80)} ${cy-2} ${X(66)} ${cy+2} ${X(58)} ${cy+12} C${X(50)} ${cy+2} ${X(34)} ${cy+6} ${X(18)} ${cy+16}Z" fill="url(#mr)" stroke="${M.edge}" stroke-width=".8" opacity=".95" filter="url(#sh)"/>`;
  for(let i=0;i<4;i++)s+=`<path d="M${X(26+i*16)} ${cy+8-i*2} q${m*6} ${-8} ${m*12} ${-10}" stroke="${M.hi}" stroke-width="1" fill="none" opacity=".7"/>`;
  s+=wing(cx,cy,m,M,wingSym)+dia(X(92),cy+6,2.6)+dia(X(58),cy+14,2);return s;}
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+34}" fill="url(#glow2)"/>`;
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+15}" fill="url(#m)" filter="url(#sh)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R+15}" fill="none" stroke="${M.edge}" stroke-width="1.2"/>`;
 for(let i=0;i<64;i++){const a=i/64*Math.PI*2-Math.PI/2;if(Math.abs(a+Math.PI/2)<0.42||Math.abs(a-Math.PI/2)<0.32)continue;const [x,y]=P(a,R+11.5,c);b+=dia(x,y,1.55);}
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+8}" fill="none" stroke="${M.edge}" stroke-width=".8"/><circle cx="${c[0]}" cy="${c[1]}" r="${R+7.5}" fill="url(#en)"/>`;
 for(let i=0;i<24;i++){if(i%3===0)continue;const a=i/24*Math.PI*2-Math.PI/2;const [x,y]=P(a,R+1,c);b+=`<g transform="rotate(${a*180/Math.PI+90} ${x} ${y})">${bandMark(x,y)}</g>`;}
 for(let i=3;i<24;i+=3){const a=i/24*Math.PI*2-Math.PI/2;const [x,y]=P(a,R+1,c);b+=`<g transform="rotate(${a*180/Math.PI+90} ${x} ${y})">${setGem(x,y,11)}</g>`;}
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R-7}" fill="url(#mr)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R-7}" fill="none" stroke="${M.hi}" stroke-width="1.3" stroke-dasharray="3 2.2" opacity=".8"/><circle cx="${c[0]}" cy="${c[1]}" r="${R-12}" fill="${M.edge}"/>`;
 if(M.photo)b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R-13}" fill="url(#ph)"/><circle cx="${c[0]}" cy="${c[1]-20}" r="26" fill="#8A7280"/><path d="M${c[0]-50} ${c[1]+64} Q${c[0]} ${c[1]-4} ${c[0]+50} ${c[1]+64}" fill="#8A7280"/>`;
 [0.25,0.75].forEach(q=>{const [x,y]=P(q*Math.PI*2-Math.PI/2,R+15,c);b+=`<circle cx="${x}" cy="${y}" r="7.5" fill="url(#pearl)" stroke="${M.edge}" stroke-width=".6" filter="url(#sh)"/>`+dia(x,y-10,2.4)+dia(x,y+10,2.4);});
 const top=c[1]-R-20;
 b+=bigWing(c[0],top+6,1)+bigWing(c[0],top+6,-1);
 if(isH){b+=`<g filter="url(#sh)">${heart(c[0],top,64,'url(#m)',`stroke="${M.edge}" stroke-width=".8"`)}</g>`;
  for(let i=0;i<16;i++){const [x,y]=heartPt(i/16*Math.PI*2,1.55,c[0],top+1.4);b+=dia(x,y+1.5,2);}
  b+=heart(c[0],top,40,'url(#gem)','stroke="#FFE7A8" stroke-width=".7"')+`<path d="M${c[0]-11} ${top-8} Q${c[0]-10} ${top-16} ${c[0]-2} ${top-15}" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".85"/>`;}
 else{b+=`<g filter="url(#sh)"><circle cx="${c[0]}" cy="${top}" r="31" fill="url(#m)"/></g><circle cx="${c[0]}" cy="${top}" r="31" fill="none" stroke="${M.edge}" stroke-width="1"/>`;
  for(let i=0;i<18;i++){const a=i/18*Math.PI*2;b+=dia(c[0]+Math.cos(a)*27,top+Math.sin(a)*27,2);}
  b+=`<circle cx="${c[0]}" cy="${top}" r="23.5" fill="${M.seat}" stroke="${M.edge}" stroke-width=".6"/>`+img(M.u,c[0],top,40);}
 const x=c[0],y=c[1]+R+15,k=.78;
 b+=`<g transform="translate(${x} ${y}) scale(${k} ${-k}) translate(${-x} ${-y})">`+wing(x,y,1,M,()=>'')+wing(x,y,-1,M,()=>'')+'</g>';
 for(const m of [1,-1])b+=setGem(x+m*36,y+1,9);
 b+=`<path d="M${x} ${y-2} V${y+8}" stroke="url(#m)" stroke-width="2.4"/>`;
 if(isH){b+=`<g filter="url(#sh)">${heart(x,y+20,36,'url(#m)',`stroke="${M.edge}" stroke-width=".7"`)}</g>`;
  for(let i=0;i<12;i++){const [xx,yy]=heartPt(i/12*Math.PI*2,.86,x,y+21);b+=dia(xx,yy+1,1.5);}
  b+=heart(x,y+20,22,'url(#gem)','stroke="#FFE7A8" stroke-width=".5"')+`<path d="M${x-6} ${y+15} Q${x-5.5} ${y+10.5} ${x-1} ${y+11}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".85"/>`;}
 else{b+=`<g filter="url(#sh)"><circle cx="${x}" cy="${y+20}" r="16" fill="url(#m)"/></g><circle cx="${x}" cy="${y+20}" r="16" fill="none" stroke="${M.edge}" stroke-width=".7"/>`;
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;b+=dia(x+Math.cos(a)*13.2,y+20+Math.sin(a)*13.2,1.5);}
  b+=`<circle cx="${x}" cy="${y+20}" r="10.8" fill="${M.seat}" stroke="${M.edge}" stroke-width=".5"/>`+img(M.u,x,y+20,19);}
 b+=`<ellipse cx="${x}" cy="${y+42}" rx="4" ry="5" fill="url(#pearl)" stroke="${M.edge}" stroke-width=".5" filter="url(#sh)"/><path d="M${x} ${y+32} V${y+37}" stroke="url(#m)" stroke-width="1.6"/>`;
 b+=glint(c[0]+18,top-24,8)+glint(c[0]+84,c[1]-66,6)+glint(c[0]-90,c[1]+44,5.5)+glint(c[0]+76,c[1]+80,4.5)+glint(c[0]-70,c[1]-84,4)+glint(c[0]+102,c[1]+8,3.5);
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}" width="${W*3}" height="${Hh*3}">${b}</svg>`;}
const citrine=(x,y,s)=>{const r=s*.4,n=8,f=v=>(+v).toFixed(2);const pt=(a,rr)=>[x+Math.cos(a)*rr,y+Math.sin(a)*rr];
 const P=k=>pt(k/n*Math.PI*2-Math.PI/2+Math.PI/8,r),T=k=>pt(k/n*Math.PI*2-Math.PI/2+Math.PI/8,r*.52),Mi=k=>pt((k+.5)/n*Math.PI*2-Math.PI/2+Math.PI/8,r*.8);
 const sh=['#FFF3C4','#FCD34D','#F59E0B','#B45309','#92400E','#D97706','#FBBF24','#FDE68A'];
 let o='<circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+f(r+s*.06)+'" fill="url(#m)" stroke="#2B2F36" stroke-width=".4"/>';
 for(let k=0;k<n;k++){const a=P(k),b=P(k+1),m=Mi(k),t0=T(k),t1=T(k+1);o+='<path d="M'+f(a[0])+' '+f(a[1])+'L'+f(m[0])+' '+f(m[1])+'L'+f(t0[0])+' '+f(t0[1])+'Z" fill="'+sh[k]+'"/><path d="M'+f(b[0])+' '+f(b[1])+'L'+f(m[0])+' '+f(m[1])+'L'+f(t1[0])+' '+f(t1[1])+'Z" fill="'+sh[(k+3)%8]+'"/><path d="M'+f(m[0])+' '+f(m[1])+'L'+f(t0[0])+' '+f(t0[1])+'L'+f(t1[0])+' '+f(t1[1])+'Z" fill="'+sh[(k+5)%8]+'"/>';}
 o+='<polygon points="'+[...Array(n)].map((_,k)=>T(k).map(f).join(' ')).join(' ')+'" fill="url(#cit)" stroke="#FFF7D6" stroke-width=".4" stroke-opacity=".8"/>';
 o+='<path d="M'+f(x-r*.3)+' '+f(y-r*.32)+'L'+f(x-r*.05)+' '+f(y-r*.42)+'L'+f(x-r*.12)+' '+f(y-r*.18)+'Z" fill="#fff" opacity=".85"/>';
 [0,1,2,3].forEach(k=>{const [px,py]=pt(Math.PI/4+k*Math.PI/2,r+s*.03);o+='<circle cx="'+f(px)+'" cy="'+f(py)+'" r="'+f(r*.2)+'" fill="url(#m)" stroke="#3B4048" stroke-width=".35"/>';});return o;};
let CLIP=0;const lionFace=(x,y,s)=>{const id='lc'+(CLIP++);return '<clipPath id="'+id+'"><circle cx="'+x+'" cy="'+y+'" r="'+(s*.5)+'"/></clipPath><g clip-path="url(#'+id+')">'+imgRaw(CUR.u,x,y-s*.04,s*1.7)+'</g><circle cx="'+x+'" cy="'+y+'" r="'+(s*.5)+'" fill="none" stroke="#5A3A0C" stroke-width=".5"/>';};
const gold=['#FFF8D8','#F2C866','#A9741F','#FCE39A','#B9862C'],silver=['#FFFFFF','#D7DDE6','#7C8794','#EEF2F6','#9AA4B0'],rose=['#FFF1EC','#F2B9A8','#B06E62','#FBD3C6','#C27E71'],steel=['#F4F6F8','#AEB6C0','#59626E','#D9DEE4','#7D8692'];
const Q=(u,name,metal,edge,hi,en,glow,seat,pearl='#FBEFF2',pearlD='#C9AAB2',x={})=>({u,name,metal,edge,hi,en,gem:['#FFC4D0','#FF3D64','#C40C34','#5E0314'],pearl,pearlD,glow,seat,rib:['#fff','#ccc'],...x});
const L=[
 Q(0,'Ultra Hearts',gold,'#5A3A0C','#FFF6D6',['#4A0210','#B80F33','#6E041C'],'#FF4D6D','#2E030C','#FBEFF2','#C9AAB2',{hearts:true,glow2:'#FFB347'}),
 Q(1,'Ultra Kisses',rose,'#5C2630','#FFF6F2',['#6A0A3A','#E3367A','#A3145A'],'#FF5C9A','#FFD9E6','#FFF2F6','#D9AEBE'),
 Q(2,'Ultra Royal Gold',gold,'#5A3A0C','#FFF4D0',['#2A1704','#7A4E10','#4A2C06'],'#F5C542','#2A1704','#FBEFF2','#C9AAB2',{svg:(x,y,s)=>lionFace(x,y,s)}),
 Q(3,'Ultra Frozen Ice',silver,'#2B4A6E','#FFFFFF',['#0E2A52','#5FA8E8','#1E4F8A'],'#7CC4FF','#0E2A52','#F4FBFF','#A9C7E2'),
 Q(4,'Ultra Galaxy',silver,'#2A1458','#F5E9FF',['#12062E','#7C3AED','#2E1065'],'#C026D3','#12062E','#F5ECFF','#B9A3D9'),
 Q(5,'Ultra Black Diamond',silver,'#1A1C22','#FFFFFF',['#050608','#3A3F4A','#14161B'],'#CBD5E1','#050608','#F7F8FA','#9CA3AF'),
 Q(6,'Ultra Brushed Steel',steel,'#20252C','#FFFFFF',['#141820','#4A5260','#232933'],'#F59E0B','#141820','#F4F4F4','#A8A8A8',{svg:(x,y,s)=>citrine(x,y,s)}),
 Q(7,'Masquerade',gold,'#4A1F0A','#FFF4D0',['#2A0640','#8B2BC9','#4C0E6E'],'#A855F7','#2A0640'),
 Q(8,'Sakura Night',rose,'#5C2630','#FFF6F2',['#2A0A28','#F472B6','#7A1450'],'#F9A8D4','#2A0A28','#FFF2F6','#D9AEBE'),
 Q(9,'Rose Gold Luxe',rose,'#5C2630','#FFF6F2',['#4A1A22','#E8A598','#8E3E4A'],'#F3C29E','#4A1A22','#FFF4EF','#D8B3A8'),
 Q(10,'Pure Black',silver,'#0A0A0A','#FFFFFF',['#000000','#26282C','#0B0B0C'],'#9CA3AF','#000000','#F4F4F5','#8F8F95'),
 Q(11,'Molten Lava',gold,'#4A1404','#FFE2B0',['#2A0603','#E0502A','#7A1406'],'#F97316','#2A0603','#FFF1E6','#D9A98E'),
 Q(12,'Deep Glow',silver,'#0B2A4A','#E0F7FF',['#03142E','#0EA5E9','#0B3A6E'],'#22D3EE','#03142E','#EFFCFF','#9DC7D9'),
 Q(13,'Neon Cyber',silver,'#0A1A2E','#E0FFFF',['#060B18','#22D3EE','#3B0764'],'#E879F9','#060B18','#F0FBFF','#9FC3D6'),
 Q(14,'Thunder Storm',silver,'#13203A','#FFFFFF',['#0A1224','#3B82F6','#1E3A6E'],'#60A5FA','#0A1224','#F3F7FF','#A3B4D1'),
];
const CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
fs.mkdirSync('all',{recursive:true});
for(const M of L){const i=M.u;M.u=uri(i);for(const ph of [1,0]){M.photo=ph;const f=`all/u${i}${ph?'_demo':''}`;fs.writeFileSync(f+'.html',`<html><body style="margin:0;background:transparent">${build(M)}</body></html>`);
 execFileSync(CH,['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(__dirname,f+'.png'),'--window-size=900,1020','file:///'+path.join(__dirname,f+'.html').split(path.sep).join('/')],{stdio:'ignore'});}}
fs.writeFileSync('all/names.json',JSON.stringify(L.map(m=>m.name)));
let h='<html><body style="margin:0;background:#140B1E;display:flex;flex-wrap:wrap;gap:8px;padding:8px;font:12px sans-serif;color:#fff">';L.forEach((m,i)=>h+=`<div style="text-align:center;width:205px"><img src="u${i}_demo.png" width="205"><br>${m.name}</div>`);fs.writeFileSync('all/sheet.html',h);
execFileSync(CH,['--headless=new','--disable-gpu','--hide-scrollbars','--screenshot='+path.join(__dirname,'all/sheet.png'),'--window-size=1090,780','file:///'+path.join(__dirname,'all/sheet.html').split(path.sep).join('/')],{stdio:'ignore'});
console.log('ok');
