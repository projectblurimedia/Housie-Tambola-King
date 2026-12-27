// Demo: a richer Ultra Hearts ring. Same frame as the approved Hearts ring, plus: pave diamonds on the outer band,
// eight ruby hearts set in gold bezels round the ring, a diamond halo round the crest heart, bigger layered
// filigree wings, a heart pendant with a diamond halo, and stronger light.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const src=fs.readFileSync(path.join(__dirname,'../rings/rings.cjs'),'utf8');
eval(src.slice(src.indexOf('const H='),src.indexOf('function ring(')).replace(/^const /gm,'var '));
const M={metal:['#FFF8D8','#F2C866','#A9741F','#FCE39A','#B9862C'],edge:'#5A3A0C',hi:'#FFF6D6',en:['#4A0210','#B80F33','#6E041C'],gem:['#FFC4D0','#FF3D64','#C40C34','#5E0314'],pearl:'#FBEFF2',pearlD:'#C9AAB2',glow:'#FF4D6D',seat:'#2E030C',rib:['#E8244C','#9A0A27']};
const W=300,Hh=340,c=[150,170],R=100;
let d=defs(M).replace('</defs>',`
<radialGradient id="dia" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#EAF4FF"/><stop offset=".8" stop-color="#9FB6CF"/><stop offset="1" stop-color="#5E7186"/></radialGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="glow2" cx=".5" cy=".5" r=".5"><stop offset=".6" stop-color="#FF2E5B" stop-opacity=".7"/><stop offset=".8" stop-color="#FFB347" stop-opacity=".18"/><stop offset="1" stop-color="#FF2E5B" stop-opacity="0"/></radialGradient>
</defs>`);
const dia=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#dia)" stroke="#6B4A14" stroke-width=".35"/><path d="M${x-r*.5} ${y-r*.15}L${x} ${y-r*.6}L${x+r*.5} ${y-r*.15}" stroke="#fff" stroke-width=".35" fill="none" opacity=".8"/>`;
const rubyHeart=(x,y,s)=>`<g filter="url(#sh)">${heart(x,y,s+5,'url(#m)','stroke="#5A3A0C" stroke-width=".5"')}</g>`+heart(x,y,s,'url(#gem)','stroke="#FFE7A8" stroke-width=".4"')+`<path d="M${x-s*.26} ${y-s*.18} Q${x-s*.22} ${y-s*.36} ${x-s*.04} ${y-s*.33}" stroke="#fff" stroke-width="${s*.07}" stroke-linecap="round" fill="none" opacity=".85"/>`;
function bigWing(cx,cy,m){const X=x=>cx+m*x;let s='';
 // back feather layer
 s+=`<path d="M${X(18)} ${cy+6} C${X(44)} ${cy-24} ${X(80)} ${cy-18} ${X(92)} ${cy+6} C${X(80)} ${cy-2} ${X(66)} ${cy+2} ${X(58)} ${cy+12} C${X(50)} ${cy+2} ${X(34)} ${cy+6} ${X(18)} ${cy+16}Z" fill="url(#mr)" stroke="${M.edge}" stroke-width=".8" opacity=".95" filter="url(#sh)"/>`;
 for(let i=0;i<4;i++){const t=0.25+i*0.18;s+=`<path d="M${X(26+i*16)} ${cy+8-i*2} q${m*6} ${-8} ${m*12} ${-10}" stroke="${M.hi}" stroke-width="1" fill="none" opacity=".7"/>`;}
 s+=wing(cx,cy,m,M,(x,y,z)=>rubyHeart(x,y,z+1));
 s+=dia(X(92),cy+6,2.6)+dia(X(58),cy+14,2);
 return s;}
let b=d;
b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+34}" fill="url(#glow2)"/>`;
// outer band with pave diamonds
b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+15}" fill="url(#m)" filter="url(#sh)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R+15}" fill="none" stroke="${M.edge}" stroke-width="1.2"/>`;
for(let i=0;i<64;i++){const a=i/64*Math.PI*2-Math.PI/2;if(Math.abs(a+Math.PI/2)<0.42||Math.abs(a-Math.PI/2)<0.32)continue;const [x,y]=P(a,R+11.5,c);b+=dia(x,y,1.55);}
b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+8}" fill="none" stroke="${M.edge}" stroke-width=".8"/>`;
// enamel band with gold hearts
b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+7.5}" fill="url(#en)"/>`;
for(let i=0;i<24;i++){const a=i/24*Math.PI*2-Math.PI/2;if(i%3===0)continue;const [x,y]=P(a,R+1,c);b+=`<g transform="rotate(${a*180/Math.PI+90} ${x} ${y})">${heart(x,y,7.5,'url(#m)','stroke="#FFF4D0" stroke-width=".35"')}</g>`;}
// eight ruby hearts in gold bezels (every third slot), the top one is under the crest
for(let i=0;i<24;i+=3){if(i===0)continue;const a=i/24*Math.PI*2-Math.PI/2;const [x,y]=P(a,R+1,c);b+=`<g transform="rotate(${a*180/Math.PI+90} ${x} ${y})">${rubyHeart(x,y,11)}</g>`;}
// inner rope + rim
b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R-7}" fill="url(#mr)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R-7}" fill="none" stroke="${M.hi}" stroke-width="1.3" stroke-dasharray="3 2.2" opacity=".8"/><circle cx="${c[0]}" cy="${c[1]}" r="${R-12}" fill="${M.edge}"/>`;
b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R-13}" fill="url(#ph)"/><circle cx="${c[0]}" cy="${c[1]-20}" r="26" fill="#8A7280"/><path d="M${c[0]-50} ${c[1]+64} Q${c[0]} ${c[1]-4} ${c[0]+50} ${c[1]+64}" fill="#8A7280"/>`;
// glass sheen sweeping across the band

// side pearls with diamond caps
[0.25,0.75].forEach(q=>{const [x,y]=P(q*Math.PI*2-Math.PI/2,R+15,c);b+=`<circle cx="${x}" cy="${y}" r="7.5" fill="url(#pearl)" stroke="${M.edge}" stroke-width=".6" filter="url(#sh)"/>`+dia(x,y-10,2.4)+dia(x,y+10,2.4);});
// crest
const top=c[1]-R-20;
b+=bigWing(c[0],top+6,1)+bigWing(c[0],top+6,-1);
b+=`<g filter="url(#sh)">${heart(c[0],top,64,'url(#m)','stroke="#5A3A0C" stroke-width=".8"')}</g>`;
for(let i=0;i<16;i++){const t=i/16*Math.PI*2;const x=c[0]+16*Math.pow(Math.sin(t),3)*1.55,y=top+1.4-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*1.55;b+=dia(x,y+1.5,2);}
b+=heart(c[0],top,40,'url(#gem)','stroke="#FFE7A8" stroke-width=".7"')+`<path d="M${c[0]-11} ${top-8} Q${c[0]-10} ${top-16} ${c[0]-2} ${top-15}" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".85"/><path d="M${c[0]} ${top-5} L${c[0]-9} ${top+4} M${c[0]} ${top-5} L${c[0]+9} ${top+4} M${c[0]} ${top-5} V${top+11}" stroke="#fff" stroke-width=".7" opacity=".35"/>`;
// bottom: wings + heart pendant with diamond halo
const x=c[0],y=c[1]+R+15,k=.78;
b+=`<g transform="translate(${x} ${y}) scale(${k} ${-k}) translate(${-x} ${-y})">`+wing(x,y,1,M,()=>'')+wing(x,y,-1,M,()=>'')+'</g>';
for(const m of [1,-1])b+=rubyHeart(x+m*36,y+1,9);
b+=`<path d="M${x} ${y-2} V${y+8}" stroke="url(#m)" stroke-width="2.4"/>`;
b+=`<g filter="url(#sh)">${heart(x,y+20,36,'url(#m)','stroke="#5A3A0C" stroke-width=".7"')}</g>`;
for(let i=0;i<12;i++){const t=i/12*Math.PI*2;const xx=x+16*Math.pow(Math.sin(t),3)*.86,yy=y+21-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))*.86;b+=dia(xx,yy+1,1.5);}
b+=heart(x,y+20,22,'url(#gem)','stroke="#FFE7A8" stroke-width=".5"')+`<path d="M${x-6} ${y+15} Q${x-5.5} ${y+10.5} ${x-1} ${y+11}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".85"/>`;
b+=`<ellipse cx="${x}" cy="${y+42}" rx="4" ry="5" fill="url(#pearl)" stroke="#5A3A0C" stroke-width=".5" filter="url(#sh)"/><path d="M${x} ${y+32} V${y+37}" stroke="url(#m)" stroke-width="1.6"/>`;
// sparkles
b+=glint(c[0]+18,top-22,8)+glint(c[0]+84,c[1]-66,6)+glint(c[0]-90,c[1]+44,5.5)+glint(c[0]+76,c[1]+80,4.5)+glint(c[0]-70,c[1]-84,4)+glint(c[0]+102,c[1]+8,3.5);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}" width="${W*3}" height="${Hh*3}">${b}</svg>`;
fs.writeFileSync('heart2.html',`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(__dirname,'heart2.png'),'--window-size=900,1020','file:///'+path.join(__dirname,'heart2.html').split(path.sep).join('/')],{stdio:'ignore'});
fs.writeFileSync('cmp.html',`<html><body style="margin:0;background:#140B1E;display:flex;gap:20px;padding:16px;font:14px sans-serif;color:#fff;align-items:flex-end"><div style="text-align:center"><img src="../rings/pk01ring.png" width="380"><br>Now</div><div style="text-align:center"><img src="heart2.png" width="420"><br>New demo</div></body></html>`);
execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--screenshot='+path.join(__dirname,'cmp.png'),'--window-size=880,520','file:///'+path.join(__dirname,'cmp.html').split(path.sep).join('/')],{stdio:'ignore'});
console.log('ok');
