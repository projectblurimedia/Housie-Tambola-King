// PK08 profile ring: 20 premium designs — luxury watchmaking materials: mirror-polished steel with bevels,
// guilloché, black ceramic diver bezels, Clous de Paris, skeleton gears, tourbillon, cut citrine gems, steel feathers.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const {H8}=require('../pk08all.cjs');const {SYM,EX}=require('./gal.cjs');
const {DEFS}=H8;
const f=v=>(+v).toFixed(2);
const cx=150,cy=180,R=104;
const G=`
<linearGradient id="chr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".22" stop-color="#E4E8EE"/><stop offset=".45" stop-color="#7D8590"/><stop offset=".52" stop-color="#3F454E"/><stop offset=".62" stop-color="#B9C0C9"/><stop offset=".82" stop-color="#F7F9FB"/><stop offset="1" stop-color="#8C939D"/></linearGradient>
<linearGradient id="chrR" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".3" stop-color="#C5CBD3"/><stop offset=".5" stop-color="#50565F"/><stop offset=".7" stop-color="#D9DEE4"/><stop offset="1" stop-color="#8C939D"/></linearGradient>
<linearGradient id="bevL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#9AA1AB"/><stop offset="1" stop-color="#2B2F36"/></linearGradient>
<linearGradient id="bevD" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2B2F36"/><stop offset=".5" stop-color="#9AA1AB"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient>
<linearGradient id="gunm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8A929C"/><stop offset=".35" stop-color="#3A3F47"/><stop offset=".6" stop-color="#1B1E23"/><stop offset=".85" stop-color="#5A616B"/><stop offset="1" stop-color="#2A2E34"/></linearGradient>
<radialGradient id="cer" cx=".35" cy=".25" r="1"><stop offset="0" stop-color="#3A3E46"/><stop offset=".45" stop-color="#121418"/><stop offset="1" stop-color="#050608"/></radialGradient>
<radialGradient id="cit" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#FFF7D6"/><stop offset=".35" stop-color="#FCD34D"/><stop offset=".7" stop-color="#F59E0B"/><stop offset="1" stop-color="#92400E"/></radialGradient>
<radialGradient id="halo9" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#F59E0B" stop-opacity=".22"/><stop offset="1" stop-color="#F59E0B" stop-opacity="0"/></radialGradient>
<pattern id="clous" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#9AA1AB"/><path d="M0 0L3.5 3.5L7 0Z" fill="#F4F6F8"/><path d="M0 0L3.5 3.5L0 7Z" fill="#D5DAE0"/><path d="M7 0L3.5 3.5L7 7Z" fill="#6B727C"/><path d="M0 7L3.5 3.5L7 7Z" fill="#4B515A"/></pattern>
<filter id="spec" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2"/></filter>`;
const pt=(an,r,x0=cx,y0=cy)=>[x0+Math.cos(an)*r,y0+Math.sin(an)*r];
const C=(r,fill,ex='',x=cx,y=cy)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${ex}/>`;
const annulus=(r0,r1,fill,ex='')=>`<path d="M${cx-r1} ${cy}a${r1} ${r1} 0 1 0 ${2*r1} 0a${r1} ${r1} 0 1 0 ${-2*r1} 0ZM${cx-r0} ${cy}a${r0} ${r0} 0 1 1 ${2*r0} 0a${r0} ${r0} 0 1 1 ${-2*r0} 0Z" fill="${fill}" fill-rule="evenodd" ${ex}/>`;
// polished bevelled rim: light edge top-left, dark bottom-right, a sharp specular line
const rim=(r0,r1,fill='url(#chr)')=>annulus(r0,r1,fill)+C(r1-.6,'none','stroke="url(#bevL)" stroke-width="1.2"')+C(r0+.6,'none','stroke="url(#bevD)" stroke-width="1.2"')+`<path d="M${f(pt(-2.5,(r0+r1)/2)[0])} ${f(pt(-2.5,(r0+r1)/2)[1])}A${(r0+r1)/2} ${(r0+r1)/2} 0 0 1 ${f(pt(-1.6,(r0+r1)/2)[0])} ${f(pt(-1.6,(r0+r1)/2)[1])}" stroke="#fff" stroke-width="${f((r1-r0)*.28)}" stroke-linecap="round" opacity=".85" filter="url(#spec)"/>`;
// faceted citrine (brilliant cut, top view) in a polished claw setting
const gem=(x,y,r,claws=true)=>{let o='';const n=8;const P=k=>pt(k/n*Math.PI*2-Math.PI/2+Math.PI/8,r,x,y),T=k=>pt(k/n*Math.PI*2-Math.PI/2+Math.PI/8,r*.52,x,y),M=k=>pt((k+.5)/n*Math.PI*2-Math.PI/2+Math.PI/8,r*.8,x,y);
 o+=C(r+2.2,'url(#chr)','',x,y);
 const sh=['#FFF3C4','#FCD34D','#F59E0B','#B45309','#92400E','#D97706','#FBBF24','#FDE68A'];
 for(let k=0;k<n;k++){const a=P(k),b=P(k+1),m=M(k),t0=T(k),t1=T(k+1);o+=`<path d="M${f(a[0])} ${f(a[1])}L${f(m[0])} ${f(m[1])}L${f(t0[0])} ${f(t0[1])}Z" fill="${sh[k]}"/><path d="M${f(b[0])} ${f(b[1])}L${f(m[0])} ${f(m[1])}L${f(t1[0])} ${f(t1[1])}Z" fill="${sh[(k+3)%8]}"/><path d="M${f(m[0])} ${f(m[1])}L${f(t0[0])} ${f(t0[1])}L${f(t1[0])} ${f(t1[1])}Z" fill="${sh[(k+5)%8]}"/>`;}
 o+=`<polygon points="${[...Array(n)].map((_,k)=>T(k).map(f).join(' ')).join(' ')}" fill="url(#cit)" stroke="#FFF7D6" stroke-width=".5" stroke-opacity=".8"/>`;
 o+=`<path d="M${f(x-r*.3)} ${f(y-r*.32)}L${f(x-r*.05)} ${f(y-r*.42)}L${f(x-r*.12)} ${f(y-r*.18)}Z" fill="#fff" opacity=".85"/>`+C(r*1.8,'url(#amberGlow)','opacity=".35"',x,y);
 if(claws)[0,1,2,3].forEach(k=>{const [px,py]=pt(Math.PI/4+k*Math.PI/2,r+1.2,x,y);o+=C(r*.2,'url(#chr)','stroke="#3B4048" stroke-width=".4"',px,py);});return o;};
// ---------- BANDS (between r = R-12 and R+10)
const ins=(r)=>C(r,'none','stroke="#000" stroke-opacity=".5" stroke-width="1"');
const BAND={
 guilloche:()=>{let o=rim(R+3,R+11)+annulus(R-9,R+3,'url(#chr)');for(let i=0;i<180;i++){const an=i/180*Math.PI*2;const [a,b]=pt(an,R+3),[c,d]=pt(an,R-9);o+=`<path d="M${f(a)} ${f(b)}L${f(c)} ${f(d)}" stroke="#5B616B" stroke-width=".45" opacity=".55"/>`;}
  for(const rm of [R-6,R-3,R]){let d='';for(let i=0;i<=360;i++){const an=i/360*Math.PI*2;const rr=rm+1.1*Math.sin(an*30);const [x,y]=pt(an,rr);d+=(i?'L':'M')+f(x)+' '+f(y);}o+=`<path d="${d}" stroke="#fff" stroke-width=".7" fill="none" opacity=".75"/>`;}return o+rim(R-13,R-9);},
 diver:()=>{let o=rim(R+4,R+11)+annulus(R-10,R+4,'url(#cer)');for(let i=0;i<60;i++){const an=i/60*Math.PI*2-Math.PI/2;if(i%10===0&&i)continue;const L=i%5?3:6;const [a,b]=pt(an,R+2),[c,d]=pt(an,R+2-L);o+=`<path d="M${f(a)} ${f(b)}L${f(c)} ${f(d)}" stroke="#E5E7EB" stroke-width="${i%5?.7:1.4}"/>`;}
  for(let k=1;k<6;k++){const an=k/6*Math.PI*2-Math.PI/2;const [x,y]=pt(an,R-3.5);o+=`<text x="${f(x)}" y="${f(y+2.6)}" text-anchor="middle" font-family="Segoe UI" font-weight="700" font-size="8" fill="#F4F6F8" transform="rotate(${f(an*180/Math.PI+90)} ${f(x)} ${f(y)})">${k*10}</text>`;}
  o+=C(R-3,'none','stroke="#fff" stroke-opacity=".08" stroke-width="12"');return o+rim(R-13,R-10);},
 clous:()=>rim(R+4,R+11)+annulus(R-10,R+4,'url(#clous)')+ins(R+4)+ins(R-10)+rim(R-13,R-10),
 skeleton:()=>{let o=rim(R+4,R+11)+annulus(R-10,R+4,'#0B0C0E');const gearP=(x,y,r,T,rot)=>{let d='';for(let i=0;i<T*4;i++){const an=rot+i/(T*4)*Math.PI*2;const rr=(i%4<2)?r:r*.82;d+=(i?'L':'M')+f(x+Math.cos(an)*rr)+' '+f(y+Math.sin(an)*rr);}return `<path d="${d}Z" fill="url(#chr)" stroke="#2B2F36" stroke-width=".4"/>`+C(r*.55,'#0B0C0E','',x,y)+C(r*.3,'url(#chr)','',x,y)+C(r*.14,'url(#cit)','',x,y);};
  for(let i=0;i<16;i++){const an=i/16*Math.PI*2;const [x,y]=pt(an,R-3);o+=gearP(x,y,i%2?5:6.5,i%2?10:12,i*.3);}return o+rim(R-13,R-10);},
 knurl:()=>{let o=rim(R+4,R+11);for(let i=0;i<180;i++){const an=i/180*Math.PI*2;const [a,b]=pt(an,R+11),[c,d]=pt(an,R+5);o+=`<path d="M${f(a)} ${f(b)}L${f(c)} ${f(d)}" stroke="#2B2F36" stroke-width=".8" opacity=".7"/>`;}return o+annulus(R-10,R+4,'url(#chrR)')+C(R-3,'none','stroke="#fff" stroke-width=".8" opacity=".8"')+rim(R-13,R-10);},
 pave:()=>{let o=rim(R+4,R+11)+annulus(R-10,R+4,'#0E0F12');for(let i=0;i<34;i++){const an=i/34*Math.PI*2;const [x,y]=pt(an,R-3);o+=gem(x,y,4.2,false);}return o+rim(R-13,R-10);},
 jubilee:()=>{let o=annulus(R-10,R+11,'#2B2F36');const n=44;for(let i=0;i<n;i++){const a0=i/n*Math.PI*2+.012,a1=(i+1)/n*Math.PI*2-.012;const big=i%2===0;const r0=big?R-10:R-7,r1=big?R+11:R+8;const p=[pt(a0,r1),pt(a1,r1),pt(a1,r0),pt(a0,r0)];o+=`<path d="M${f(p[0][0])} ${f(p[0][1])}A${r1} ${r1} 0 0 1 ${f(p[1][0])} ${f(p[1][1])}L${f(p[2][0])} ${f(p[2][1])}A${r0} ${r0} 0 0 0 ${f(p[3][0])} ${f(p[3][1])}Z" fill="${big?'url(#chr)':'url(#chrR)'}" stroke="#1A1D22" stroke-width=".5"/>`;}return o+rim(R-13,R-10);},
 cable:()=>{let o=rim(R+5,R+11)+annulus(R-10,R+5,'#1A1D22');for(let i=0;i<64;i++){const an=i/64*Math.PI*2;const [x,y]=pt(an,R-2.5);o+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="6.6" ry="3.4" transform="rotate(${f(an*180/Math.PI+90+40)} ${f(x)} ${f(y)})" fill="url(#chr)" stroke="#2B2F36" stroke-width=".5"/>`;}return o+rim(R-13,R-10);},
 lume:()=>rim(R+4,R+11)+annulus(R-10,R+4,'url(#cer)')+C(R-3,'none','stroke="#F59E0B" stroke-width="7" opacity=".28" filter="url(#spec)"')+C(R-3,'none','stroke="url(#amber)" stroke-width="2.4"')+C(R-3,'none','stroke="#FFF3C4" stroke-width=".7"')+rim(R-13,R-10),
 gunmetal:()=>{let o=rim(R+4,R+11,'url(#gunm)')+annulus(R-10,R+4,'url(#cer)');for(let i=0;i<12;i++){const an=i/12*Math.PI*2-Math.PI/2;const [x,y]=pt(an,R-3);o+=`<rect x="${f(x-1.6)}" y="${f(y-4.5)}" width="3.2" height="9" rx="1" fill="url(#chr)" transform="rotate(${f(an*180/Math.PI+90)} ${f(x)} ${f(y)})"/>`;}return o+rim(R-13,R-10,'url(#gunm)');}};
// ---------- TOPS
const top=cy-R-12;
const medal=(r,inner)=>{let o=`<g filter="url(#shD)">${C(r,'url(#chr)','',cx,top+2)}</g>`+C(r-.6,'none','stroke="url(#bevL)" stroke-width="1.2"',cx,top+2)+C(r-5,'url(#cer)','',cx,top+2)+C(r-5.6,'none','stroke="url(#bevD)" stroke-width="1"',cx,top+2);return o+inner;};
const chronoMedal=(r=34)=>medal(r,SYM.C[1](cx,top+4,r*.66));
const gemMedal=(r=30)=>medal(r,gem(cx,top+2,r*.6));
const tourbillon=(r=34)=>{let o=medal(r,'');const y=top+2;o+=C(r*.62,'none','stroke="url(#chr)" stroke-width="2.4"',cx,y);
 for(let k=0;k<3;k++){const an=k/3*Math.PI*2-Math.PI/2;const [x2,y2]=pt(an,r*.62,cx,y);o+=`<path d="M${cx} ${y}L${f(x2)} ${f(y2)}" stroke="url(#chr)" stroke-width="3.2" stroke-linecap="round"/>`+C(2.2,'url(#cit)','',x2,y2);}
 for(let i=0;i<16;i++){const an=i/16*Math.PI*2;const [a,b]=pt(an,r*.4,cx,y),[c,d]=pt(an,r*.5,cx,y);o+=`<path d="M${f(a)} ${f(b)}L${f(c)} ${f(d)}" stroke="#D5DAE0" stroke-width="1"/>`;}
 o+=C(r*.4,'none','stroke="#D5DAE0" stroke-width="1"',cx,y)+C(r*.16,'url(#chr)','',cx,y)+C(r*.08,'url(#cit)','',cx,y);return o;};
const feathers=(span=120,n=5,amber=true)=>{let o='';for(const m of [-1,1])for(let k=n-1;k>=0;k--){const len=span*(1-k*.13),rot=-14+k*11;const y0=top+8+k*3;
 o+=`<g transform="translate(${cx+m*20} ${y0}) scale(${m} 1) rotate(${rot})" filter="url(#sh)"><path d="M0 0 C${f(len*.35)} -12 ${f(len*.75)} -12 ${f(len)} -2 C${f(len*.72)} 2 ${f(len*.35)} 8 0 8Z" fill="url(#chr)" stroke="#5B616B" stroke-width=".6"/><path d="M4 3 C${f(len*.4)} -4 ${f(len*.7)} -4 ${f(len*.95)} -2" stroke="${amber&&k===0?'url(#amber)':'#6B727C'}" stroke-width="${amber&&k===0?1.4:.7}" fill="none"/></g>`;}return o;};
const laurel=(m0=19,sp=10,n=6,len0=32,rr=R+14)=>{let o='';for(const m of [-1,1])for(let k=0;k<n;k++){const th=(-90+m*(m0+k*sp))*Math.PI/180;const [ox,oy]=pt(th,rr);const dir=th*180/Math.PI+m*90-m*24;const len=len0-k*2.6;
 o+=`<g transform="translate(${f(ox)} ${f(oy)}) rotate(${f(dir)})" filter="url(#sh)"><path d="M0 0 C${f(len*.3)} -7 ${f(len*.75)} -6.5 ${len} 0 C${f(len*.75)} 6.5 ${f(len*.3)} 7 0 0Z" fill="url(#chr)" stroke="#4B515A" stroke-width=".6"/><path d="M2 0H${f(len-3)}" stroke="#4B515A" stroke-width=".8"/></g>`;}
 return o+(()=>{let b='';for(const m of [-1,1]){const th=(-90+m*(m0+n*sp-4))*Math.PI/180;const [x,y]=pt(th,rr);b+=gem(x,y,4,false);}return b;})();};
const octa=(r=32)=>{const y=top+2;const pts=k=>[...Array(8)].map((_,i)=>{const an=i/8*Math.PI*2+Math.PI/8;return f(cx+Math.cos(an)*k)+' '+f(y+Math.sin(an)*k);}).join(' ');let o=`<g filter="url(#shD)"><polygon points="${pts(r)}" fill="url(#chr)" stroke="#fff" stroke-width="1" stroke-linejoin="round"/></g><polygon points="${pts(r-4)}" fill="none" stroke="url(#bevD)" stroke-width="1.2"/>`;
 for(let i=0;i<8;i++){const an=i/8*Math.PI*2;const [x,yy]=pt(an,r*.82,cx,y);o+=`<circle cx="${f(x)}" cy="${f(yy)}" r="2.2" fill="url(#chr)" stroke="#3B4048" stroke-width=".5"/><path d="M${f(x-1.4)} ${f(yy)}H${f(x+1.4)}" stroke="#3B4048" stroke-width=".6" transform="rotate(${i*30} ${f(x)} ${f(yy)})"/>`;}
 return o+C(r*.62,'url(#clous)','',cx,y)+C(r*.62,'none','stroke="#2B2F36" stroke-width="1"',cx,y)+gem(cx,y,r*.36);};
const shield=()=>{const y=top-18,d=`M${cx} ${y}L${cx+32} ${y+11}V${y+32}Q${cx+30} ${y+56} ${cx} ${y+66}Q${cx-30} ${y+56} ${cx-32} ${y+32}V${y+11}Z`;return `<g filter="url(#shD)"><path d="${d}" fill="url(#chr)" stroke="#fff" stroke-width="1.2"/></g><path d="${d}" transform="translate(${cx} ${y+33}) scale(.82) translate(${-cx} ${-(y+33)})" fill="url(#cer)" stroke="url(#bevD)" stroke-width="1.2"/>`+gem(cx,y+32,12);};
const sides={gems:()=>gem(cx-R-1,cy,7)+gem(cx+R+1,cy,7),lume:()=>[-1,1].map(m=>`<rect x="${f(cx+m*(R+1)-3)}" y="${cy-8}" width="6" height="16" rx="2" fill="url(#amber)" stroke="#3B1A04" stroke-width=".6"/>`+C(10,'url(#amberGlow)','opacity=".45"',cx+m*(R+1),cy)).join(''),screws:()=>[-1,1].map(m=>C(5,'url(#chr)','stroke="#3B4048" stroke-width=".6"',cx+m*(R+1),cy)+`<path d="M${cx+m*(R+1)-3} ${cy}H${cx+m*(R+1)+3}" stroke="#3B4048" stroke-width="1"/>`).join(''),none:()=>''};
const pend={gem:()=>{const by=cy+R+18;return `<path d="M${cx-10} ${by-10}L${cx+10} ${by-10}L${cx} ${by-3}Z" fill="url(#chr)"/>`+gem(cx,by+2,9);},
 drop:()=>{const by=cy+R+12;return `<g filter="url(#sh)"><path d="M${cx-11} ${by}Q${cx} ${by-6} ${cx+11} ${by}L${cx} ${by+20}Z" fill="url(#chr)" stroke="#fff" stroke-width=".8"/></g><path d="M${cx-6} ${by+2}Q${cx} ${by-1} ${cx+6} ${by+2}L${cx} ${by+13}Z" fill="url(#cit)"/>`;},
 none:()=>''};
const D=[
 ['Guilloché + citrine medal + feathers','guilloche',()=>feathers()+gemMedal(),'gems','gem'],
 ['Black ceramic diver + chronograph','diver',()=>chronoMedal(),'lume','drop'],
 ['Clous de Paris + octagon plaque','clous',()=>octa(),'screws','gem'],
 ['Skeleton gears + tourbillon','skeleton',()=>tourbillon(),'gems','drop'],
 ['Knurled steel + laurel + chronograph','knurl',()=>laurel()+chronoMedal(30),'gems','gem'],
 ['Citrine pavé + steel feathers','pave',()=>feathers(126,5,false)+gemMedal(28),'none','gem'],
 ['Jubilee links + tourbillon','jubilee',()=>tourbillon(32),'screws','drop'],
 ['Twisted cable + shield','cable',()=>laurel(24,10,5,30)+shield(),'gems','none'],
 ['Amber lume ring + feathers','lume',()=>feathers(118)+chronoMedal(30),'lume','drop'],
 ['Gunmetal + steel indices + octagon','gunmetal',()=>octa(30),'gems','gem'],
 ['Guilloché + tourbillon + laurel','guilloche',()=>laurel(22,10,5,30)+tourbillon(30),'none','gem'],
 ['Diver bezel + citrine medal','diver',()=>gemMedal(32),'gems','gem'],
 ['Clous de Paris + feathers + chronograph','clous',()=>feathers(112)+chronoMedal(28),'lume','drop'],
 ['Skeleton gears + citrine shield','skeleton',()=>shield(),'screws','gem'],
 ['Knurled + octagon + feathers','knurl',()=>feathers(116,4)+octa(28),'none','drop'],
 ['Pavé + laurel + tourbillon','pave',()=>laurel(22,10,5,28)+tourbillon(28),'none','drop'],
 ['Jubilee + citrine medal + feathers','jubilee',()=>feathers(120,5,false)+gemMedal(28),'gems','gem'],
 ['Gunmetal + tourbillon + feathers','gunmetal',()=>feathers(118)+tourbillon(30),'lume','drop'],
 ['Lume ring + laurel + shield','lume',()=>laurel(26,10,5,28)+shield(),'gems','gem'],
 ['Cable + octagon plaque','cable',()=>octa(32),'lume','drop']];
const one=d=>{const [nm,band,topf,side,pd]=d;let b=C(R+40,'url(#halo9)')+`<g filter="url(#shD)">${BAND[band]()}</g>`;
 b+=C(R-13,'#A9AEB6')+`<circle cx="${cx}" cy="${cy-20}" r="27" fill="#6B717A"/><path d="M${cx-52} ${cy+66} Q${cx} ${cy-4} ${cx+52} ${cy+66}" fill="#6B717A"/>`+C(R-13,'none','stroke="#000" stroke-opacity=".35" stroke-width="2"');
 return b+sides[side]()+topf()+pend[pd]();};
// the pack symbol: polished steel medal, black ceramic inside, a cut citrine in claws
const sym=(x,y,r)=>`<g filter="url(#sh)">${C(r,'url(#chr)','',x,y)}</g>`+C(r-.6,'none','stroke="url(#bevL)" stroke-width="'+f(Math.max(.6,r*.04))+'"',x,y)+C(r*.85,'url(#cer)','',x,y)+C(r*.85,'none','stroke="url(#bevD)" stroke-width="'+f(Math.max(.5,r*.03))+'"',x,y)+gem(x,y,r*.55);
const RING12=['Diver bezel + citrine medal + wings','diver',()=>feathers(86,4)+gemMedal(32),'gems','gem'];
module.exports={D,one,G,sym,RING12};
if(require.main===module){const W=300,H=340;let html='<html><body style="margin:0;background:#0E0F12;display:grid;grid-template-columns:repeat(5,260px);gap:10px;padding:10px">';
 D.forEach((d,i)=>{html+=`<div style="background:radial-gradient(circle at 50% 40%,#2A2D33,#121317 75%);border:1px solid #3B4048;border-radius:14px;padding:6px;text-align:center;font:700 13px Segoe UI;color:#E5E7EB"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="width:248px;height:281px;display:block"><defs>${DEFS}${EX}${G}</defs>${one(d)}</svg>${i+1} · ${d[0]}</div>`;});
 const out=path.join(__dirname,'rings20');fs.writeFileSync(out+'.html',html+'</body></html>');
 execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--virtual-time-budget=6000','--screenshot='+out+'.png','--window-size=1370,1330','file:///'+(out+'.html').split(path.sep).join('/')],{stdio:'ignore'});console.log('ok');}
