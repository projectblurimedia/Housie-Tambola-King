// PK07 Black Diamond — polished black onyx and white marble, platinum edges, pavé diamond bands,
// and a brilliant-cut diamond token as the pack symbol.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const OUT=path.join(__dirname,'pk07d');fs.mkdirSync(OUT,{recursive:true});
const F_='Cambria, Times New Roman, serif',F='Cambria, Times New Roman, serif',SANS='Segoe UI, Arial, sans-serif';
// ---- realistic wood: stretched fractal noise -> growth-ring colour table -> pores
function woodFilter(id,cols,{seed:sd=3,vert=false}={}){
 const hx=c=>[parseInt(c.slice(1,3),16)/255,parseInt(c.slice(3,5),16)/255,parseInt(c.slice(5,7),16)/255];
 const [vein,base,light]=cols.map(hx);const N=22,ch=[[],[],[]];
 for(let i=0;i<=N;i++){const t=i/N;let c;if(t<.08)c=vein;else if(t<.2){const f=(t-.08)/.12;c=vein.map((v,k)=>v*(1-f)+base[k]*f);}else{const f=Math.min(1,(t-.2)/.8);c=base.map((v,k)=>v*(1-f)+light[k]*f);}for(let k=0;k<3;k++)ch[k].push(c[k].toFixed(3));}
 const bf=(a,b)=>vert?b+' '+a:a+' '+b;
 return `<filter id="${id}" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
 <feTurbulence type="turbulence" baseFrequency="${bf(.006,.014)}" numOctaves="5" seed="${sd}" result="n"/>
 <feTurbulence type="fractalNoise" baseFrequency=".025" numOctaves="2" seed="${sd+9}" result="w"/>
 <feDisplacementMap in="n" in2="w" scale="34" xChannelSelector="R" yChannelSelector="G" result="nd"/>
 <feColorMatrix in="nd" type="matrix" values="2.2 0 0 0 0  2.2 0 0 0 0  2.2 0 0 0 0  0 0 0 0 1" result="g"/>
 <feComponentTransfer in="g" result="col"><feFuncR type="table" tableValues="${ch[0].join(' ')}"/><feFuncG type="table" tableValues="${ch[1].join(' ')}"/><feFuncB type="table" tableValues="${ch[2].join(' ')}"/></feComponentTransfer>
 <feComposite in="col" in2="SourceAlpha" operator="in"/></filter>`;}
const WOODS={
 rose:['#5B606C','#0A0A0F','#1A1A24'],
 sandal:['#7E8794','#E9ECF1','#FFFFFF'],
 maple:['#868F9C','#EDEFF3','#FFFFFF'],
 ebony:['#30333C','#050507','#0E0E14'],
 walnut:['#40444F','#0E0E14','#1C1C26'],
 red:['#F06A80','#4A0816','#6E1022'],
 green:['#62E0A8','#05301D','#0A4A2E'],
 blue:['#7AA6F6','#081C4A','#12306E'],
 amber:['#F4D894','#55400E','#7C5C18'],
};
let DEFS='';
for(const[k,c] of Object.entries(WOODS)){DEFS+=woodFilter('w_'+k,c,{seed:3+k.length*7});DEFS+=woodFilter('v_'+k,c,{seed:5+k.length*7,vert:true});}
DEFS+=`<linearGradient id="coat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".3" stop-color="#fff" stop-opacity=".04"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
<linearGradient id="streak" x1="0" y1="0" x2="1" y2=".25"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".38" stop-color="#fff" stop-opacity=".14"/><stop offset=".43" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".25" stop-color="#C6CCD5"/><stop offset=".5" stop-color="#6A707C"/><stop offset=".72" stop-color="#EEF1F5"/><stop offset="1" stop-color="#585E6A"/></linearGradient>
<linearGradient id="brassT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#DCE1E9"/><stop offset="1" stop-color="#9AA2AE"/></linearGradient>
<linearGradient id="pearl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".25" stop-color="#E6F4F1"/><stop offset=".45" stop-color="#F7E6F2"/><stop offset=".65" stop-color="#E2ECFA"/><stop offset=".85" stop-color="#F6F0DC"/><stop offset="1" stop-color="#D8E8E4"/></linearGradient>
<linearGradient id="abalone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1FA59A"/><stop offset=".2" stop-color="#5B8FE0"/><stop offset=".4" stop-color="#2DC3A0"/><stop offset=".6" stop-color="#9B6FE0"/><stop offset=".8" stop-color="#2E9FC8"/><stop offset="1" stop-color="#3FD0A8"/></linearGradient>
<linearGradient id="ivory" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#EEF1F6"/><stop offset="1" stop-color="#C9CFD8"/></linearGradient>
<radialGradient id="dome" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".45" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
<radialGradient id="warm" cx=".5" cy=".35" r=".65"><stop offset="0" stop-color="#DCE8FF" stop-opacity=".3"/><stop offset="1" stop-color="#DCE8FF" stop-opacity="0"/></radialGradient>
<radialGradient id="dia" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#E4ECF7"/><stop offset=".75" stop-color="#9CA6B6"/><stop offset="1" stop-color="#E8F2FF"/></radialGradient>
<linearGradient id="tablef" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#EEF3FA"/><stop offset="1" stop-color="#CCD5E2"/></linearGradient>
<radialGradient id="ph" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#D8DDE5"/><stop offset="1" stop-color="#8A929E"/></radialGradient>
<linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="paper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E9EDF3"/></linearGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000" flood-opacity=".55"/></filter>
<filter id="tsh"><feDropShadow dx="0" dy=".8" stdDeviation=".6" flood-color="#000" flood-opacity=".7"/></filter>`;
const svg=(W,H,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${DEFS}</defs>${body}</svg>`;
// a polished wood panel (grain + clear coat + gloss streak)
const wood=(x,y,w,h,rx,k='rose',v=false,gloss=true)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="#000" filter="url(#${v?'v':'w'}_${k})"/>`+(gloss?`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#coat)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#streak)"/>`:'');
const woodPath=(d,k,v=false)=>`<path d="${d}" fill="#000" filter="url(#${v?'v':'w'}_${k})"/><path d="${d}" fill="url(#coat)"/>`;
// rosewood frame with a brass inlay line and a wood field
const frame=(W,H,rx,b=12,field='sandal')=>`<g filter="url(#sh)">${wood(2,2,W-4,H-4,rx,'rose')}</g><rect x="2.5" y="2.5" width="${W-5}" height="${H-5}" rx="${rx}" fill="none" stroke="#fff" stroke-opacity=".18"/>`
 +`<rect x="${2+b-3.5}" y="${2+b-3.5}" width="${W-4-2*b+7}" height="${H-4-2*b+7}" rx="${rx-b+4}" fill="none" stroke="url(#brass)" stroke-width="2.6"/>`
 +wood(2+b,2+b,W-4-2*b,H-4-2*b,Math.max(rx-b,4),field)+`<rect x="${2+b}" y="${2+b}" width="${W-4-2*b}" height="${H-4-2*b}" rx="${Math.max(rx-b,4)}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.5"/>`;
// mother-of-pearl + abalone rope ring (a guitar rosette)
const sparkle=(x,y,r,o=1)=>`<path d="M${x} ${y-r}L${x+r*.16} ${y-r*.16}L${x+r} ${y}L${x+r*.16} ${y+r*.16}L${x} ${y+r}L${x-r*.16} ${y+r*.16}L${x-r} ${y}L${x-r*.16} ${y-r*.16}Z" fill="#fff" opacity="${o}"/>`;
const ropeRing=(cx,cy,r,w)=>{let o=`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#08080C" stroke-width="${w}"/>`;const n=Math.round(2*Math.PI*r/(w*.98));
 for(let i=0;i<n;i++){const a=i/n*Math.PI*2,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r,q=w*.42;o+=`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${q.toFixed(2)}" fill="url(#dia)"/><path d="M${(x-q*.6).toFixed(2)} ${y.toFixed(2)}L${x.toFixed(2)} ${(y-q*.6).toFixed(2)}L${(x+q*.6).toFixed(2)} ${y.toFixed(2)}L${x.toFixed(2)} ${(y+q*.6).toFixed(2)}Z" fill="#fff" opacity=".55"/><circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${q.toFixed(2)}" fill="none" stroke="#8A929E" stroke-width="${(q*.14).toFixed(2)}"/>`;if(i%5===0&&w>5)o+=sparkle(x-q*.3,y-q*.3,q*.9,.9);}
 return o+`<circle cx="${cx}" cy="${cy}" r="${r+w/2}" fill="none" stroke="url(#brass)" stroke-width="${Math.max(.6,w*.18)}"/><circle cx="${cx}" cy="${cy}" r="${r-w/2}" fill="none" stroke="url(#brass)" stroke-width="${Math.max(.6,w*.18)}"/>`;};
// THE PACK SYMBOL: guitar-rosette token — rosewood disc, abalone rosette ring, ivory / pearl centre
let tokN=0;
function token(x,y,r,num='',fs=0){let o=`<g transform="translate(${x} ${y})"><ellipse cy="${r*.92}" rx="${r*.86}" ry="${r*.16}" fill="#000" opacity=".45"/>`;
 o+=`<circle r="${r}" fill="url(#brass)"/><circle r="${r*.9}" fill="#0A0A10"/>`;
 const R=r*.86,T=r*.56,F=['#FFFFFF','#C9D2DE','#EEF4FC','#AEB8C6','#F8FBFF','#D2DAE6','#DDEBFF','#B6C0CE','#FFFFFF','#CAD2DE','#EFE6FF','#A8B2C2','#F6FAFF','#CCD5E2','#E2F4FF','#B2BCCA'];
 o+=`<circle r="${R}" fill="url(#dia)"/>`;for(let k=0;k<16;k++){const a1=k/16*Math.PI*2-Math.PI/16,a2=(k+1)/16*Math.PI*2-Math.PI/16,am=(a1+a2)/2;const ti=Math.round(k/2)%8,ta=ti/8*Math.PI*2;
  o+=`<path d="M${(Math.cos(a1)*R).toFixed(2)} ${(Math.sin(a1)*R).toFixed(2)}L${(Math.cos(a2)*R).toFixed(2)} ${(Math.sin(a2)*R).toFixed(2)}L${(Math.cos(am)*T*1.02).toFixed(2)} ${(Math.sin(am)*T*1.02).toFixed(2)}Z" fill="${F[k]}" stroke="#8A94A4" stroke-width="${(r*.008).toFixed(2)}"/>`;}
 for(let k=0;k<8;k++){const a=k/8*Math.PI*2,b=(k+1)/8*Math.PI*2;o+=`<path d="M${(Math.cos(a)*T).toFixed(2)} ${(Math.sin(a)*T).toFixed(2)}L${(Math.cos(b)*T).toFixed(2)} ${(Math.sin(b)*T).toFixed(2)}L${(Math.cos((a+b)/2)*R*.82).toFixed(2)} ${(Math.sin((a+b)/2)*R*.82).toFixed(2)}Z" fill="${k%2?'#DCE4EE':'#FFFFFF'}" opacity=".75" stroke="#9AA4B2" stroke-width="${(r*.01).toFixed(2)}"/>`;}
 const oct=[...Array(8)].map((_,k)=>{const a=k/8*Math.PI*2+Math.PI/8;return (Math.cos(a)*T).toFixed(2)+' '+(Math.sin(a)*T).toFixed(2);}).join(' L');
 o+=`<path d="M${oct}Z" fill="url(#tablef)" stroke="#7A8290" stroke-width="${(r*.02).toFixed(2)}"/>`;
 if(num)o+=`<text y="${fs*.34}" text-anchor="middle" font-family="${F_}" font-weight="800" font-size="${fs}" fill="#0A0A10" style="font-variant-numeric:lining-nums">${num}</text>`;
 else o+=[0,90].map(a=>`<path d="M0 ${-T*.9}L${T*.16} 0L0 ${T*.9}L${-T*.16} 0Z" fill="#9AA4B4" opacity=".55" transform="rotate(${a+22.5})"/>`).join('')+`<circle r="${T*.18}" fill="#DCEBFF" opacity=".8"/>`;
 o+=`<circle r="${r*.9}" fill="url(#dome)" opacity=".45"/><circle r="${r}" fill="none" stroke="#2A2E38" stroke-width="${(r*.03).toFixed(2)}"/>`;
 for(let k=0;k<4;k++){const a=k/4*Math.PI*2+Math.PI/4;o+=`<circle cx="${(Math.cos(a)*r*.93).toFixed(2)}" cy="${(Math.sin(a)*r*.93).toFixed(2)}" r="${(r*.07).toFixed(2)}" fill="url(#brass)"/>`;}
 o+=sparkle(-r*.42,-r*.42,r*.34,.95)+sparkle(r*.38,r*.2,r*.16,.7);
 return o+'</g>';}
// maple dice with ebony pips
function die(x,y,s,pts,rot){const id='dc'+(tokN++);return `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse cy="${s/2+3}" rx="${s*.46}" ry="${s*.08}" fill="#000" opacity=".5"/><clipPath id="${id}"><rect x="${-s/2}" y="${-s/2}" width="${s}" height="${s}" rx="${s*.2}"/></clipPath><g clip-path="url(#${id})">${wood(-s/2,-s/2,s,s,0,'maple')}</g><rect x="${-s/2}" y="${-s/2}" width="${s}" height="${s}" rx="${s*.2}" fill="url(#dome)" opacity=".7"/><rect x="${-s/2}" y="${-s/2}" width="${s}" height="${s}" rx="${s*.2}" fill="none" stroke="#3A3E48" stroke-width="1.2"/>`+pts.map(([a,b])=>`<circle cx="${(a-.5)*s}" cy="${(b-.5)*s}" r="${s*.085}" fill="#050507"/><circle cx="${(a-.5)*s-s*.02}" cy="${(b-.5)*s-s*.025}" r="${s*.03}" fill="#fff" opacity=".35"/>`).join('')+'</g>';}
const P6=[[.28,.26],[.72,.26],[.28,.5],[.72,.5],[.28,.74],[.72,.74]],P3=[[.27,.27],[.5,.5],[.73,.73]];
const bText=(x,y,t,fs,ls=0)=>`<text x="${x+ls/2}" y="${y+fs*.34}" text-anchor="middle" font-family="${F}" font-weight="800" font-size="${fs}" letter-spacing="${ls}" fill="url(#brassT)" stroke="#0A0A0E" stroke-width="${fs*.05}" paint-order="stroke" filter="url(#tsh)">${t}</text>`;
// brass-edged ebony plate (TOP SECRET, CLASSIC …)
const plate=(cx,cy,w,h,t,fs,ls=4)=>`<g filter="url(#sh)"><rect x="${cx-w/2}" y="${cy-h/2}" width="${w}" height="${h}" rx="7" fill="url(#brass)"/></g>${wood(cx-w/2+2.5,cy-h/2+2.5,w-5,h-5,5,'ebony')}<text x="${cx+ls/2}" y="${cy+fs*.34}" text-anchor="middle" font-family="${F}" font-weight="800" font-size="${fs}" letter-spacing="${ls}" fill="url(#brassT)">${t}</text>`;
const pearlDot=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#pearl)"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#dome)"/>`;
const items={};
const CS={red:'#B42318',green:'#1E7A46',blue:'#2456A6',amber:'#C98A1A'};

// ---------- HOUSIE TICKET ----------
function ticket(all=false){const rows=[[3,0,24,0,45,51,0,72,0],[0,15,0,33,0,58,64,0,88],[8,0,27,39,0,0,67,79,0]],st=all?{has:()=>true}:new Set([3,24,51,15,58,64,27,79]);
 const cw=56,x0=36,y0=44,W=x0*2+9*cw,H=y0+3*cw+32;let o=frame(W,H,16,14,'rose');
 let g='';for(let i=1;i<9;i++)g+=`M${x0+i*cw} ${y0+4}V${y0+3*cw-4}`;[1,2].forEach(i=>g+=`M${x0+4} ${y0+i*cw}H${x0+9*cw-4}`);
 o+=`<path d="${g}" stroke="#000" stroke-width="2.2" opacity=".7"/><path d="${g}" stroke="#E6EBF2" stroke-width=".6" opacity=".45" transform="translate(.9 .9)"/>`;
 rows.forEach((r,ri)=>r.forEach((n,ci)=>{const x=x0+ci*cw+cw/2,y=y0+ri*cw+cw/2;if(!n){o+=pearlDot(x,y,2.6);return;}
   if(st.has(n)){o+=token(x,y,21,n,16);return;}
   o+=`<text x="${x}" y="${y+24*.34}" text-anchor="middle" font-family="${F}" font-weight="800" font-size="24" fill="#EEF2F8" stroke="#000" stroke-width="1.2" paint-order="stroke" style="font-variant-numeric:lining-nums">${n}</text>`;}));
 o+=token(W/2,14,11);
 return [svg(W,H,o),W,H];}
items.ticket=()=>ticket();

// ---------- HOME RUN: maple board, stained-wood colours, turned pawns, maple dice ----------
function pawn(x,y,col){const id='pw'+(tokN++);const P='M-11 13Q-11 7 -6 6Q-4 1 -5 -3Q-8 -4 -8 -7Q-8 -10 -4 -10Q-7 -13 -7 -16Q-7 -22 0 -22Q7 -22 7 -16Q7 -13 4 -10Q8 -10 8 -7Q8 -4 5 -3Q4 1 6 6Q11 7 11 13Z';return `<g transform="translate(${x} ${y})" filter="url(#sh)"><ellipse cy="13" rx="12" ry="3.4" fill="#000" opacity=".4"/><clipPath id="${id}"><path d="${P}"/></clipPath><g clip-path="url(#${id})">${wood(-12,-23,24,37,0,col,true,false)}</g><path d="${P}" fill="url(#dome)"/><path d="${P}" fill="none" stroke="#050507" stroke-width=".8" opacity=".6"/><rect x="-8.5" y="-8.8" width="17" height="2.6" rx="1.3" fill="url(#brass)"/><rect x="-11" y="10.6" width="22" height="2.6" rx="1.3" fill="url(#brass)"/><ellipse cx="-2.6" cy="-17" rx="2" ry="3.4" fill="#fff" opacity=".45"/></g>`;}
function ludo(){const S=600,c=S/15,pad=36,W=S+pad*2,H=S+pad*2+104;let o=frame(W,H,26,14,'walnut');
 o+=`<g transform="translate(${pad} ${pad})">`+wood(-6,-6,S+12,S+12,14,'maple')+`<rect x="-6" y="-6" width="${S+12}" height="${S+12}" rx="14" fill="none" stroke="url(#brass)" stroke-width="3"/>`;
 const KEY=['red','green','blue','amber'];
 const yard=(gx,gy,k)=>{const X=gx*c,Y=gy*c,Z=6*c;let g=wood(X,Y,Z,Z,0,k)+`<rect x="${X}" y="${Y}" width="${Z}" height="${Z}" fill="none" stroke="url(#brass)" stroke-width="2.4"/>`;
  g+=`<rect x="${X+c}" y="${Y+c}" width="${4*c}" height="${4*c}" rx="14" fill="#000" opacity=".25"/>`+wood(X+c+3,Y+c+3,4*c-6,4*c-6,11,'maple')+`<rect x="${X+c+3}" y="${Y+c+3}" width="${4*c-6}" height="${4*c-6}" rx="11" fill="none" stroke="url(#brass)" stroke-width="1.6"/>`;
  [[2,2],[4,2],[2,4],[4,4]].forEach(([a,b])=>{const px=X+a*c,py=Y+b*c;g+=`<circle cx="${px}" cy="${py}" r="${c*.62}" fill="#0A0A0E" opacity=".3"/><circle cx="${px}" cy="${py}" r="${c*.62}" fill="none" stroke="url(#brass)" stroke-width="1.4"/>`;});return g;};
 o+=yard(0,0,'red')+yard(9,0,'green')+yard(9,9,'blue')+yard(0,9,'amber');
 const home={};for(let i=1;i<6;i++){home[`7,${i}`]=0;home[`${i},7`]=1;home[`7,${14-i}`]=2;home[`${14-i},7`]=3;}
 const start={'6,1':0,'1,8':1,'8,13':2,'13,6':3},safe=new Set(['8,2','2,6','6,12','12,8']);
 for(let r=0;r<15;r++)for(let q=0;q<15;q++){const inArm=(r>=6&&r<=8)||(q>=6&&q<=8),inYard=(r<6||r>8)&&(q<6||q>8),ctr=r>=6&&r<=8&&q>=6&&q<=8;if(!inArm||inYard||ctr)continue;
  const k=`${r},${q}`,x=q*c,y=r*c;const ci=home[k]!==undefined?home[k]:start[k];
  if(ci!==undefined)o+=wood(x,y,c,c,0,KEY[ci],!(r>=6&&r<=8),false)+`<rect x="${x}" y="${y}" width="${c}" height="${c}" fill="url(#coat)"/>`;
  if(safe.has(k))o+=`<g transform="translate(${x+c/2} ${y+c/2})"><circle r="${c*.38}" fill="url(#pearl)"/><circle r="${c*.38}" fill="url(#dome)"/><circle r="${c*.38}" fill="none" stroke="url(#brass)" stroke-width="1.6"/>${[0,45,90,135].map(a=>`<path d="M0 ${-c*.28}L${c*.06} 0L0 ${c*.28}L${-c*.06} 0Z" fill="#101018" transform="rotate(${a})"/>`).join('')}<circle r="${c*.06}" fill="url(#brass)"/></g>`;
  if(start[k]!==undefined)o+=`<path d="M${x+c*.28} ${y+c/2}h${c*.44}m-${c*.16}-${c*.16}l${c*.16} ${c*.16}l-${c*.16} ${c*.16}" stroke="#F2F5FA" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${[0,90,180,270][start[k]]} ${x+c/2} ${y+c/2})"/>`;}
 {let g='';const a=6*c,b=9*c,E=15*c;for(let i=6;i<=9;i++)g+=`M${i*c} 0V${a}M${i*c} ${b}V${E}M0 ${i*c}H${a}M${b} ${i*c}H${E}`;for(let i=0;i<=6;i++)g+=`M${a} ${i*c}H${b}M${a} ${(i+9)*c}H${b}M${i*c} ${a}V${b}M${(i+9)*c} ${a}V${b}`;o+=`<path d="${g}" stroke="#0A0A0E" stroke-width="2.2" fill="none" opacity=".8"/><path d="${g}" stroke="#9AA4B2" stroke-width=".6" fill="none" opacity=".5" transform="translate(1 1)"/>`;}
 const a=6*c,b=9*c,m=7.5*c;
 [[`${a},${a} ${a},${b} ${m},${m}`,'red',true],[`${a},${a} ${b},${a} ${m},${m}`,'green',false],[`${b},${a} ${b},${b} ${m},${m}`,'blue',true],[`${a},${b} ${b},${b} ${m},${m}`,'amber',false]].forEach(([p,k,v])=>{const d='M'+p.split(' ').join('L')+'Z';o+=woodPath(d,k,v);});
 o+=`<path d="M${a} ${a}L${b} ${b}M${b} ${a}L${a} ${b}" stroke="url(#brass)" stroke-width="2"/><rect x="${a}" y="${a}" width="${3*c}" height="${3*c}" fill="none" stroke="url(#brass)" stroke-width="2.4"/>`+token(m,m,c*.95);
 o+=pawn(2*c,2*c,'red')+pawn(4*c,2*c,'red')+pawn(11*c,2*c,'green')+pawn(13*c,4*c,'green')+pawn(11*c,13*c,'blue')+pawn(13*c,13*c,'blue')+pawn(2*c,11*c,'amber')+pawn(4*c,13*c,'amber');
 o+=pawn(3.5*c,6.5*c,'red')+pawn(6.5*c,3.5*c,'green')+pawn(12.5*c,8.5*c,'blue')+pawn(7.5*c,12.5*c,'amber');
 o+=`</g>`;const ty=pad+S+58;
 o+=`<g filter="url(#sh)"><rect x="${W/2-150}" y="${ty-40}" width="300" height="80" rx="40" fill="url(#brass)"/></g>`+wood(W/2-147,ty-37,294,74,37,'ebony')+die(W/2-55,ty,56,P6,-8)+die(W/2+55,ty,56,P3,9);
 return [svg(W,H,o),W,H];}
items.ludo=ludo;

// ---------- DRAW & GUESS: paper pinned on a rosewood drawing board, wooden pencil tray ----------
items.draw=()=>{const W=560,H=660;let o=frame(W,H,24,14,'rose');
 o+=plate(280,58,300,40,'',20,2);for(let i=0;i<5;i++)o+=`<rect x="${280-5*30/2+i*30+4}" y="68" width="22" height="3.4" rx="1.7" fill="url(#brassT)"/>`;o+=`<text x="280" y="${50+9*.34}" text-anchor="middle" font-family="${SANS}" font-size="9" fill="#C8D0DA" opacity=".8" letter-spacing="2">5 LETTERS</text>`;
 o+=`<g filter="url(#sh)"><rect x="40" y="96" width="480" height="420" rx="4" fill="url(#paper)"/></g><rect x="40" y="96" width="480" height="420" rx="4" fill="none" stroke="#C9B48C" stroke-width=".8"/>`;
 for(let i=0;i<40;i++)o+=`<circle cx="${(50+((i*97)%460)).toFixed(0)}" cy="${(110+((i*53)%390)).toFixed(0)}" r="${.6+(i%3)*.3}" fill="#B8A070" opacity=".25"/>`;
 [[52,108],[508,108],[52,504],[508,504]].forEach(([x,y])=>o+=`<circle cx="${x}" cy="${y+1.5}" r="7" fill="#000" opacity=".3"/><circle cx="${x}" cy="${y}" r="7" fill="url(#brass)"/><circle cx="${x-2}" cy="${y-2}" r="2" fill="#fff" opacity=".6"/>`);
 o+=`<g stroke="#3A3A3A" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".85"><path d="M190 380V290L270 230L350 290V380Z"/><path d="M245 380V330H295V380"/><circle cx="420" cy="190" r="34"/><path d="M420 140V130M420 250V240M370 190H360M480 190H470M385 155L378 148M455 225L462 232M455 155L462 148M385 225L378 232"/></g><path d="M120 400Q280 386 440 400" stroke="#2E7D32" stroke-width="3" fill="none" opacity=".75"/>`;
 o+=`<g filter="url(#sh)">${wood(40,540,480,92,14,'walnut')}</g><rect x="40" y="540" width="480" height="92" rx="14" fill="none" stroke="url(#brass)" stroke-width="2"/>`;
 const pencil=(x,col)=>`<g transform="translate(${x} 586) rotate(-90)"><rect x="-26" y="-6" width="44" height="12" rx="2" fill="${col}"/><rect x="-26" y="-6" width="44" height="5" fill="#fff" opacity=".25"/><path d="M18 -6L32 0L18 6Z" fill="#E8C78A"/><path d="M27 -2.2L32 0L27 2.2Z" fill="${col}"/><rect x="-30" y="-6" width="5" height="12" fill="url(#brass)"/></g>`;
 ['#1B1B1B','#C62828','#1565C0','#2E7D32','#F9A825','#6A1B9A'].forEach((c,i)=>o+=pencil(80+i*44,c));
 o+=`<g transform="translate(372 586)"><rect x="-16" y="-20" width="32" height="40" rx="6" fill="url(#ivory)"/><rect x="-16" y="-20" width="32" height="13" rx="6" fill="#E57373"/></g>`;
 o+=`<g transform="translate(430 586)"><circle r="22" fill="none" stroke="url(#brass)" stroke-width="2"/><path d="M-9 4Q-9 -10 6 -10M6 -10l-5 -4M6 -10l-5 4" stroke="#F2F5FA" stroke-width="3" fill="none" stroke-linecap="round"/></g><g transform="translate(486 586)"><circle r="22" fill="none" stroke="url(#brass)" stroke-width="2"/><path d="M-9 -9L9 9M9 -9L-9 9" stroke="#F2F5FA" stroke-width="3" stroke-linecap="round"/></g>`;
 return [svg(W,H,o),W,H];};

// ---------- BUSINESS: rosewood board, sandalwood squares with stained colour inlays, marquetry compass rose ----------
items.biz=()=>{const S=640,cn=86,n=9,e=(S-2*cn)/n;let o=frame(S,S,26,8,'rose');const I=10;
 const cols=['red','red','blue','blue','green','green','amber','amber','red','blue','green','amber'];let ci=0;
 const cell=(x,y,w,h,side,i)=>{let g=`<g filter="url(#sh)">${wood(x+2,y+2,w-4,h-4,7,'sandal',side%2===1)}</g><rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="7" fill="none" stroke="#2A2E38" stroke-opacity=".6" stroke-width="1.2"/>`;
  if(i===2||i===6)return g+token(x+w/2,y+h/2,Math.min(w,h)*.3);
  const k=cols[(ci++)%cols.length];const bw=side%2?10:w-12,bh=side%2?h-12:10;const bx=side===1?x+w-16:x+6,by=side===0?y+h-16:y+6;
  return g+`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="3" fill="${CS[k]}"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="3" fill="url(#shine)" opacity=".4"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="3" fill="none" stroke="url(#brass)" stroke-width=".9"/>`+pearlDot(x+w/2,y+h/2,2.4);};
 for(let i=0;i<n;i++){o+=cell(cn+i*e,I,e,cn-I,0,i)+cell(cn+i*e,S-cn,e,cn-I,2,i)+cell(I,cn+i*e,cn-I,e,3,i)+cell(S-cn,cn+i*e,cn-I,e,1,i);}
 [[I,I],[S-cn,I],[I,S-cn],[S-cn,S-cn]].forEach(([x,y],i)=>{o+=`<g filter="url(#sh)">${wood(x+2,y+2,cn-I-4,cn-I-4,10,['red','green','blue','amber'][i])}</g><rect x="${x+2}" y="${y+2}" width="${cn-I-4}" height="${cn-I-4}" rx="10" fill="none" stroke="url(#brass)" stroke-width="2"/>`+token(x+(cn-I)/2,y+(cn-I)/2,22);});
 const cx=S/2,cy=S/2+10;o+=`<circle cx="${cx}" cy="${cy}" r="150" fill="url(#warm)"/>`;
 o+=`<clipPath id="disk"><circle cx="${cx}" cy="${cy}" r="120"/></clipPath><g filter="url(#sh)"><g clip-path="url(#disk)">${wood(cx-120,cy-120,240,240,0,'walnut')}</g></g>`+ropeRing(cx,cy,118,8);
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2,L=i%4===0?104:i%2===0?78:52,w=i%4===0?18:12;
  const p=`M${cx} ${cy}L${cx+Math.cos(a+Math.PI/2)*w} ${cy+Math.sin(a+Math.PI/2)*w}L${cx+Math.cos(a)*L} ${cy+Math.sin(a)*L}Z`,p2=`M${cx} ${cy}L${cx+Math.cos(a-Math.PI/2)*w} ${cy+Math.sin(a-Math.PI/2)*w}L${cx+Math.cos(a)*L} ${cy+Math.sin(a)*L}Z`;
  o+=woodPath(p,i%4===0?'maple':'sandal')+woodPath(p2,i%4===0?'ebony':'rose');}
 o+=`<circle cx="${cx}" cy="${cy}" r="20" fill="url(#brass)"/>`+pearlDot(cx,cy,10);
 o+=bText(cx,cy-160,'BUSINESS',32,8);
 o+=die(cx-44,cy+170,46,P6,-8)+die(cx+44,cy+170,46,P3,10);
 return [svg(S,S,o),S,S];};

// ---------- APP THEME ----------
items.theme=()=>{const W=300,Hh=600;let b=`<rect width="${W}" height="${Hh}" rx="34" fill="#050508"/><clipPath id="scr"><rect x="8" y="8" width="${W-16}" height="${Hh-16}" rx="28"/></clipPath><g clip-path="url(#scr)">`;
 b+=wood(8,8,W-16,Hh-16,0,'walnut')+`<rect x="8" y="8" width="${W-16}" height="${Hh-16}" fill="#000" opacity=".3"/>`+wood(8,8,W-16,150,0,'rose')+`<rect x="8" y="156" width="${W-16}" height="2.6" fill="url(#brass)"/>`;
 b+=token(40,62,17)+bText(150,58,'HOUSIE',22,2)+bText(150,84,'TAMBOLA KING',14,1);
 b+=`<circle cx="262" cy="62" r="16" fill="url(#brass)"/><circle cx="262" cy="62" r="13.5" fill="#0A0A0E"/><text x="262" y="${62+13*.34}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="13" fill="#E6EBF2">R</text>`;
 b+=`<rect x="214" y="88" width="70" height="20" rx="10" fill="#050507" stroke="url(#brass)"/>${token(227,98,7)}<text x="253" y="${98+10*.34}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="10" fill="#E6EBF2">1.2K</text>`;
 const card=(x,y,w,h,k,t,icon,dark)=>`<g filter="url(#sh)">${wood(x,y,w,h,16,k)}</g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="none" stroke="url(#brass)" stroke-width="2"/><circle cx="${x+28}" cy="${y+38}" r="15" fill="${dark?'#E6EBF2':'#0A0A0E'}"/><text x="${x+28}" y="${y+38+17*.34}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="17" fill="${dark?'#0A0A0E':'#E6EBF2'}">${icon}</text><text x="${x+14}" y="${y+78}" font-family="${SANS}" font-weight="700" font-size="14" fill="${dark?'#FFFFFF':'#0A0A0E'}">${t}</text>`;
 b+=card(22,176,124,96,'sandal','Create Room','+',false)+card(154,176,124,96,'rose','Join Room','→',true);
 b+=`<text x="24" y="300" font-family="${SANS}" font-weight="700" font-size="14" fill="#E6EBF2">My rooms</text><rect x="24" y="308" width="40" height="2.5" rx="1" fill="url(#brass)"/>`;
 const room=(y,t,s,live)=>`<g filter="url(#sh)">${wood(22,y,256,62,14,'rose')}</g><rect x="22" y="${y}" width="256" height="62" rx="14" fill="none" stroke="url(#brass)" stroke-width="1.4"/>${token(54,y+31,19)}<text x="86" y="${y+26}" font-family="${SANS}" font-weight="700" font-size="13" fill="#FFFFFF">${t}</text><text x="86" y="${y+44}" font-family="${SANS}" font-size="10.5" fill="#AEB8C6">${s}</text>`+(live?`<rect x="222" y="${y+21}" width="44" height="20" rx="10" fill="url(#brass)"/><text x="244" y="${y+31+10*.34}" text-anchor="middle" font-family="${SANS}" font-weight="800" font-size="10" fill="#0A0A0E">LIVE</text>`:'');
 b+=room(322,'Diamond Night','8 players · Game 3',1)+room(394,'Family Night','5 players · Lobby',0)+room(466,'Kitty Party','12 players · Ended',0);
 b+=`<g filter="url(#sh)">${wood(22,540,256,40,12,'sandal')}</g><rect x="22" y="540" width="256" height="40" rx="12" fill="none" stroke="url(#brass)" stroke-width="1.4"/>${token(44,560,12)}<text x="64" y="${560+12*.34}" font-family="${SANS}" font-weight="700" font-size="12" fill="#0A0A0E">Daily bonus · 2 of 5</text><rect x="196" y="553" width="68" height="14" rx="7" fill="#0A0A0E" opacity=".3"/><rect x="196" y="553" width="27" height="14" rx="7" fill="#0A0A0E"/>`;
 return [svg(W,Hh,b+'</g>'),W,Hh];};

// ---------- PROFILE RING: rosewood ring with brass edges, abalone rosette band, pearl studs, carved scrolls + rosette crest ----------
items.ring=()=>{const W=300,Hh=330,c=[150,172],R=104;let b=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+28}" fill="url(#warm)"/>`;
 b+=`<mask id="rm"><circle cx="${c[0]}" cy="${c[1]}" r="${R+12}" fill="#fff"/><circle cx="${c[0]}" cy="${c[1]}" r="${R-10}" fill="#000"/></mask><g filter="url(#sh)"><g mask="url(#rm)">${wood(c[0]-R-12,c[1]-R-12,2*R+24,2*R+24,0,'rose')}</g></g>`;
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+12}" fill="none" stroke="url(#brass)" stroke-width="2.4"/><circle cx="${c[0]}" cy="${c[1]}" r="${R-10}" fill="none" stroke="url(#brass)" stroke-width="2.4"/>`+ropeRing(c[0],c[1],R+1,7);
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2+Math.PI/12;b+=pearlDot(c[0]+Math.cos(a)*(R+1),c[1]+Math.sin(a)*(R+1),3.4);}
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R-12}" fill="url(#ph)"/><circle cx="${c[0]}" cy="${c[1]-20}" r="27" fill="#6E7682"/><path d="M${c[0]-52} ${c[1]+66} Q${c[0]} ${c[1]-4} ${c[0]+52} ${c[1]+66}" fill="#6E7682"/>`;
 const top=c[1]-R-12;
 for(const m of [1,-1]){const d=`M${c[0]+m*20} ${top+8}C${c[0]+m*40} ${top-14} ${c[0]+m*70} ${top-6} ${c[0]+m*78} ${top+10}C${c[0]+m*70} ${top+4} ${c[0]+m*56} ${top+2} ${c[0]+m*48} ${top+10}C${c[0]+m*44} ${top+16} ${c[0]+m*34} ${top+18} ${c[0]+m*20} ${top+16}Z`;b+=`<g filter="url(#sh)">${woodPath(d,'sandal')}</g><path d="${d}" fill="none" stroke="url(#brass)" stroke-width="1.2"/>`+pearlDot(c[0]+m*74,top+8,2.6);}
 b+=token(c[0],top+6,26);
 const by=c[1]+R+12;b+=`<g filter="url(#sh)"><path d="M${c[0]-16} ${by-6}L${c[0]} ${by+12}L${c[0]+16} ${by-6}Z" fill="url(#brass)"/></g>`+pearlDot(c[0],by,4);
 return [svg(W,Hh,b),W,Hh];};

// ---------- NAME BADGE ----------
items.badge=()=>{const W=300,Hh=90;let b=`<g filter="url(#sh)">${wood(10,18,280,54,27,'rose')}</g><rect x="10" y="18" width="280" height="54" rx="27" fill="none" stroke="url(#brass)" stroke-width="2.4"/><rect x="15" y="23" width="270" height="44" rx="22" fill="none" stroke="url(#brass)" stroke-width=".8" opacity=".6"/>`;
 b+=token(45,45,19)+bText(166,45,'Dark Diamond',25,1)+pearlDot(270,45,3);
 return [svg(W,Hh,b),W,Hh];};

// ---------- WINNER CARD ----------
items.win=()=>{const W=420,Hh=640;let b=`<rect width="${W}" height="${Hh}" fill="#06060A"/><g filter="url(#sh)">${wood(30,70,360,520,26,'rose')}</g><rect x="30" y="70" width="360" height="520" rx="26" fill="none" stroke="url(#brass)" stroke-width="3"/>`+wood(44,84,332,492,16,'rose',true)+`<rect x="44" y="84" width="332" height="492" rx="16" fill="#000" opacity=".18"/>`+`<rect x="44" y="84" width="332" height="492" rx="16" fill="none" stroke="url(#brass)" stroke-width="1.4"/><rect x="44" y="84" width="332" height="492" rx="16" fill="url(#warm)"/>`;
 b+=`<clipPath id="wcl"><rect x="44" y="84" width="332" height="492" rx="16"/></clipPath><g clip-path="url(#wcl)">`;for(let i=0;i<16;i++){const a=i/16*Math.PI*2;b+=`<path d="M210 200 L${210+Math.cos(a)*300} ${200+Math.sin(a)*300} L${210+Math.cos(a+.09)*300} ${200+Math.sin(a+.09)*300}Z" fill="#E6F0FF" opacity=".07"/>`;}b+=`</g>`;
 b+=token(210,200,66);
 b+=bText(210,310,'CONGRATULATIONS!',28,1);
 b+=`<g filter="url(#sh)">${wood(64,340,292,74,16,'ebony')}</g><rect x="64" y="340" width="292" height="74" rx="16" fill="none" stroke="url(#brass)" stroke-width="1.6"/><circle cx="104" cy="377" r="24" fill="url(#brass)"/><circle cx="104" cy="377" r="21" fill="#0A0A0E"/><text x="104" y="${377+18*.34}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="18" fill="#E6EBF2">R</text><text x="140" y="368" font-family="${SANS}" font-weight="700" font-size="17" fill="#FFFFFF">Ravi</text><text x="140" y="392" font-family="${SANS}" font-size="12.5" fill="#B8C2D0">won ₹250 · on number 64</text>`;
 {const [s,tw]=ticket(true);const body=s.replace(/^<svg[^>]*>(<defs>[\s\S]*?<\/defs>)?/,'').replace(/<\/svg>$/,'');const w=316,sc=w/tw;b+=`<g transform="translate(${(W-w)/2} 430) scale(${sc})">${body}</g>`;}
 b+=`<g filter="url(#sh)"><path d="M110 60 L310 60 L326 78 L310 96 L110 96 L94 78Z" fill="url(#brass)"/></g>`+woodPath('M114 64 L306 64 L319 78 L306 92 L114 92 L101 78Z','ebony')+`<text x="212" y="${78+16*.34}" text-anchor="middle" font-family="${F}" font-weight="800" font-size="16" letter-spacing="3" fill="url(#brassT)">FULL HOUSIE</text>`;
 b+=`<circle cx="356" cy="114" r="16" fill="#050507" stroke="url(#brass)" stroke-width="1.5"/><path d="M350 108 L362 120 M362 108 L350 120" stroke="#E6EBF2" stroke-width="2.2" stroke-linecap="round"/>`;
 return [svg(W,Hh,b),W,Hh];};

// ---------- COLOUR RUSH: rosewood table, green-stained inlay, stained-wood colour cards with ivory ovals ----------
const back=(x,y,r)=>{const id='cb'+(tokN++);return `<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><clipPath id="${id}"><rect x="-38" y="-56" width="76" height="112" rx="9"/></clipPath><g clip-path="url(#${id})">${wood(-38,-56,76,112,0,'rose',true)}</g><rect x="-38" y="-56" width="76" height="112" rx="9" fill="none" stroke="url(#brass)" stroke-width="2"/><rect x="-31" y="-49" width="62" height="98" rx="6" fill="none" stroke="url(#brass)" stroke-width=".8" opacity=".7"/>${token(0,0,18)}</g>`;};
const face=(x,y,r,k,v)=>{const id='cf'+(tokN++);const wild=k==='w';
 let o=`<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)"><clipPath id="${id}"><rect x="-38" y="-56" width="76" height="112" rx="9"/></clipPath><g clip-path="url(#${id})">`;
 if(wild)o+=wood(-38,-56,38,56,0,'red',true,false)+wood(0,-56,38,56,0,'green',true,false)+wood(-38,0,38,56,0,'amber',true,false)+wood(0,0,38,56,0,'blue',true,false);else o+=wood(-38,-56,76,112,0,k,true,false);
 o+=`<rect x="-38" y="-56" width="76" height="112" fill="url(#coat)"/></g><rect x="-38" y="-56" width="76" height="112" rx="9" fill="none" stroke="url(#brass)" stroke-width="2"/>`;
 o+=`<ellipse rx="25" ry="33" transform="rotate(28)" fill="url(#ivory)"/><ellipse rx="25" ry="33" transform="rotate(28)" fill="url(#dome)" opacity=".5"/><ellipse rx="25" ry="33" transform="rotate(28)" fill="none" stroke="url(#brass)" stroke-width="1.6"/>`;
 const ink=wild?'#0A0A0E':CS[k];const fs=v.length>1?24:30;
 o+=`<text y="${fs*.34}" text-anchor="middle" font-family="${F}" font-weight="800" font-size="${fs}" fill="${ink}" stroke="#0A0A0E" stroke-width=".6" paint-order="stroke">${v}</text>`;
 o+=`<text x="-26" y="${-40+12*.34}" text-anchor="middle" font-family="${F}" font-weight="800" font-size="12" fill="#F2F5FA" stroke="#050507" stroke-width="1.6" paint-order="stroke">${v}</text>`;
 return o+'</g>';};
items.rush=()=>{const W=620,Hh=420;let b=frame(W,Hh,24,12,'walnut');
 b+=`<ellipse cx="300" cy="202" rx="262" ry="160" fill="#000" opacity=".4"/><clipPath id="tbl"><ellipse cx="300" cy="196" rx="262" ry="160"/></clipPath><g clip-path="url(#tbl)">${wood(38,36,524,320,0,'rose')}</g><ellipse cx="300" cy="196" rx="262" ry="160" fill="none" stroke="url(#brass)" stroke-width="3"/>`;
 b+=`<clipPath id="tb2"><ellipse cx="300" cy="196" rx="232" ry="132"/></clipPath><g clip-path="url(#tb2)">${wood(68,64,464,264,0,'walnut',false,false)}</g><ellipse cx="300" cy="196" rx="232" ry="132" fill="url(#warm)"/><ellipse cx="300" cy="196" rx="232" ry="132" fill="none" stroke="url(#brass)" stroke-width="2"/>`;
 for(let i=0;i<22;i++){const a=i/22*Math.PI*2;b+=pearlDot(300+Math.cos(a)*247,196+Math.sin(a)*146,3);}
 b+=bText(300,286,'COLOUR RUSH',15,5);
 b+=`<path d="M232 160 A78 60 0 0 1 368 160" stroke="url(#brass)" stroke-width="2.4" fill="none"/><path d="M362 150 l10 12 l-14 2z" fill="url(#brass)"/><path d="M368 232 A78 60 0 0 1 232 232" stroke="url(#brass)" stroke-width="2.4" fill="none"/><path d="M238 242 l-10 -12 l14 -2z" fill="url(#brass)"/>`;
 b+=back(140,190,-8)+back(146,186,-2)+back(152,182,4)+`<text x="148" y="262" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="12" fill="#E6EBF2">DRAW PILE</text>`;
 b+=face(290,196,-10,'green','4')+face(306,192,6,'red','7');
 [['blue','2',-24],['amber','5',-14],['green','9',-4],['red','+2',6],['w','W',16],['red','⇄',26]].forEach(([c,v,r],i)=>b+=face(446+i*21,330+Math.abs(i-2.5)*4,r,c,v));
 return [svg(W,Hh,b),W,Hh];};

// ---------- SHOW CARD BACK: rosewood with a marquetry star round the rosette ----------
items.show=()=>{const W=200,Hh=290;let b=`<g filter="url(#sh)">${wood(2,2,W-4,Hh-4,16,'rose',true)}</g><rect x="2" y="2" width="${W-4}" height="${Hh-4}" rx="16" fill="none" stroke="url(#brass)" stroke-width="3"/><rect x="12" y="12" width="${W-24}" height="${Hh-24}" rx="9" fill="none" stroke="url(#brass)" stroke-width="1"/>`;
 [[22,22],[178,22],[22,268],[178,268]].forEach(([x,y])=>b+=pearlDot(x,y,3.4));
 const cx=100,cy=130;for(let i=0;i<8;i++){const a=i/8*Math.PI*2-Math.PI/2,L=i%2?54:72,w=14;b+=woodPath(`M${cx} ${cy}L${cx+Math.cos(a+Math.PI/2)*w} ${cy+Math.sin(a+Math.PI/2)*w}L${cx+Math.cos(a)*L} ${cy+Math.sin(a)*L}Z`,i%2?'sandal':'maple')+woodPath(`M${cx} ${cy}L${cx+Math.cos(a-Math.PI/2)*w} ${cy+Math.sin(a-Math.PI/2)*w}L${cx+Math.cos(a)*L} ${cy+Math.sin(a)*L}Z`,i%2?'walnut':'ebony');}
 b+=token(cx,cy,30);
 b+=plate(100,236,116,28,'DIAMOND',13);
 return [svg(W,Hh,b),W,Hh];};

// ---------- FIND THE SPY: a sealed letter in an open rosewood writing box ----------
items.spy=()=>{const W=320,Hh=220;let b=frame(W,Hh,14,9,'walnut');
 b+=`<text x="160" y="${28+13*.34}" text-anchor="middle" font-family="${F}" font-style="italic" font-size="13" fill="#E6EBF2">from the vault</text>`;
 b+=`<g filter="url(#sh)">${wood(80,42,160,118,10,'rose')}</g><rect x="80" y="42" width="160" height="118" rx="10" fill="none" stroke="url(#brass)" stroke-width="2"/>`+wood(90,52,140,98,6,'ebony',false,false)+`<rect x="90" y="52" width="140" height="98" rx="6" fill="#000" opacity=".25"/>`;
 b+=`<g transform="rotate(-5 160 101)" filter="url(#sh)"><rect x="104" y="64" width="112" height="74" rx="3" fill="url(#paper)"/><path d="M104 64L160 104L216 64" fill="none" stroke="#C9B48C" stroke-width="1.2"/></g>`;
 b+=`<g filter="url(#sh)"><circle cx="160" cy="108" r="17" fill="#15151C"/></g><circle cx="160" cy="108" r="17" fill="url(#dome)"/><circle cx="160" cy="108" r="12" fill="none" stroke="#3A3E48" stroke-width="1.2"/>`+token(160,108,9.5);
 [[86,48],[234,48],[86,154],[234,154]].forEach(([x,y])=>b+=`<path d="M${x-5} ${y}h10M${x} ${y-5}v10" stroke="url(#brass)" stroke-width="2.2"/>`);
 b+=plate(160,187,172,28,'TOP SECRET',14);
 return [svg(W,Hh,b),W,Hh];};

// ===== PK07 v2: jet-black velvet with diamond sparkle (not steel), crystal Home Run board, gemstone Colour Rush cards
const GEM={red:'#C8102E',green:'#0E9F6E',blue:'#1D4ED8',amber:'#F59E0B'};
const mixc=(h,t,f)=>{const a=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),b=[1,3,5].map(i=>parseInt(t.slice(i,i+2),16));return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*f).toString(16).padStart(2,'0')).join('');};
const shade=(h,f)=>f>=0?mixc(h,'#ffffff',f):mixc(h,'#000000',-f);
let sd7=11;const rr=()=>{sd7=(sd7*16807)%2147483647;return sd7/2147483647;};
// scattered diamond sparkle: tiny 4-point stars, a few with prismatic fire
function sparkles(x,y,w,h,n,big=1){let o='';const fire=['#BFF3FF','#FFD9F7','#FFF4B8','#D9E4FF'];for(let i=0;i<n;i++){const px=x+rr()*w,py=y+rr()*h,s=(rr()<.12?2.4:1)*(.8+rr()*1.6)*big;const c=rr()<.3?fire[Math.floor(rr()*4)]:'#FFFFFF';
 if(s>2.2)o+=`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(s*1.6).toFixed(1)}" fill="${c}" opacity=".12"/>`;
 o+=`<path d="M${px} ${py-s*2}L${px+s*.3} ${py-s*.3}L${px+s*2} ${py}L${px+s*.3} ${py+s*.3}L${px} ${py+s*2}L${px-s*.3} ${py+s*.3}L${px-s*2} ${py}L${px-s*.3} ${py-s*.3}Z" fill="${c}" opacity="${(.45+rr()*.5).toFixed(2)}"/>`;}return o;}
// black velvet panel: deep black with a soft sheen, no steel streaks
const velvet=(x,y,w,h,rx)=>{const id='vv'+(tokN++);return `<radialGradient id="${id}" cx=".3" cy=".2" r="1"><stop offset="0" stop-color="#1C1A2A"/><stop offset=".55" stop-color="#08070E"/><stop offset="1" stop-color="#020204"/></radialGradient><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#${id})"/>`;};
// faceted crystal panel (low-poly cut glass) in any colour
function facet(x,y,w,h,rx,base,step=26,amp=.28){const id='fc'+(tokN++);let o=`<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/></clipPath><g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${base}"/>`;
 const nx=Math.ceil(w/step)+1,ny=Math.ceil(h/step)+1,P=[];for(let j=0;j<=ny;j++){P.push([]);for(let i=0;i<=nx;i++)P[j].push([x+i*step+(i&&i<nx?(rr()-.5)*step*.5:0),y+j*step+(j&&j<ny?(rr()-.5)*step*.5:0)]);}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=P[j][i],b=P[j][i+1],c=P[j+1][i],d=P[j+1][i+1];const t=(i+j)%2;
  [[a,b,t?d:c],[t?a:b,d,c]].forEach(T=>{const f=(rr()-.5)*2*amp+(1-(T[0][1]-y)/h)*.12;o+=`<path d="M${T.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')}Z" fill="${shade(base,f)}" stroke="${shade(base,.35)}" stroke-width=".5" stroke-opacity=".5"/>`;});}
 return o+`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#dome)" opacity=".35"/></g>`;}
// coloured brilliant-cut gem (top view) — pawns and card gems
function gem(x,y,r,base,num='',fs=0){const id='gm'+(tokN++);let o=`<g transform="translate(${x} ${y})"><ellipse cy="${r*.9}" rx="${r*.8}" ry="${r*.15}" fill="#000" opacity=".5"/>`;
 o+=`<radialGradient id="${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${shade(base,.55)}"/><stop offset=".6" stop-color="${base}"/><stop offset="1" stop-color="${shade(base,-.5)}"/></radialGradient>`;
 o+=`<circle r="${r}" fill="url(#brass)"/><circle r="${r*.88}" fill="url(#${id})"/>`;const R=r*.88,T=r*.5;
 for(let k=0;k<16;k++){const a1=k/16*Math.PI*2-Math.PI/16,a2=(k+1)/16*Math.PI*2-Math.PI/16,am=(a1+a2)/2;const f=[.45,-.35,.25,-.5,.55,-.2,.3,-.45][k%8];
  o+=`<path d="M${(Math.cos(a1)*R).toFixed(2)} ${(Math.sin(a1)*R).toFixed(2)}L${(Math.cos(a2)*R).toFixed(2)} ${(Math.sin(a2)*R).toFixed(2)}L${(Math.cos(am)*T).toFixed(2)} ${(Math.sin(am)*T).toFixed(2)}Z" fill="${shade(base,f)}" opacity=".9"/>`;}
 const oct=[...Array(8)].map((_,k)=>{const a=k/8*Math.PI*2+Math.PI/8;return (Math.cos(a)*T).toFixed(2)+' '+(Math.sin(a)*T).toFixed(2);}).join(' L');
 o+=`<path d="M${oct}Z" fill="${shade(base,.18)}" stroke="${shade(base,.6)}" stroke-width="${(r*.03).toFixed(2)}"/><path d="M${oct}Z" fill="url(#dome)" opacity=".5"/>`;
 if(num)o+=`<text y="${fs*.34}" text-anchor="middle" font-family="${F_}" font-weight="800" font-size="${fs}" fill="#fff" stroke="${shade(base,-.6)}" stroke-width="${fs*.09}" paint-order="stroke">${num}</text>`;
 o+=sparkle(-r*.42,-r*.4,r*.3,.95)+sparkle(r*.4,r*.25,r*.14,.7);
 return o+'</g>';}
const glowEdge=(x,y,w,h,rx,col,sw=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="${col}" stroke-width="${sw*3}" opacity=".22"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="${shade(col,.25)}" stroke-width="${sw}"/>`;
const vframe=(W,H,rx,b=12)=>`<g filter="url(#sh)">${velvet(2,2,W-4,H-4,rx)}</g><rect x="2.5" y="2.5" width="${W-5}" height="${H-5}" rx="${rx}" fill="none" stroke="url(#brass)" stroke-width="2"/>`+`<rect x="${2+b}" y="${2+b}" width="${W-4-2*b}" height="${H-4-2*b}" rx="${Math.max(rx-b,4)}" fill="none" stroke="url(#brass)" stroke-width="1" opacity=".7"/>`;

// ---------- APP THEME v2: black velvet + diamond sparkle; Create = white cut crystal, Join = black with a sapphire-ice glow
items.theme=()=>{sd7=21;const W=300,Hh=600;let b=`<rect width="${W}" height="${Hh}" rx="34" fill="#000"/><clipPath id="scr"><rect x="8" y="8" width="${W-16}" height="${Hh-16}" rx="28"/></clipPath><g clip-path="url(#scr)">`;
 b+=velvet(8,8,W-16,Hh-16,0)+sparkles(8,160,W-16,Hh-170,26,.8);
 b+=`<radialGradient id="hdg" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#2A2440"/><stop offset=".6" stop-color="#0A0912"/><stop offset="1" stop-color="#030306"/></radialGradient><rect x="8" y="8" width="${W-16}" height="150" fill="url(#hdg)"/>`+sparkles(8,10,W-16,140,34,1);
 b+=`<rect x="8" y="156" width="${W-16}" height="2" fill="url(#brass)"/>`+sparkles(20,150,W-40,14,8,1.2);
 b+=token(40,62,17)+bText(150,58,'HOUSIE',22,2)+bText(150,84,'TAMBOLA KING',14,1);
 b+=`<circle cx="262" cy="62" r="16" fill="url(#brass)"/><circle cx="262" cy="62" r="13.5" fill="#050507"/><text x="262" y="${62+13*.34}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="13" fill="#E6EBF2">R</text>`;
 b+=`<rect x="214" y="88" width="70" height="20" rx="10" fill="#050507" stroke="url(#brass)"/>${token(227,98,7)}<text x="253" y="${98+10*.34}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="10" fill="#E6EBF2">1.2K</text>`;
 b+=`<g filter="url(#sh)">${facet(22,176,124,96,16,'#E9EEF6',22,.22)}</g><rect x="22" y="176" width="124" height="96" rx="16" fill="none" stroke="#fff" stroke-width="1.6"/>`+sparkle(128,190,7,.95)+`<circle cx="50" cy="214" r="15" fill="#050507"/><text x="50" y="${214+17*.34}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="17" fill="#fff">+</text><text x="36" y="254" font-family="${SANS}" font-weight="800" font-size="14" fill="#0A0A10">Create Room</text>`;
 b+=`<g filter="url(#sh)">${velvet(154,176,124,96,16)}</g>`+sparkles(156,180,120,88,10,.8)+glowEdge(154,176,124,96,16,'#7FB2FF',1.6)+`<circle cx="182" cy="214" r="15" fill="#fff"/><text x="182" y="${214+17*.34}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="17" fill="#050507">→</text><text x="168" y="254" font-family="${SANS}" font-weight="800" font-size="14" fill="#fff">Join Room</text>`;
 b+=`<text x="24" y="300" font-family="${SANS}" font-weight="700" font-size="14" fill="#fff">My rooms</text><rect x="24" y="308" width="40" height="2.5" rx="1" fill="url(#brass)"/>`;
 const room=(y,t,s,live)=>`<g filter="url(#sh)">${velvet(22,y,256,62,14)}</g><rect x="22" y="${y}" width="256" height="62" rx="14" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.2"/>${token(54,y+31,19)}<text x="86" y="${y+26}" font-family="${SANS}" font-weight="700" font-size="13" fill="#fff">${t}</text><text x="86" y="${y+44}" font-family="${SANS}" font-size="10.5" fill="#A9B4C6">${s}</text>`+(live?`<rect x="222" y="${y+21}" width="44" height="20" rx="10" fill="#fff"/><text x="244" y="${y+31+10*.34}" text-anchor="middle" font-family="${SANS}" font-weight="800" font-size="10" fill="#050507">LIVE</text>`:'');
 b+=room(322,'Diamond Night','8 players · Game 3',1)+room(394,'Family Night','5 players · Lobby',0)+room(466,'Kitty Party','12 players · Ended',0);
 b+=`<g filter="url(#sh)">${facet(22,540,256,40,12,'#E9EEF6',20,.18)}</g><rect x="22" y="540" width="256" height="40" rx="12" fill="none" stroke="#fff" stroke-width="1.2"/>${token(44,560,12)}<text x="64" y="${560+12*.34}" font-family="${SANS}" font-weight="700" font-size="12" fill="#0A0A10">Daily bonus · 2 of 5</text><rect x="196" y="553" width="68" height="14" rx="7" fill="#0A0A10" opacity=".2"/><rect x="196" y="553" width="27" height="14" rx="7" fill="#0A0A10"/>`;
 return [svg(W,Hh,b+'</g>'),W,Hh];};

// ---------- HOME RUN v2: black velvet board, white cut-crystal path, faceted gem yards, gemstone pawns, black dice with diamond pips
function bdie(x,y,s,pts,rot){return `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse cy="${s/2+3}" rx="${s*.46}" ry="${s*.08}" fill="#000" opacity=".5"/>${velvet(-s/2,-s/2,s,s,s*.2)}<rect x="${-s/2}" y="${-s/2}" width="${s}" height="${s}" rx="${s*.2}" fill="url(#dome)" opacity=".35"/><rect x="${-s/2}" y="${-s/2}" width="${s}" height="${s}" rx="${s*.2}" fill="none" stroke="url(#brass)" stroke-width="1.6"/>`+pts.map(([a,b])=>`<circle cx="${(a-.5)*s}" cy="${(b-.5)*s}" r="${s*.09}" fill="url(#dia)"/>`+sparkle((a-.5)*s-s*.025,(b-.5)*s-s*.03,s*.05,.9)).join('')+'</g>';}
items.ludo=()=>{sd7=7;const S=600,c=S/15,pad=36,W=S+pad*2,H=S+pad*2+104;let o=vframe(W,H,26,14);
 o+=`<g transform="translate(${pad} ${pad})">`+velvet(-6,-6,S+12,S+12,14)+`<rect x="-6" y="-6" width="${S+12}" height="${S+12}" rx="14" fill="none" stroke="url(#brass)" stroke-width="2.4"/>`;
 const KEY=['red','green','blue','amber'];
 const yard=(gx,gy,k)=>{const X=gx*c,Y=gy*c,Z=6*c,col=GEM[k];let g=velvet(X+3,Y+3,Z-6,Z-6,16)+sparkles(X+6,Y+6,Z-12,Z-12,10,.7)+glowEdge(X+3,Y+3,Z-6,Z-6,16,col,2);
  g+=`<g filter="url(#sh)">${facet(X+c,Y+c,4*c,4*c,18,shade(col,-.35),24,.3)}</g><rect x="${X+c}" y="${Y+c}" width="${4*c}" height="${4*c}" rx="18" fill="none" stroke="${shade(col,.45)}" stroke-width="1.6"/>`;
  [[2,2],[4,2],[2,4],[4,4]].forEach(([a,b])=>{g+=`<circle cx="${X+a*c}" cy="${Y+b*c}" r="${c*.62}" fill="#050507" opacity=".55"/><circle cx="${X+a*c}" cy="${Y+b*c}" r="${c*.62}" fill="none" stroke="url(#brass)" stroke-width="1.4"/>`;});return g;};
 o+=yard(0,0,'red')+yard(9,0,'green')+yard(9,9,'blue')+yard(0,9,'amber');
 const home={};for(let i=1;i<6;i++){home[`7,${i}`]=0;home[`${i},7`]=1;home[`7,${14-i}`]=2;home[`${14-i},7`]=3;}
 const start={'6,1':0,'1,8':1,'8,13':2,'13,6':3},safe=new Set(['8,2','2,6','6,12','12,8']);
 for(let r=0;r<15;r++)for(let q=0;q<15;q++){const inArm=(r>=6&&r<=8)||(q>=6&&q<=8),inYard=(r<6||r>8)&&(q<6||q>8),ctr=r>=6&&r<=8&&q>=6&&q<=8;if(!inArm||inYard||ctr)continue;
  const k=`${r},${q}`,x=q*c,y=r*c;const ci=home[k]!==undefined?home[k]:start[k];
  const base=ci!==undefined?shade(GEM[KEY[ci]],-.1):'#E4E9F2';
  o+=facet(x+1.5,y+1.5,c-3,c-3,4,base,c/2.2,.2)+`<rect x="${x+1.5}" y="${y+1.5}" width="${c-3}" height="${c-3}" rx="4" fill="none" stroke="${ci!==undefined?shade(GEM[KEY[ci]],.45):'#FFFFFF'}" stroke-width="1"/>`;
  if(safe.has(k))o+=token(x+c/2,y+c/2,c*.34);
  if(start[k]!==undefined)o+=`<path d="M${x+c*.28} ${y+c/2}h${c*.44}m-${c*.16}-${c*.16}l${c*.16} ${c*.16}l-${c*.16} ${c*.16}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${[0,90,180,270][start[k]]} ${x+c/2} ${y+c/2})"/>`;}
 const a=6*c,b=9*c,m=7.5*c;
 [[`${a},${a} ${a},${b} ${m},${m}`,'red'],[`${a},${a} ${b},${a} ${m},${m}`,'green'],[`${b},${a} ${b},${b} ${m},${m}`,'blue'],[`${a},${b} ${b},${b} ${m},${m}`,'amber']].forEach(([p,k],i)=>{const pts=p.split(' ').map(v=>v.split(',').map(Number));const cx=(pts[0][0]+pts[1][0])/2,cy=(pts[0][1]+pts[1][1])/2;
  o+=`<path d="M${pts.map(v=>v.join(' ')).join('L')}Z" fill="${shade(GEM[k],-.15)}"/><path d="M${pts[0].join(' ')}L${m} ${m}L${cx} ${cy}Z" fill="${shade(GEM[k],.25)}" opacity=".7"/><path d="M${pts[1].join(' ')}L${m} ${m}L${cx} ${cy}Z" fill="${shade(GEM[k],-.45)}" opacity=".7"/>`;});
 o+=`<rect x="${a}" y="${a}" width="${3*c}" height="${3*c}" fill="none" stroke="url(#brass)" stroke-width="2"/>`+token(m,m,c*.95);
 const pw=(x,y,k)=>gem(x,y,c*.42,GEM[k]);
 o+=pw(2*c,2*c,'red')+pw(4*c,2*c,'red')+pw(11*c,2*c,'green')+pw(13*c,4*c,'green')+pw(11*c,13*c,'blue')+pw(13*c,13*c,'blue')+pw(2*c,11*c,'amber')+pw(4*c,13*c,'amber');
 o+=pw(3.5*c,6.5*c,'red')+pw(6.5*c,3.5*c,'green')+pw(12.5*c,8.5*c,'blue')+pw(7.5*c,12.5*c,'amber');
 o+=`</g>`;const ty=pad+S+58;
 o+=`<g filter="url(#sh)">${velvet(W/2-150,ty-40,300,80,40)}</g><rect x="${W/2-150}" y="${ty-40}" width="300" height="80" rx="40" fill="none" stroke="url(#brass)" stroke-width="2"/>`+sparkles(W/2-140,ty-34,280,68,10,.7)+bdie(W/2-55,ty,56,P6,-8)+bdie(W/2+55,ty,56,P3,9);
 return [svg(W,H,o),W,H];};

// ---------- COLOUR RUSH v2: black velvet table with a pavé rim; cards = black velvet with a big cut gemstone holding the number
const rback=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)">${velvet(-38,-56,76,112,9)}<rect x="-38" y="-56" width="76" height="112" rx="9" fill="none" stroke="url(#brass)" stroke-width="2"/>${sparkles(-34,-52,68,104,8,.6)}<rect x="-31" y="-49" width="62" height="98" rx="6" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>${token(0,0,19)}</g>`;
const rface=(x,y,r,k,v)=>{const wild=k==='w',col=wild?'#E9EEF6':GEM[k];let o=`<g transform="translate(${x} ${y}) rotate(${r})" filter="url(#sh)">`+velvet(-38,-56,76,112,9);
 if(wild){['red','green','blue','amber'].forEach((q,i)=>{o+=`<path d="M0 0L${[-38,38,38,-38][i]} ${[-56,-56,56,56][i]}L${[38,38,-38,-38][i]} ${[-56,56,56,-56][i]}Z" fill="${GEM[q]}" opacity=".28"/>`;});}
 else o+=`<rect x="-38" y="-56" width="76" height="112" rx="9" fill="${col}" opacity=".16"/>`;
 o+=glowEdge(-38,-56,76,112,9,wild?'#FFFFFF':col,2)+`<rect x="-32" y="-50" width="64" height="100" rx="6" fill="none" stroke="${wild?'#fff':shade(col,.4)}" stroke-opacity=".5" stroke-width=".8"/>`;
 o+=wild?token(0,2,26):gem(0,2,26,col,v,v.length>1?17:21);
 if(wild)o+=`<text y="${2+20*.34}" text-anchor="middle" font-family="${F_}" font-weight="800" font-size="20" fill="#0A0A10">W</text>`;
 const cc=wild?'#fff':shade(col,.35);
 o+=`<text x="-27" y="${-41+12*.34}" text-anchor="middle" font-family="${F_}" font-weight="800" font-size="12" fill="${cc}">${v}</text><text x="27" y="${41+12*.34}" text-anchor="middle" font-family="${F_}" font-weight="800" font-size="12" fill="${cc}" transform="rotate(180 27 41)">${v}</text>`;
 return o+'</g>';};
items.rush=()=>{sd7=33;const W=620,Hh=420;let b=vframe(W,Hh,24,12)+sparkles(10,10,W-20,Hh-20,30,.7);
 b+=`<ellipse cx="300" cy="202" rx="262" ry="160" fill="#000" opacity=".5"/>`+`<ellipse cx="300" cy="196" rx="262" ry="160" fill="#06060A"/>`;{const n=96;b+=`<ellipse cx="300" cy="196" rx="262" ry="160" fill="none" stroke="url(#brass)" stroke-width="2"/><ellipse cx="300" cy="196" rx="238" ry="148" fill="none" stroke="url(#brass)" stroke-width="1.6"/>`;for(let i=0;i<n;i++){const t=i/n*Math.PI*2,x=300+Math.cos(t)*250,y=196+Math.sin(t)*154;b+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="url(#dia)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6" fill="none" stroke="#8A929E" stroke-width=".6"/>`+(i%8===0?sparkle(x-1.5,y-1.5,4.5,.9):'');}}
 b+=`<clipPath id="tb2"><ellipse cx="300" cy="196" rx="238" ry="148"/></clipPath><g clip-path="url(#tb2)">${velvet(62,48,476,296,0)}${sparkles(62,48,476,296,40,.8)}</g><ellipse cx="300" cy="196" rx="238" ry="148" fill="url(#warm)" opacity=".7"/>`;
 b+=bText(300,292,'COLOUR RUSH',15,5);
 b+=`<path d="M232 160 A78 60 0 0 1 368 160" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none"/><path d="M362 150 l10 12 l-14 2z" fill="#fff"/><path d="M368 232 A78 60 0 0 1 232 232" stroke="#fff" stroke-opacity=".7" stroke-width="2" fill="none"/><path d="M238 242 l-10 -12 l14 -2z" fill="#fff"/>`;
 b+=rback(140,190,-8)+rback(146,186,-2)+rback(152,182,4)+`<text x="148" y="262" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="12" fill="#E6EBF2">DRAW PILE</text>`;
 b+=rface(290,196,-10,'green','4')+rface(306,192,6,'red','7');
 [['blue','2',-24],['amber','5',-14],['green','9',-4],['red','+2',6],['w','W',16],['red','⇄',26]].forEach(([c,v,r],i)=>b+=rface(446+i*21,330+Math.abs(i-2.5)*4,r,c,v));
 return [svg(W,Hh,b),W,Hh];};

// ===== PK07 v3: velvet + faceted-glass ticket, Business and Draw & Guess
const pave=(x,y,w,h,rx,step=9,r=2.6)=>{let o='';const per=2*(w+h-4*rx)+2*Math.PI*rx;const n=Math.floor(per/step);
 const at=d=>{const sw=w-2*rx,sh=h-2*rx,arc=Math.PI*rx/2;const segs=[[sw,'t'],[arc,'tr'],[sh,'r'],[arc,'br'],[sw,'b'],[arc,'bl'],[sh,'l'],[arc,'tl']];
  for(const [L,k] of segs){if(d<=L){const f=d/L;switch(k){case 't':return[x+rx+d,y];case 'r':return[x+w,y+rx+d];case 'b':return[x+w-rx-d,y+h];case 'l':return[x,y+h-rx-d];
   default:{const c={tr:[x+w-rx,y+rx,-90],br:[x+w-rx,y+h-rx,0],bl:[x+rx,y+h-rx,90],tl:[x+rx,y+rx,180]}[k];const a=(c[2]+f*90)*Math.PI/180;return[c[0]+Math.cos(a)*rx,c[1]+Math.sin(a)*rx];}}}d-=L;}return[x,y];};
 for(let i=0;i<n;i++){const [px,py]=at(i*per/n);o+=`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r}" fill="url(#dia)"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r}" fill="none" stroke="#7E8796" stroke-width=".5"/>`+(i%7===0?sparkle(px-r*.3,py-r*.3,r*1.1,.9):'');}return o;};
// ---------- HOUSIE TICKET v3: black velvet in a pavé diamond border, dark cut-glass cells, struck numbers on diamonds
function ticket(all=false){sd7=5;const rows=[[3,0,24,0,45,51,0,72,0],[0,15,0,33,0,58,64,0,88],[8,0,27,39,0,0,67,79,0]],st=all?{has:()=>true}:new Set([3,24,51,15,58,64,27,79]);
 const cw=56,x0=36,y0=44,W=x0*2+9*cw,H=y0+3*cw+32;
 let o=`<g filter="url(#sh)">${velvet(2,2,W-4,H-4,18)}</g><rect x="2" y="2" width="${W-4}" height="${H-4}" rx="18" fill="none" stroke="url(#brass)" stroke-width="2.4"/>`+pave(14,14,W-28,H-28,10,10,2.8)+sparkles(20,20,W-40,H-40,14,.6);
 rows.forEach((r,ri)=>r.forEach((n,ci)=>{const x=x0+ci*cw,y=y0+ri*cw;
  if(!n){o+=`<rect x="${x+3}" y="${y+3}" width="${cw-6}" height="${cw-6}" rx="8" fill="#000" opacity=".35"/>`+sparkle(x+cw/2,y+cw/2,2.4,.35);return;}
  o+=facet(x+3,y+3,cw-6,cw-6,8,'#1E1E2C',18,.32)+`<rect x="${x+3}" y="${y+3}" width="${cw-6}" height="${cw-6}" rx="8" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1"/>`;
  const cx=x+cw/2,cy=y+cw/2;
  if(st.has(n)){o+=token(cx,cy,22,n,16);return;}
  o+=`<text x="${cx}" y="${cy+24*.34}" text-anchor="middle" font-family="${F_}" font-weight="800" font-size="24" fill="url(#brassT)" stroke="#000" stroke-width="1.2" paint-order="stroke" style="font-variant-numeric:lining-nums">${n}</text>`;}));
 o+=token(W/2,14,13);
 return [svg(W,H,o),W,H];}

// ---------- BUSINESS v3: black velvet board, cut-glass squares with a glowing gem strip and a small gem, faceted gem corners, big diamond centre
items.biz=()=>{sd7=9;const S=640,cn=86,n=9,e=(S-2*cn)/n;let o=`<g filter="url(#sh)">${velvet(2,2,S-4,S-4,26)}</g><rect x="2" y="2" width="${S-4}" height="${S-4}" rx="26" fill="none" stroke="url(#brass)" stroke-width="2.4"/>`+sparkles(90,90,S-180,S-180,40,.8);const I=10;
 const cols=['red','red','blue','blue','green','green','amber','amber','red','blue','green','amber'];let ci=0;
 const cell=(x,y,w,h,side,i)=>{let g=facet(x+2,y+2,w-4,h-4,7,'#1C1C29',16,.3)+`<rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="7" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1"/>`;
  if(i===2||i===6)return g+token(x+w/2,y+h/2,Math.min(w,h)*.3);
  const k=cols[(ci++)%cols.length],col=GEM[k];const bw=side%2?7:w-12,bh=side%2?h-12:7;const bx=side===1?x+w-13:side===3?x+6:x+6,by=side===0?y+h-13:y+6;
  return g+`<rect x="${bx-2}" y="${by-2}" width="${bw+4}" height="${bh+4}" rx="5" fill="${col}" opacity=".3"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="3.5" fill="${col}"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="3.5" fill="url(#shine)" opacity=".5"/>`+gem(x+w/2+(side===1?-4:side===3?4:0),y+h/2+(side===0?-4:side===2?4:0),Math.min(w,h)*.2,col);};
 for(let i=0;i<n;i++){o+=cell(cn+i*e,I,e,cn-I,0,i)+cell(cn+i*e,S-cn,e,cn-I,2,i)+cell(I,cn+i*e,cn-I,e,3,i)+cell(S-cn,cn+i*e,cn-I,e,1,i);}
 [[I,I],[S-cn,I],[I,S-cn],[S-cn,S-cn]].forEach(([x,y],i)=>{const col=GEM[['red','green','blue','amber'][i]];o+=`<g filter="url(#sh)">${facet(x+2,y+2,cn-I-4,cn-I-4,10,shade(col,-.3),18,.3)}</g>`+glowEdge(x+2,y+2,cn-I-4,cn-I-4,10,col,1.6)+gem(x+(cn-I)/2,y+(cn-I)/2,22,col);});
 const cx=S/2,cy=S/2+6;o+=`<circle cx="${cx}" cy="${cy}" r="170" fill="url(#warm)"/>`+pave(cx-118,cy-118,236,236,118,11,3.4)+`<circle cx="${cx}" cy="${cy}" r="108" fill="none" stroke="url(#brass)" stroke-width="1.6"/>`;
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2-Math.PI/2;o+=`<path d="M${cx+Math.cos(a)*84} ${cy+Math.sin(a)*84}L${cx+Math.cos(a)*104} ${cy+Math.sin(a)*104}" stroke="#fff" stroke-opacity=".5" stroke-width="1.4"/>`;}
 o+=token(cx,cy,70)+bText(cx,cy-150,'BUSINESS',30,8);
 o+=bdie(cx-44,cy+160,44,P6,-8)+bdie(cx+44,cy+160,44,P3,10);
 return [svg(S,S,o),S,S];};

// ---------- DRAW & GUESS v3: velvet board, white paper held by small diamonds, pavé word plate, gem paint swatches + platinum tool buttons
items.draw=()=>{sd7=13;const W=560,H=660;let o=`<g filter="url(#sh)">${velvet(2,2,W-4,H-4,24)}</g><rect x="2" y="2" width="${W-4}" height="${H-4}" rx="24" fill="none" stroke="url(#brass)" stroke-width="2.4"/>`+sparkles(14,14,W-28,H-28,34,.7);
 o+=`<g filter="url(#sh)">${velvet(130,34,300,48,24)}</g><rect x="130" y="34" width="300" height="48" rx="24" fill="none" stroke="url(#brass)" stroke-width="1.6"/>`+pave(136,40,288,36,18,9,2.2);
 o+=`<text x="280" y="${52+9*.34}" text-anchor="middle" font-family="${SANS}" font-weight="600" font-size="9" letter-spacing="2" fill="#C9D2DE">5 LETTERS</text>`;
 for(let i=0;i<5;i++){const x=280-5*28/2+i*28+14;o+=`<path d="M${x-9} 67L${x-6} 64H${x+6}L${x+9} 67L${x+6} 70H${x-6}Z" fill="url(#dia)" stroke="#8A929E" stroke-width=".5"/>`;}
 o+=`<g filter="url(#sh)"><rect x="40" y="100" width="480" height="420" rx="10" fill="url(#paper)"/></g><rect x="40" y="100" width="480" height="420" rx="10" fill="none" stroke="url(#brass)" stroke-width="2"/>`;
 [[52,112],[508,112],[52,508],[508,508]].forEach(([x,y])=>o+=token(x,y,9));
 o+=`<g stroke="#20202C" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".85"><path d="M190 384V294L270 234L350 294V384Z"/><path d="M245 384V334H295V384"/><circle cx="420" cy="194" r="34"/><path d="M420 144V134M420 254V244M370 194H360M480 194H470M385 159L378 152M455 229L462 236M455 159L462 152M385 229L378 236"/></g><path d="M120 404Q280 390 440 404" stroke="#0E9F6E" stroke-width="3" fill="none" opacity=".8"/>`;
 o+=`<g filter="url(#sh)">${velvet(30,540,500,96,22)}</g><rect x="30" y="540" width="500" height="96" rx="22" fill="none" stroke="url(#brass)" stroke-width="1.8"/>`;
 const sw=[['#2A2A38','#111118'],['#C8102E'],['#1D4ED8'],['#0E9F6E'],['#F59E0B'],['#7C3AED']];
 sw.forEach(([c],i)=>{const x=66+i*48;o+=gem(x,588,17,c)+(i===1?`<circle cx="${x}" cy="588" r="22" fill="none" stroke="#fff" stroke-width="2"/>`:'');});
 const btn=(x,icon)=>`<g transform="translate(${x} 588)"><circle r="21" fill="#0A0A12"/><circle r="21" fill="url(#dome)" opacity=".35"/><circle r="21" fill="none" stroke="url(#brass)" stroke-width="1.8"/><g fill="none" stroke="#F2F5FA" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${icon}</g></g>`;
 o+=`<path d="M354 566V610" stroke="#fff" stroke-opacity=".2"/>`;
 o+=btn(386,'<path d="M-8 8L4 -4M2 -8L8 -2L-2 8L-8 8L-8 2Z"/>')+btn(436,'<path d="M-9 2L1 -8L9 0L-1 10H-6Z"/><path d="M-4 -3L4 5"/>')+btn(486,'<path d="M-7 -2A8 8 0 1 1 -4 6"/><path d="M-9 -8V-1H-2"/>');
 return [svg(W,H,o),W,H];};

// ===== PK07 v4: clean and elegant like the approved packs — black velvet, bright platinum frames, faint diamond lattice
const lattice=(x,y,w,h,step=46)=>{const id='lt'+(tokN++);let p='';for(let i=-h;i<w+h;i+=step)p+=`M${x+i} ${y}L${x+i+h} ${y+h}M${x+i+h} ${y}L${x+i} ${y+h}`;
 return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${id})"><path d="${p}" stroke="#C9D2DE" stroke-opacity=".07" stroke-width="1"/></g>`;};
const pframe=(W,H,rx,b=14)=>`<g filter="url(#sh)"><rect x="2" y="2" width="${W-4}" height="${H-4}" rx="${rx}" fill="url(#brass)"/></g><rect x="2.5" y="2.5" width="${W-5}" height="${H-5}" rx="${rx}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1"/>`
 +velvet(2+b,2+b,W-4-2*b,H-4-2*b,Math.max(rx-b,6))+`<rect x="${2+b}" y="${2+b}" width="${W-4-2*b}" height="${H-4-2*b}" rx="${Math.max(rx-b,6)}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="2"/>`
 +`<rect x="${2+b+8}" y="${2+b+8}" width="${W-4-2*b-16}" height="${H-4-2*b-16}" rx="${Math.max(rx-b-6,4)}" fill="none" stroke="url(#brass)" stroke-width="1" opacity=".75"/>`;
const cornerGems=(W,H,b,r=6)=>[[b+8,b+8],[W-b-8,b+8],[b+8,H-b-8],[W-b-8,H-b-8]].map(([x,y])=>token(x,y,r)).join('');

// ---------- HOUSIE TICKET v4
function ticket(all=false){sd7=5;const rows=[[3,0,24,0,45,51,0,72,0],[0,15,0,33,0,58,64,0,88],[8,0,27,39,0,0,67,79,0]],st=all?{has:()=>true}:new Set([3,24,51,15,58,64,27,79]);
 const cw=56,x0=36,y0=44,W=x0*2+9*cw,H=y0+3*cw+32;
 let o=pframe(W,H,18,8)+lattice(10,10,W-20,H-20)+`<radialGradient id="tglow" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#3A3A55" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><rect x="10" y="10" width="${W-20}" height="${H-20}" fill="url(#tglow)"/>`+sparkles(24,24,W-48,H-48,12,.55)+cornerGems(W,H,8,5);
 rows.forEach((r,ri)=>r.forEach((n,ci)=>{const cx=x0+ci*cw+cw/2,cy=y0+ri*cw+cw/2;
  if(!n){o+=`<path d="M${cx} ${cy-4}L${cx+3} ${cy}L${cx} ${cy+4}L${cx-3} ${cy}Z" fill="#C9D2DE" opacity=".4"/>`;return;}
  if(st.has(n)){o+=token(cx,cy,23,n,16);return;}
  o+=`<text x="${cx}" y="${cy+28*.34}" text-anchor="middle" font-family="${F_}" font-weight="800" font-size="28" fill="url(#brassT)" style="font-variant-numeric:lining-nums">${n}</text>`;}));
 o+=token(W/2,9,11);
 return [svg(W,H,o),W,H];}

// ---------- BUSINESS v4: velvet tiles with a soft top light and a glowing colour strip, gem corners, a big diamond with light rays in the middle
items.biz=()=>{sd7=9;const S=640,cn=86,n=9,e=(S-2*cn)/n;let o=pframe(S,S,26,8);const I=12;
 o+=`<radialGradient id="bzg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#4A4A6A" stop-opacity=".55"/><stop offset=".6" stop-color="#1A1A2A" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><rect x="${cn}" y="${cn}" width="${S-2*cn}" height="${S-2*cn}" fill="url(#bzg)"/>`+sparkles(cn+10,cn+10,S-2*cn-20,S-2*cn-20,46,.8);
 const cols=['red','red','blue','blue','green','green','amber','amber','red','blue','green','amber'];let ci=0;
 const tile=(x,y,w,h)=>`<linearGradient id="tl${tokN}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#262636"/><stop offset=".35" stop-color="#14141E"/><stop offset="1" stop-color="#0A0A10"/></linearGradient><rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="8" fill="url(#tl${tokN++})"/><rect x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" rx="8" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1"/>`;
 const cell=(x,y,w,h,side,i)=>{let g=tile(x,y,w,h);
  if(i===2||i===6)return g+token(x+w/2,y+h/2,Math.min(w,h)*.28);
  const col=GEM[cols[(ci++)%cols.length]];const bw=side%2?6:w-16,bh=side%2?h-16:6;const bx=side===1?x+w-12:side===3?x+6:x+8,by=side===0?y+h-12:side===2?y+6:y+8;
  return g+`<rect x="${bx-3}" y="${by-3}" width="${bw+6}" height="${bh+6}" rx="6" fill="${col}" opacity=".28"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="3" fill="${shade(col,.15)}"/>`+sparkle(x+w/2+(side===1?-4:side===3?4:0),y+h/2+(side===0?-4:side===2?4:0),5,.75);};
 for(let i=0;i<n;i++){o+=cell(cn+i*e,I,e,cn-I,0,i)+cell(cn+i*e,S-cn,e,cn-I,2,i)+cell(I,cn+i*e,cn-I,e,3,i)+cell(S-cn,cn+i*e,cn-I,e,1,i);}
 [[I,I],[S-cn,I],[I,S-cn],[S-cn,S-cn]].forEach(([x,y],i)=>{const col=GEM[['red','green','blue','amber'][i]];const id='cg'+(tokN++);o+=`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(col,.35)}"/><stop offset="1" stop-color="${shade(col,-.3)}"/></linearGradient><g filter="url(#sh)"><rect x="${x+2}" y="${y+2}" width="${cn-I-4}" height="${cn-I-4}" rx="12" fill="url(#${id})"/></g><rect x="${x+2}" y="${y+2}" width="${cn-I-4}" height="${cn-I-4}" rx="12" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/>`+token(x+(cn-I)/2,y+(cn-I)/2,22);});
 const cx=S/2,cy=S/2+8;
 o+=`<g opacity=".9">`;for(let i=0;i<16;i++){const a=i/16*Math.PI*2;o+=`<path d="M${cx} ${cy}L${cx+Math.cos(a-.05)*190} ${cy+Math.sin(a-.05)*190}L${cx+Math.cos(a+.05)*190} ${cy+Math.sin(a+.05)*190}Z" fill="#DCE8FF" opacity="${i%2?.05:.1}"/>`;}o+=`</g>`;
 o+=`<circle cx="${cx}" cy="${cy}" r="96" fill="url(#warm)"/>`+token(cx,cy,64)+sparkle(cx-30,cy-44,16,.95)+sparkle(cx+50,cy+30,9,.8);
 o+=`<text x="${cx+4}" y="${cy-138+30*.34}" text-anchor="middle" font-family="${F_}" font-weight="800" font-size="30" letter-spacing="8" fill="#fff" opacity=".35" filter="url(#tsh)">BUSINESS</text>`+bText(cx,cy-138,'BUSINESS',30,8);
 o+=bdie(cx-44,cy+150,44,P6,-8)+bdie(cx+44,cy+150,44,P3,10);
 return [svg(S,S,o),S,S];};

// ---------- DRAW & GUESS v4: platinum frame, round counter + timer, word plate, black velvet canvas with a glowing white sketch, gem colours + tools
items.draw=()=>{sd7=13;const W=560,H=660;let o=pframe(W,H,26,10)+sparkles(16,16,W-32,H-32,26,.6);
 o+=`<filter id="glw" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
 const ring=(x,t,arc)=>`<g transform="translate(${x} 62)"><circle r="28" fill="url(#brass)"/><circle r="25" fill="#07070C"/>`+(arc?`<circle r="21" fill="none" stroke="#fff" stroke-opacity=".15" stroke-width="3"/><circle r="21" fill="none" stroke="#BFE3FF" stroke-width="3" stroke-dasharray="${2*Math.PI*21*.7} 200" transform="rotate(-90)" stroke-linecap="round"/>`:'')+`<text y="${16*.34}" text-anchor="middle" font-family="${F_}" font-weight="800" font-size="16" fill="#fff">${t}</text></g>`;
 o+=ring(64,'1/3',0)+ring(W-64,'45',1);
 o+=`<g filter="url(#sh)"><rect x="118" y="38" width="324" height="48" rx="24" fill="url(#brass)"/></g><rect x="120.5" y="40.5" width="319" height="43" rx="21.5" fill="#07070C"/><text x="${280+6}" y="${62+22*.34}" text-anchor="middle" font-family="${F_}" font-weight="800" font-size="22" letter-spacing="12" fill="url(#brassT)">DIAM_ND</text>`;
 o+=`<g filter="url(#sh)"><rect x="36" y="106" width="488" height="420" rx="18" fill="url(#brass)"/></g>`+velvet(39,109,482,414,16)+sparkles(50,120,460,390,40,.7);
 o+=`<g filter="url(#glw)" fill="none" stroke="#F4F8FF" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"><path d="M200 250H360L414 304L280 466L146 304Z"/><path d="M146 304H414M200 250L236 304L280 466L324 304L360 250M236 304L280 250L324 304"/></g>`;
 o+=`<g filter="url(#glw)" fill="none" stroke="#9FD8FF" stroke-width="2.4" stroke-linecap="round"><path d="M128 218l12 12M432 210l-12 14M440 360l-14 -6"/></g>`+sparkle(408,238,12,.95)+sparkle(168,420,8,.8);
 o+=`<g filter="url(#sh)"><rect x="36" y="548" width="488" height="84" rx="42" fill="url(#brass)"/></g><rect x="38.5" y="550.5" width="483" height="79" rx="39.5" fill="#07070C"/>`;
 const sw=['#FFFFFF','#C8102E','#1D4ED8','#0E9F6E','#F59E0B','#7C3AED'];
 sw.forEach((c,i)=>{const x=78+i*40;const id='sw'+(tokN++);o+=`<radialGradient id="${id}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="${shade(c,.6)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${shade(c,-.4)}"/></radialGradient><circle cx="${x}" cy="590" r="14" fill="url(#${id})"/><circle cx="${x-4}" cy="585" r="3.5" fill="#fff" opacity=".6"/>`+(i===0?`<circle cx="${x}" cy="590" r="19" fill="none" stroke="#fff" stroke-width="2"/>`:'');});
 const btn=(x,icon,on)=>`<g transform="translate(${x} 590)"><circle r="23" fill="url(#brass)"/><circle r="20.5" fill="${on?'#E9EEF6':'#07070C'}"/><g fill="none" stroke="${on?'#07070C':'#F2F5FA'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${icon}</g></g>`;
 o+=btn(334,'<path d="M-8 8L4 -4M2 -8L8 -2L-2 8L-8 8L-8 2Z"/>',1)+btn(388,'<path d="M-8 -2L0 -10L8 -2L0 6Z"/><path d="M8 2Q10 6 8 8Q6 6 8 2Z"/>')+btn(442,'<path d="M-9 2L1 -8L9 0L-1 10H-6Z"/><path d="M-4 -3L4 5"/>')+btn(496,'<path d="M-7 -2A8 8 0 1 1 -4 6"/><path d="M-9 -8V-1H-2"/>');
 return [svg(W,H,o),W,H];};

// ---------- FIND THE SPY v4: the TOP SECRET plate with platinum ribbon flags
items.spy=()=>{sd7=17;const W=320,Hh=220;let b=pframe(W,Hh,18,8)+sparkles(14,48,W-28,Hh-62,16,.6);
 b+=`<text x="160" y="${30+13*.34}" text-anchor="middle" font-family="${F_}" font-style="italic" font-size="13" fill="#DCE1E9">from the vault</text>`;
 b+=`<g filter="url(#sh)"><rect x="80" y="44" width="160" height="112" rx="12" fill="url(#brass)"/></g>`+velvet(83,47,154,106,10);
 b+=`<g transform="rotate(-5 160 100)" filter="url(#sh)"><rect x="104" y="64" width="112" height="72" rx="3" fill="url(#paper)"/><path d="M104 64L160 102L216 64" fill="none" stroke="#9AA4B2" stroke-width="1.2"/></g>`;
 b+=`<g filter="url(#sh)"><circle cx="160" cy="106" r="17" fill="#15151C"/></g><circle cx="160" cy="106" r="17" fill="url(#dome)"/><circle cx="160" cy="106" r="12.5" fill="none" stroke="#3A3E48" stroke-width="1.2"/>`+token(160,106,9.5);
 const cx=160,cy=181,w=150,h=26,x0=cx-w/2,x1=cx+w/2,t=cy-h/2+4,bt=cy+h/2+2;
 b+=`<path d="M${x0+10} ${t}H${x0-18}L${x0-10} ${(t+bt)/2}L${x0-18} ${bt}H${x0+10}Z" fill="url(#brass)" stroke="#3A3E48" stroke-width=".8"/><path d="M${x0+10} ${bt}L${x0} ${bt+4}V${bt}Z" fill="#4A505C"/>`;
 b+=`<path d="M${x1-10} ${t}H${x1+18}L${x1+10} ${(t+bt)/2}L${x1+18} ${bt}H${x1-10}Z" fill="url(#brass)" stroke="#3A3E48" stroke-width=".8"/><path d="M${x1-10} ${bt}L${x1} ${bt+4}V${bt}Z" fill="#4A505C"/>`;
 b+=`<g filter="url(#sh)"><rect x="${x0}" y="${cy-h/2}" width="${w}" height="${h}" rx="8" fill="url(#brass)"/></g><rect x="${x0+2.5}" y="${cy-h/2+2.5}" width="${w-5}" height="${h-5}" rx="6" fill="#07070C"/><text x="${cx+2}" y="${cy+14*.34}" text-anchor="middle" font-family="${F_}" font-weight="800" font-size="13" letter-spacing="4" fill="url(#brassT)">TOP SECRET</text>`;
 return [svg(W,Hh,b),W,Hh];};

// ---------- HOME RUN v4: rich glossy gem colours, pearl-white path, velvet yards inside, platinum frame
const gemFill=(col)=>{const id='gf'+(tokN++);return [id,`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(col,.38)}"/><stop offset=".45" stop-color="${col}"/><stop offset="1" stop-color="${shade(col,-.42)}"/></linearGradient>`];};
items.ludo=()=>{sd7=7;const S=600,c=S/15,pad=30,W=S+pad*2,H=S+pad*2+104;let o=pframe(W,H,26,8);
 o+=`<g transform="translate(${pad} ${pad})">`+velvet(0,0,S,S,10)+sparkles(0,0,S,S,30,.8);
 const KEY=['red','green','blue','amber'];
 const yard=(gx,gy,k)=>{const X=gx*c,Y=gy*c,Z=6*c,[id,d]=gemFill(GEM[k]);let g=facet(X+2,Y+2,Z-4,Z-4,14,GEM[k],30,.32)+sparkles(X+8,Y+8,Z-16,Z-16,9,.9)+`<rect x="${X+2}" y="${Y+2}" width="${Z-4}" height="${(Z-4)*.45}" rx="14" fill="url(#shine)" opacity=".35"/><rect x="${X+2}" y="${Y+2}" width="${Z-4}" height="${Z-4}" rx="14" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/>`;
  g+=`<g filter="url(#sh)">${velvet(X+c,Y+c,4*c,4*c,16)}</g><rect x="${X+c}" y="${Y+c}" width="${4*c}" height="${4*c}" rx="16" fill="none" stroke="url(#brass)" stroke-width="2"/>`;
  [[2,2],[4,2],[2,4],[4,4]].forEach(([a,b])=>{g+=`<circle cx="${X+a*c}" cy="${Y+b*c}" r="${c*.6}" fill="${shade(GEM[k],-.55)}"/><circle cx="${X+a*c}" cy="${Y+b*c}" r="${c*.6}" fill="none" stroke="url(#brass)" stroke-width="1.6"/>`;});return g;};
 o+=yard(0,0,'red')+yard(9,0,'green')+yard(9,9,'blue')+yard(0,9,'amber');
 const home={};for(let i=1;i<6;i++){home[`7,${i}`]=0;home[`${i},7`]=1;home[`7,${14-i}`]=2;home[`${14-i},7`]=3;}
 const start={'6,1':0,'1,8':1,'8,13':2,'13,6':3},safe=new Set(['8,2','2,6','6,12','12,8']);
 o+=`<linearGradient id="prl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#EEF1F6"/><stop offset="1" stop-color="#CDD4DF"/></linearGradient>`;
 for(let r=0;r<15;r++)for(let q=0;q<15;q++){const inArm=(r>=6&&r<=8)||(q>=6&&q<=8),inYard=(r<6||r>8)&&(q<6||q>8),ctr=r>=6&&r<=8&&q>=6&&q<=8;if(!inArm||inYard||ctr)continue;
  const k=`${r},${q}`,x=q*c,y=r*c;const ci=home[k]!==undefined?home[k]:start[k];
  if(ci!==undefined){o+=facet(x+1.5,y+1.5,c-3,c-3,5,GEM[KEY[ci]],c/2.3,.3)+`<rect x="${x+1.5}" y="${y+1.5}" width="${c-3}" height="${c-3}" rx="5" fill="none" stroke="${shade(GEM[KEY[ci]],.55)}" stroke-width="1"/><rect x="${x+1.5}" y="${y+1.5}" width="${c-3}" height="${(c-3)*.45}" rx="5" fill="url(#shine)" opacity=".4"/>`;}
  else o+=facet(x+1.5,y+1.5,c-3,c-3,5,"#EEF2F8",c/2.3,.14)+`<rect x="${x+1.5}" y="${y+1.5}" width="${c-3}" height="${c-3}" rx="5" fill="none" stroke="#9AA4B2" stroke-opacity=".6" stroke-width=".8"/>`;
  if(safe.has(k))o+=token(x+c/2,y+c/2,c*.34);
  if(start[k]!==undefined)o+=`<path d="M${x+c*.28} ${y+c/2}h${c*.44}m-${c*.16}-${c*.16}l${c*.16} ${c*.16}l-${c*.16} ${c*.16}" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${[0,90,180,270][start[k]]} ${x+c/2} ${y+c/2})"/>`;}
 const a=6*c,b=9*c,m=7.5*c;
 [[`${a},${a} ${a},${b}`,'red'],[`${a},${a} ${b},${a}`,'green'],[`${b},${a} ${b},${b}`,'blue'],[`${a},${b} ${b},${b}`,'amber']].forEach(([p,k])=>{const [id,d]=gemFill(GEM[k]);const P=p.split(' ').map(v=>v.split(',').map(Number));const mx=(P[0][0]+P[1][0]+m)/3,my=(P[0][1]+P[1][1]+m)/3;o+=d+`<path d="M${P[0].join(' ')}L${P[1].join(' ')}L${m} ${m}Z" fill="url(#${id})"/><path d="M${P[0].join(' ')}L${mx} ${my}L${m} ${m}Z" fill="#fff" opacity=".18"/><path d="M${P[1].join(' ')}L${mx} ${my}L${m} ${m}Z" fill="#000" opacity=".18"/><path d="M${P[0].join(' ')}L${P[1].join(' ')}L${mx} ${my}Z" fill="#fff" opacity=".08"/><path d="M${P[0].join(' ')}L${P[1].join(' ')}L${m} ${m}Z" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1"/>`;});
 o+=token(m,m,c*.95);
 const pw=(x,y,k)=>gem(x,y,c*.44,GEM[k]);
 o+=pw(2*c,2*c,'red')+pw(4*c,2*c,'red')+pw(11*c,2*c,'green')+pw(13*c,4*c,'green')+pw(11*c,13*c,'blue')+pw(13*c,13*c,'blue')+pw(2*c,11*c,'amber')+pw(4*c,13*c,'amber');
 o+=pw(3.5*c,6.5*c,'red')+pw(6.5*c,3.5*c,'green')+pw(12.5*c,8.5*c,'blue')+pw(7.5*c,12.5*c,'amber');
 o+=`</g>`;const ty=pad+S+56;
 o+=`<g filter="url(#sh)"><rect x="${W/2-150}" y="${ty-40}" width="300" height="80" rx="40" fill="url(#brass)"/></g>`+velvet(W/2-147,ty-37,294,74,37)+bdie(W/2-55,ty,56,P6,-8)+bdie(W/2+55,ty,56,P3,9);
 return [svg(W,H,o),W,H];};

module.exports={items,ticket};
if(require.main===module){const only=process.argv.slice(2);
for(const [name,fn] of Object.entries(items)){if(only.length&&!only.includes(name))continue;tokN=0;const [s,w,h]=fn();const k=2;const W=w*k,Hh=h*k;const html=path.join(OUT,name+'.html');
 fs.writeFileSync(html,`<html><head><meta charset="utf-8"></head><body style="margin:0;background:transparent">${s.replace('<svg ','<svg style="width:'+W+'px;height:'+Hh+'px;display:block" ')}</body></html>`);
 execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--virtual-time-budget=10000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+W+','+Hh,'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');}
