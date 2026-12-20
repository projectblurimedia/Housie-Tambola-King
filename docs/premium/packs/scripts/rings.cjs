// Two premium profile rings: PK01 Hearts (ruby + yellow gold) and PK02 Kisses (pink enamel + rose gold).
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const H='M0,7 C-1.2,6 -10,0.5 -10,-4.6 C-10,-8.6 -6.4,-10.6 -3.4,-9.9 C-1.8,-9.5 -0.6,-8.4 0,-7.3 C0.6,-8.4 1.8,-9.5 3.4,-9.9 C6.4,-10.6 10,-8.6 10,-4.6 C10,0.5 1.2,6 0,7Z';
const LIPS='M-11 0C-8-3.5-5-6-2.5-5C-1.2-4.6-.4-4 0-3.4C.4-4 1.2-4.6 2.5-5C5-6 8-3.5 11 0C7.6 5.6 3.8 7.4 0 7.4C-3.8 7.4-7.6 5.6-11 0Z';
const heart=(x,y,s,fill,ex='')=>`<path d="${H}" transform="translate(${x} ${y+s*0.1}) scale(${s/20})" fill="${fill}" ${ex}/>`;
const lips=(x,y,s,fill,ex='')=>`<g transform="translate(${x} ${y}) scale(${s/22})"><path d="${LIPS}" fill="${fill}" ${ex}/><path d="M-11 0C-7-.6-3-1 0-.2C3-1 7-.6 11 0" stroke="#5A0A2A" stroke-width=".9" fill="none" opacity=".7"/><path d="M-6 -3.2Q-3 -4.6 -1 -3.6" stroke="#fff" stroke-width="1.1" stroke-linecap="round" fill="none" opacity=".7"/><path d="M-5 3.6Q0 5.6 5 3.6" stroke="#fff" stroke-width="1.2" stroke-linecap="round" fill="none" opacity=".45"/></g>`;
const glint=(x,y,r,c='#fff')=>`<path d="M${x} ${y-r}Q${x+r*.16} ${y-r*.16} ${x+r} ${y}Q${x+r*.16} ${y+r*.16} ${x} ${y+r}Q${x-r*.16} ${y+r*.16} ${x-r} ${y}Q${x-r*.16} ${y-r*.16} ${x} ${y-r}Z" fill="${c}"/>`;
const P=(a,r,c)=>[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r];
function defs(M){return `<defs>
<linearGradient id="m" x1="0" y1="0" x2="1" y2="1">${M.metal.map((c,i,a)=>`<stop offset="${i/(a.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>
<linearGradient id="mr" x1="1" y1="0" x2="0" y2="1">${M.metal.map((c,i,a)=>`<stop offset="${i/(a.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>
<radialGradient id="en" cx=".5" cy=".5" r=".5"><stop offset=".78" stop-color="${M.en[2]}"/><stop offset=".88" stop-color="${M.en[1]}"/><stop offset="1" stop-color="${M.en[0]}"/></radialGradient>
<radialGradient id="gem" cx=".36" cy=".28" r=".85">${M.gem.map((c,i,a)=>`<stop offset="${i/(a.length-1)}" stop-color="${c}"/>`).join('')}</radialGradient>
<radialGradient id="pearl" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="${M.pearl}"/><stop offset="1" stop-color="${M.pearlD}"/></radialGradient>
<radialGradient id="ph" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#E9D6DE"/><stop offset="1" stop-color="#9E8792"/></radialGradient>
<linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="${M.shine||'#fff'}"/><stop offset="1" stop-color="${M.shineD||'#ddd'}"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="${M.glow}" stop-opacity=".55"/><stop offset="1" stop-color="${M.glow}" stop-opacity="0"/></radialGradient>
<linearGradient id="rib" x1="0" y1="0" x2="0" y2="1">${M.rib.map((c,i,a)=>`<stop offset="${i/(a.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="2.2" flood-color="#000" flood-opacity=".55"/></filter>
</defs>`;}
// filigree wing: a gold scroll sweeping out from the crest, with curls (m = 1 right, -1 left)
function wing(cx,cy,m,M,sym){const X=x=>cx+m*x;let s='';
 const outer=`M${X(14)} ${cy+2} C${X(34)} ${cy-14} ${X(58)} ${cy-10} ${X(70)} ${cy+8} C${X(62)} ${cy+2} ${X(50)} ${cy+2} ${X(44)} ${cy+10} C${X(38)} ${cy+2} ${X(26)} ${cy+4} ${X(14)} ${cy+12}Z`;
 s+=`<path d="${outer}" fill="url(#m)" stroke="${M.edge}" stroke-width=".9" filter="url(#sh)"/>`;
 s+=`<path d="M${X(20)} ${cy+3} C${X(36)} ${cy-8} ${X(54)} ${cy-6} ${X(64)} ${cy+5}" stroke="${M.hi}" stroke-width="1.3" fill="none" opacity=".8"/>`;
 // curls
 s+=`<path d="M${X(70)} ${cy+8} c${m*6} ${4} ${m*4} ${12} ${-m*2} ${11} c${-m*4} 0 ${-m*4} ${-6} 0 ${-6}" stroke="url(#m)" stroke-width="3" fill="none" stroke-linecap="round"/>`;
 s+=`<path d="M${X(44)} ${cy+10} c${m*2} ${6} ${-m*3} ${10} ${-m*6} ${7}" stroke="url(#m)" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
 s+=sym(X(46),cy+0.5,9)+`<circle cx="${X(72)}" cy="${cy+16}" r="2.6" fill="url(#pearl)"/>`;
 return s;}
function ring(M){const W=300,Hh=336,c=[150,168];const R=104;let b=defs(M);
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+26}" fill="url(#glow)"/>`;
 // outer polished band
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+12}" fill="url(#m)" filter="url(#sh)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R+12}" fill="none" stroke="${M.edge}" stroke-width="1.2"/>`;
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+9.5}" fill="none" stroke="${M.hi}" stroke-width="1.4" stroke-dasharray="0 6.2" stroke-linecap="round"/>`;
 // enamel band
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R+5}" fill="url(#en)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R+5}" fill="none" stroke="${M.edge}" stroke-width=".8"/>`;
 const n=20;for(let i=0;i<n;i++){const a=i/n*Math.PI*2-Math.PI/2;if(Math.abs(a+Math.PI/2)<0.35)continue;const [x,y]=P(a,R-1.5,c);b+=`<g transform="rotate(${a*180/Math.PI+90} ${x} ${y})">${M.band(x,y)}</g>`;}
 // inner rope of metal
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R-9}" fill="url(#mr)"/><circle cx="${c[0]}" cy="${c[1]}" r="${R-9}" fill="none" stroke="${M.hi}" stroke-width="1.2" stroke-dasharray="3 2.2" opacity=".75"/><circle cx="${c[0]}" cy="${c[1]}" r="${R-14}" fill="${M.edge}"/>`;
 // photo placeholder
 b+=`<circle cx="${c[0]}" cy="${c[1]}" r="${R-15}" fill="url(#ph)"/><circle cx="${c[0]}" cy="${c[1]-20}" r="27" fill="#8A7280"/><path d="M${c[0]-52} ${c[1]+66} Q${c[0]} ${c[1]-4} ${c[0]+52} ${c[1]+66}" fill="#8A7280"/>`;
 b+=`<path d="M${c[0]-R+6} ${c[1]} A${R-6} ${R-6} 0 0 1 ${c[0]-R*0.3} ${c[1]-R+12}" stroke="#fff" stroke-width="3" opacity=".25" fill="none" stroke-linecap="round"/>`;
 // pearls at the four quarters
 [0.25,0.75].forEach(q=>{const [x,y]=P(q*Math.PI*2-Math.PI/2,R+12,c);b+=`<circle cx="${x}" cy="${y}" r="6.5" fill="url(#pearl)" stroke="${M.edge}" stroke-width=".6" filter="url(#sh)"/>`;});
 // crest: wings + bezel + main symbol
 const top=c[1]-R-14;
 b+=wing(c[0],top+4,1,M,M.small)+wing(c[0],top+4,-1,M,M.small);
 b+=`<g filter="url(#sh)"><circle cx="${c[0]}" cy="${top}" r="27" fill="url(#m)"/></g><circle cx="${c[0]}" cy="${top}" r="27" fill="none" stroke="${M.edge}" stroke-width="1"/><circle cx="${c[0]}" cy="${top}" r="24" fill="none" stroke="${M.hi}" stroke-width="1.3" stroke-dasharray="0 4.6" stroke-linecap="round"/><circle cx="${c[0]}" cy="${top}" r="21" fill="${M.seat}"/>`;
 b+=M.main(c[0],top);
 // bottom: a small bow / pendant
 b+=M.bottom(c[0],c[1]+R+12);
 b+=glint(c[0]+14,top-14,7)+glint(c[0]+78,c[1]-62,6)+glint(c[0]-84,c[1]+50,5)+glint(c[0]+70,c[1]+78,4);
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}" width="${W*2}" height="${Hh*2}">${b}</svg>`;}
const PK01={metal:['#FFF6CF','#E9BE5C','#9A6B1E','#F6DA8E','#B07E2A'],edge:'#5A3A0C',hi:'#FFF4D0',en:['#5E0416','#B0102F','#7A0620'],gem:['#FFB0C0','#FF3D64','#C40C34','#6A0418'],pearl:'#FBEFF2',pearlD:'#C9AAB2',glow:'#FF4D6D',seat:'#3A0410',rib:['#E8244C','#9A0A27'],
 band:(x,y)=>heart(x,y,8,'url(#m)','stroke="#FFF4D0" stroke-width=".4"')+`<circle cx="${x-1.6}" cy="${y-1.6}" r=".9" fill="#fff" opacity=".85"/>`,
 small:(x,y,s)=>heart(x,y,s,'url(#gem)','stroke="#5A3A0C" stroke-width=".4"'),
 main:(x,y)=>heart(x,y,34,'url(#gem)','stroke="#FFE7A8" stroke-width=".7"')+`<path d="M${x-9} ${y-7} Q${x-8} ${y-13} ${x-2} ${y-12}" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".8"/><path d="M${x} ${y-4} L${x-7} ${y+3} M${x} ${y-4} L${x+7} ${y+3} M${x} ${y-4} V${y+9}" stroke="#fff" stroke-width=".7" opacity=".35"/>`,
 bottom:(x,y)=>{let o='';
  // the top crest's filigree wings, smaller and turned upside down so they hug the bottom of the ring
  const k=.74;o+=`<g transform="translate(${x} ${y}) scale(${k} ${-k}) translate(${-x} ${-y})">`+wing(x,y,1,PK01,()=>'')+wing(x,y,-1,PK01,()=>'')+'</g>';
  for(const m of [1,-1])o+=heart(x+m*34,y+1,9,'url(#gem)','stroke="#5A3A0C" stroke-width=".4"');
  // ruby heart in a round gold bezel
  o+=`<g filter="url(#sh)"><circle cx="${x}" cy="${y+4}" r="15" fill="url(#m)"/></g><circle cx="${x}" cy="${y+4}" r="15" fill="none" stroke="#5A3A0C" stroke-width=".8"/><circle cx="${x}" cy="${y+4}" r="12.6" fill="none" stroke="#FFF4D0" stroke-width="1" stroke-dasharray="0 3.6" stroke-linecap="round"/><circle cx="${x}" cy="${y+4}" r="10.6" fill="#3A0410"/>`+heart(x,y+4,19,'url(#gem)','stroke="#FFE7A8" stroke-width=".5"')+`<path d="M${x-5} ${y-1} Q${x-4.5} ${y-4.5} ${x-1} ${y-4}" stroke="#fff" stroke-width="1.4" stroke-linecap="round" fill="none" opacity=".8"/>`;
  // pearl drop
  o+=`<circle cx="${x}" cy="${y+21}" r="2.2" fill="url(#m)"/><ellipse cx="${x}" cy="${y+27}" rx="4" ry="5" fill="url(#pearl)" stroke="#5A3A0C" stroke-width=".5" filter="url(#sh)"/>`;
  return o;}};
const PK02={metal:['#FFF1EC','#F2B9A8','#B06E62','#FBD3C6','#C27E71'],edge:'#5C2630',hi:'#FFF6F2',en:['#6A0A3A','#E3367A','#A3145A'],gem:['#FFC2D8','#FF5C9A','#E0105A','#7A0636'],pearl:'#FFF2F6',pearlD:'#D9AEBE',glow:'#FF5C9A',seat:'#FFD9E6',rib:['#FF8AB8','#D81B60','#8E0A44'],
 shine:'#FFD3E4',shineD:'#F28AB4',band:(x,y)=>lips(x,y,10,'url(#shine)','stroke="#fff" stroke-width=".5"'),
 small:(x,y,s)=>lips(x,y,s*1.25,'url(#gem)'),
 main:(x,y)=>`<circle cx="${x}" cy="${y}" r="21" fill="url(#en)" opacity=".0"/>`+lips(x,y+1,38,'url(#gem)','stroke="#fff" stroke-width=".5"'),
 bottom:(x,y)=>{const s=`<g filter="url(#sh)"><path d="M${x} ${y+2} C${x-10} ${y-10} ${x-30} ${y-6} ${x-28} ${y+6} C${x-26} ${y+16} ${x-10} ${y+10} ${x} ${y+2}Z" fill="url(#rib)"/><path d="M${x} ${y+2} C${x+10} ${y-10} ${x+30} ${y-6} ${x+28} ${y+6} C${x+26} ${y+16} ${x+10} ${y+10} ${x} ${y+2}Z" fill="url(#rib)"/><path d="M${x-3} ${y+4} L${x-14} ${y+28} L${x-8} ${y+25} L${x-5} ${y+31} L${x+1} ${y+6}Z" fill="url(#rib)"/><path d="M${x+3} ${y+4} L${x+14} ${y+28} L${x+8} ${y+25} L${x+5} ${y+31} L${x-1} ${y+6}Z" fill="url(#rib)"/><circle cx="${x}" cy="${y+3}" r="6" fill="url(#m)" stroke="#5C2630" stroke-width=".6"/></g>`;return s+`<path d="M${x-24} ${y+1} C${x-18} ${y-4} ${x-10} ${y-3} ${x-5} ${y}" stroke="#fff" stroke-width="1.2" opacity=".5" fill="none"/>`;}};
for(const [k,M] of [['pk01ring',PK01],['pk02ring',PK02]]){const svg=ring(M);const html=path.join(__dirname,k+'.html');fs.writeFileSync(html,`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
 execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(__dirname,k+'.png'),'--window-size=600,672','file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
// side-by-side sheet on a dark card
fs.writeFileSync(path.join(__dirname,'sheet.html'),`<html><body style="margin:0;background:#1a0712;display:flex;gap:30px;padding:20px"><img src="pk01ring.png" width="300"><img src="pk02ring.png" width="300"></body></html>`);
execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--screenshot='+path.join(__dirname,'sheet.png'),'--window-size=690,360','file:///'+path.join(__dirname,'sheet.html').split(path.sep).join('/')],{stdio:'ignore'});
console.log('ok');
