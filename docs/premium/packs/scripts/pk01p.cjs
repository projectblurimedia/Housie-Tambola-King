const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const src=fs.readFileSync(path.join(__dirname,'pk01i.cjs'),'utf8').split('\n').slice(2,19).join('\n');
const {H,heart,hc,DEFS,gem,frame,svg}=new Function(src+';return {H,heart,hc,DEFS,gem,frame,svg};')();
const OUT=path.join(__dirname,'pk01p');fs.mkdirSync(OUT,{recursive:true});
const SER='Cambria, Georgia, serif',SANS='Segoe UI, Arial, sans-serif';
const goldText=(x,y,t,fs,anchor='middle',extra='')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="${fs}" fill="url(#goldt)" stroke="#2A0610" stroke-width="${fs*.06}" paint-order="stroke" ${extra}>${t}</text>`;
let rs=7;const rnd=()=>(rs=(rs*9301+49297)%233280)/233280;
const X=`
<pattern id="dam" width="26" height="26" patternUnits="userSpaceOnUse"><g fill="none" stroke="#E9C46A" stroke-width=".6" opacity=".16"><path d="${H}" transform="translate(13 13) scale(.42)"/></g><circle cx="0" cy="0" r=".9" fill="#E9C46A" opacity=".25"/><circle cx="26" cy="26" r=".9" fill="#E9C46A" opacity=".25"/></pattern>
<pattern id="pdam" width="34" height="34" patternUnits="userSpaceOnUse"><g fill="none" stroke="#C9184A" stroke-width=".5" opacity=".09"><path d="${H}" transform="translate(17 17) scale(.55)"/></g><circle cx="0" cy="0" r="1" fill="#D9A441" opacity=".18"/></pattern>
<radialGradient id="felt" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="#9E1B3A"/><stop offset=".55" stop-color="#6A0F26"/><stop offset="1" stop-color="#330611"/></radialGradient>
<linearGradient id="mahog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7A2A1C"/><stop offset=".45" stop-color="#3E0E0A"/><stop offset="1" stop-color="#1E0605"/></linearGradient>
<radialGradient id="spot" cx=".5" cy=".2" r=".6"><stop offset="0" stop-color="#FFE6EC" stop-opacity=".22"/><stop offset="1" stop-color="#FFE6EC" stop-opacity="0"/></radialGradient>
<radialGradient id="vign" cx=".5" cy=".5" r=".72"><stop offset=".6" stop-color="#3A0A16" stop-opacity="0"/><stop offset="1" stop-color="#3A0A16" stop-opacity=".16"/></radialGradient>
<linearGradient id="ribbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C21A3F"/><stop offset=".5" stop-color="#8A0C26"/><stop offset="1" stop-color="#5A0618"/></linearGradient>
<linearGradient id="ink" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E0143E"/><stop offset="1" stop-color="#7A0A22"/></linearGradient>
<linearGradient id="glint" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<radialGradient id="bok" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFB3C4" stop-opacity=".35"/><stop offset="1" stop-color="#FFB3C4" stop-opacity="0"/></radialGradient>
<radialGradient id="wax" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#FF5C7C"/><stop offset=".45" stop-color="#C3123A"/><stop offset="1" stop-color="#5E0416"/></radialGradient>
<linearGradient id="velflap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7E1A34"/><stop offset="1" stop-color="#4A0C1C"/></linearGradient>`;
const SVG=(vb,body)=>svg(vb,`<defs>${X}</defs>`+body);
const JEW={r:['#FF8DA4','#E0143E','#7A0A22'],y:['#FFE9A8','#F2B32A','#8A5A08'],g:['#9AF2C6','#13A866','#0B5A36'],b:['#A6CCFF','#2D6FE0','#122F78']};
const jgrad=(id,[a,b,c])=>`<radialGradient id="${id}" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
const JDEFS=Object.entries(JEW).map(([k,v])=>jgrad('j'+k,v)+`<linearGradient id="l${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${v[1]}"/><stop offset="1" stop-color="${v[2]}"/></linearGradient>`).join('');
// jewel heart with gold rim + facet light
const gemC=(x,y,s,k)=>`<g filter="url(#sh)">${hc(x,y,s,`url(#j${k})`,`stroke="url(#gold)" stroke-width="${1.5*20/s}"`)}</g>${hc(x,y-s*.04,s*.55,'#fff','opacity=".14"')}<path d="M${x-s*.34} ${y-s*.1} Q${x-s*.3} ${y-s*.32} ${x-s*.1} ${y-s*.31}" stroke="#fff" stroke-width="${s*.06}" stroke-linecap="round" fill="none" opacity=".75"/>`;
const sparkle=(x,y,r,op=.9)=>`<path d="M${x} ${y-r}L${x+r*.25} ${y-r*.25}L${x+r} ${y}L${x+r*.25} ${y+r*.25}L${x} ${y+r}L${x-r*.25} ${y+r*.25}L${x-r} ${y}L${x-r*.25} ${y-r*.25}Z" fill="#FFF1C2" opacity="${op}"/>`;
const curl=(cx,cy,sx,sy,s=1)=>`<g transform="translate(${cx} ${cy}) scale(${sx*s} ${sy*s})" fill="none" stroke="url(#gold)" stroke-linecap="round"><path d="M0 30 C0 14 14 0 30 0" stroke-width="2.4"/><path d="M6 34 C8 20 20 8 34 6" stroke-width="1"/><path d="M30 0 C36 0 38 6 33 8 C29 9 28 4 31 3" stroke-width="1.4"/><path d="M0 30 C0 36 6 38 8 33 C9 29 4 28 3 31" stroke-width="1.4"/></g>`;
const items={};

// ---------- DRAW & GUESS ----------
items.draw=()=>{const W=600,Hh=576;let o=frame(W,Hh,26,10)+`<rect x="10" y="10" width="${W-20}" height="${Hh-20}" rx="18" fill="url(#dam)"/>`;
 for(let i=0;i<10;i++){const x=40+rnd()*520,y=40+rnd()*480,r=20+rnd()*40;o+=`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#bok)" opacity=".5"/>`;}
 o+=`<rect x="20" y="20" width="${W-40}" height="${Hh-40}" rx="16" fill="none" stroke="url(#gold)" stroke-width=".8" opacity=".6"/>`;
 // medallions
 const med=(x,y)=>`<g filter="url(#sh)"><circle cx="${x}" cy="${y}" r="25" fill="url(#gold)"/></g><circle cx="${x}" cy="${y}" r="21.5" fill="#2A0712"/><circle cx="${x}" cy="${y}" r="21.5" fill="url(#dam)"/><circle cx="${x}" cy="${y}" r="19" fill="none" stroke="url(#gold)" stroke-width=".7"/>`;
 o+=med(58,52)+goldText(58,52,'1/3',14)+`<text x="58" y="66" text-anchor="middle" font-family="${SANS}" font-size="5.5" font-weight="700" fill="#E9C46A" letter-spacing="1">ROUND</text>`;
 const tx=W-58,tY=52,a0=-Math.PI/2,a1=a0+Math.PI*2*0.75,R=19;
 o+=med(tx,tY)+`<path d="M${tx} ${tY-R} A${R} ${R} 0 1 1 ${(tx+Math.cos(a1)*R).toFixed(1)} ${(tY+Math.sin(a1)*R).toFixed(1)}" stroke="#E0143E" stroke-width="3.6" fill="none" stroke-linecap="round"/>`+hc(tx+Math.cos(a1)*R,tY+Math.sin(a1)*R,9,'url(#ruby)','stroke="#FFF1C2" stroke-width="2"')+goldText(tx,tY,"45",17);
 // word pill (earlier style)
 o+=`<g filter="url(#sh)"><rect x="${W/2-130}" y="28" width="260" height="48" rx="24" fill="#1E050B" stroke="url(#gold)" stroke-width="2"/></g><rect x="${W/2-124}" y="33" width="248" height="38" rx="19" fill="none" stroke="url(#gold)" stroke-width=".6" opacity=".6"/>`;
 'H _ _ R T'.split(' ').forEach((c,k)=>{const x=W/2-80+k*40;o+=c==='_'?`<rect x="${x-11}" y="60" width="22" height="2.8" rx="1.4" fill="url(#gold)"/>`:`<text x="${x}" y="52" dominant-baseline="central" text-anchor="middle" font-family="Georgia" font-weight="700" font-size="25" fill="url(#goldt)">${c}</text>`;});
 o+=gem(W/2-156,52,18)+gem(W/2+156,52,18);
 // ornate frame round the paper
 const px=40,py=114,pw=520,ph=320;
 o+=`<g filter="url(#sh)"><rect x="${px-14}" y="${py-14}" width="${pw+28}" height="${ph+28}" rx="10" fill="url(#gold)"/></g><rect x="${px-9}" y="${py-9}" width="${pw+18}" height="${ph+18}" rx="7" fill="#5A3A0C"/><rect x="${px-7.5}" y="${py-7.5}" width="${pw+15}" height="${ph+15}" rx="6" fill="url(#gold)"/><rect x="${px-3}" y="${py-3}" width="${pw+6}" height="${ph+6}" rx="4" fill="#3A2408"/>`;
 for(let i=0;i<26;i++){const t=i/25;o+=`<circle cx="${px-11+t*(pw+22)}" cy="${py-11.5}" r="1.2" fill="#FFF4C8" opacity=".7"/><circle cx="${px-11+t*(pw+22)}" cy="${py+ph+11.5}" r="1.2" fill="#FFF4C8" opacity=".6"/>`;}
 o+=`<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="3" fill="#FBF3E8"/><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="3" fill="url(#pdam)"/><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="3" fill="#000" filter="url(#pgrain)"/><rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="3" fill="url(#vign)"/><rect x="${px}" y="${py}" width="${pw}" height="${ph*.3}" fill="url(#sheen)" opacity=".5"/>`;
 o+=`<rect x="${px+12}" y="${py+12}" width="${pw-24}" height="${ph-24}" rx="2" fill="none" stroke="url(#gold)" stroke-width=".8" opacity=".75"/>`;
 [[0,0,1,1],[1,0,-1,1],[0,1,1,-1],[1,1,-1,-1]].forEach(([a,b,sx,sy])=>{const cx=px+12+a*(pw-24),cy=py+12+b*(ph-24);o+=curl(cx,cy,sx,sy,.9);});
 // corner rosettes on the frame
 [[px-7,py-7],[px+pw+7,py-7],[px-7,py+ph+7],[px+pw+7,py+ph+7]].forEach(([x,y])=>o+=`<circle cx="${x}" cy="${y}" r="11" fill="url(#gold)" filter="url(#sh)"/><circle cx="${x}" cy="${y}" r="8.5" fill="#3A2408"/>`+gem(x,y+.5,13,false));
 // doodle: lacquered ruby ink
 const ink=(d,w=7)=>`<path d="${d}" fill="none" stroke="#4A0414" stroke-width="${w+1.6}" stroke-linecap="round" stroke-linejoin="round" opacity=".25" transform="translate(1.5 2)"/><path d="${d}" fill="none" stroke="url(#ink)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="${w*.16}" stroke-linecap="round" stroke-linejoin="round" opacity=".22" transform="translate(-.8 -1.2)"/>`;
 o+=ink('M170 380 V300 L250 240 L330 300 V380 Z')+ink('M232 380 V330 H270 V380');
 o+=ink('M430 380 C424 340 452 300 440 252');
 o+=`<path d="${H}" transform="translate(440 226) scale(3.6)" fill="url(#ruby)" stroke="#7A0A22" stroke-width=".6"/><path d="M425 214 Q428 204 438 204" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".7"/>`;
 for(let i=0;i<34;i++){const a=rnd()*Math.PI*2,d=34+rnd()*70;o+=sparkle(440+Math.cos(a)*d,226+Math.sin(a)*d*.8,1.6+rnd()*3,.5+rnd()*.5).replace('#FFF1C2','#D9A441');}
 o+=hc(360,180,12,'url(#ruby)','opacity=".85"')+hc(385,155,8,'url(#ruby)','opacity=".7"')+hc(500,170,9,'url(#ruby)','opacity=".75"');
 // tool tray
 const ty=506;
 o+=`<g filter="url(#sh)"><rect x="34" y="${ty-32}" width="${W-68}" height="64" rx="32" fill="url(#gold)"/></g><rect x="37.5" y="${ty-28.5}" width="${W-75}" height="57" rx="28.5" fill="#22050D"/><rect x="37.5" y="${ty-28.5}" width="${W-75}" height="57" rx="28.5" fill="url(#dam)"/><rect x="43" y="${ty-23}" width="${W-86}" height="46" rx="23" fill="none" stroke="url(#gold)" stroke-width=".6" opacity=".7"/>`;
 const sw=['r','y','g','b'];const extra=[['#F7A1B5','#E46D8A','#9A3550'],['#B98AE0','#6E2A9E','#3A0F5C'],['#FFFDF8','#F1E4D0','#B8A07C']];
 let defs2=JDEFS+extra.map((v,i)=>jgrad('jx'+i,v)).join('');
 const keys=['r','y','g','b','x0','x1','x2'];
 keys.forEach((k,i)=>{const x=74+i*42;o+=gemC(x,ty,i===0?30:26,k);if(i===0)o+=`<circle cx="${x}" cy="${ty}" r="21" fill="none" stroke="#FFF1C2" stroke-width="1.6"/>`+sparkle(x+14,ty-14,3.4);});
 const coin=(x,ic,sel)=>`<g filter="url(#sh)"><circle cx="${x}" cy="${ty}" r="19" fill="url(#gold)"/></g><circle cx="${x}" cy="${ty}" r="15.5" fill="none" stroke="#7A5418" stroke-width=".8"/><g transform="translate(${x} ${ty})" fill="#3A1A08" stroke="#3A1A08" stroke-linecap="round" stroke-linejoin="round">${ic}</g>`+(sel?`<circle cx="${x}" cy="${ty}" r="23" fill="none" stroke="#E0143E" stroke-width="2.4"/>`:'');
 const IC=[`<path d="M-7 7 L4 -4" stroke-width="3.2" fill="none"/><path d="M4 -4 L7 -7" stroke-width="5" fill="none"/><circle cx="-7.5" cy="7.5" r="2"/>`,
  `<path d="M-6 -2 L0 -8 L7 -1 L1 5 Z" fill="none" stroke-width="2.2"/><path d="M7 -1 C9 3 9 6 7 7 C5 6 5 3 7 -1Z" stroke="none"/>`,
  `<g transform="rotate(-35)"><rect x="-8" y="-4.5" width="16" height="9" rx="2" fill="none" stroke-width="2.2"/><rect x="-8" y="-4.5" width="6" height="9" rx="2" stroke="none"/></g>`,
  `<path d="M6 4 A7 7 0 1 1 6 -4" fill="none" stroke-width="2.4"/><path d="M6 -9 L6 -3 L0 -3" fill="none" stroke-width="2.4"/>`];
 IC.forEach((ic,i)=>o+=coin(W-206+i*46,ic,i===0));
 return [SVG(`0 0 ${W} ${Hh}`,`<defs>${defs2}</defs>`+o),W,Hh];};

// ---------- COLOUR RUSH ----------
const back=(x,y,r)=>`<g transform="translate(${x} ${y}) rotate(${r})"><g filter="url(#sh)"><rect x="-38" y="-56" width="76" height="112" rx="9" fill="url(#gold)"/></g><rect x="-35" y="-53" width="70" height="106" rx="7" fill="url(#vel)"/><rect x="-35" y="-53" width="70" height="106" rx="7" fill="url(#dam)"/><rect x="-30" y="-48" width="60" height="96" rx="5" fill="none" stroke="url(#gold)" stroke-width="1.1"/>${curl(-30,-48,1,1,.32)}${curl(30,-48,-1,1,.32)}${curl(-30,48,1,-1,.32)}${curl(30,48,-1,-1,.32)}<g transform="translate(0 -4)"><circle cx="0" cy="-2" r="19" fill="url(#gold)"/><circle cx="0" cy="-2" r="16" fill="#2A030B"/>${gem(0,-1,22,false)}<path d="M-9 -24 L-9 -31 L-4.5 -27 L0 -33 L4.5 -27 L9 -31 L9 -24 Z" fill="url(#gold)" stroke="#5A3A0C" stroke-width=".5"/><path d="M-22 27 L22 27 L19 34 L22 41 L-22 41 L-19 34 Z" fill="url(#ribbon)" stroke="url(#gold)" stroke-width=".8"/>${goldText(0,33.6,'RUSH',8.5,'middle','letter-spacing="1.5"')}</g></g>`;
const face=(x,y,r,c,v,kind='n')=>{const wild=c==='w';const [a,b,d]=JEW[c]||JEW.r;
 const band=wild?'url(#wild)':`url(#l${c})`, glow=wild?'#FFD66B':b, idx=wild?'#FFF1C2':a;
 const label=wild?'W':v;
 const centre=`<g filter="url(#sh)">${hc(0,0,46,'#2A030B','stroke="url(#gold)" stroke-width="1.3"')}</g>${hc(0,-1,38,'none',`stroke="${glow}" stroke-width=".9" opacity=".8"`)}<text x="0" y="1" text-anchor="middle" dominant-baseline="central" font-family="${kind==='n'||wild?SER:SANS}" font-weight="900" font-size="${label.length>1?17:22}" fill="url(#goldt)" stroke="#2A0610" stroke-width="1.2" paint-order="stroke">${label}</text>`;
 return `<g transform="translate(${x} ${y}) rotate(${r})"><g filter="url(#sh)"><rect x="-38" y="-56" width="76" height="112" rx="9" fill="url(#gold)"/></g><rect x="-35.5" y="-53.5" width="71" height="107" rx="7.5" fill="url(#vel)"/><rect x="-35.5" y="-53.5" width="71" height="107" rx="7.5" fill="url(#dam)"/>
 <rect x="-32" y="-50" width="64" height="100" rx="6" fill="none" stroke="${glow}" stroke-width="7.5" opacity=".5"/><rect x="-32" y="-50" width="64" height="100" rx="6" fill="none" stroke="${band}" stroke-width="3.6"/><rect x="-32" y="-50" width="64" height="100" rx="6" fill="none" stroke="#fff" stroke-width=".7" opacity=".35"/><rect x="-28.5" y="-46.5" width="57" height="93" rx="4" fill="none" stroke="url(#gold)" stroke-width=".6" opacity=".8"/>
 ${centre}<text x="-21" y="-36" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="12" fill="${idx}">${label}</text>${hc(-21,-25,6,wild?'url(#gold)':`url(#j${c})`)}<g transform="rotate(180 21 36)"><text x="21" y="36" text-anchor="middle" dominant-baseline="central" font-family="${SER}" font-weight="800" font-size="12" fill="${idx}">${label}</text>${hc(21,47,6,wild?'url(#gold)':`url(#j${c})`)}</g><rect x="-35.5" y="-53.5" width="71" height="36" rx="7.5" fill="url(#sheen)" opacity=".18"/></g>`;};
items.rush=()=>{const W=620,Hh=420;let o=`<rect width="${W}" height="${Hh}" rx="24" fill="url(#gold)"/><rect x="6" y="6" width="${W-12}" height="${Hh-12}" rx="20" fill="#14030A"/>`;
 for(let i=0;i<14;i++){const x=rnd()*W,y=rnd()*Hh,r=20+rnd()*50;o+=`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#bok)" opacity=".45"/>`;}
 const cx=290,cy=196,ex=250,ey=160;
 o+=`<ellipse cx="${cx}" cy="${cy+10}" rx="${ex+6}" ry="${ey+6}" fill="#000" opacity=".5"/><ellipse cx="${cx}" cy="${cy}" rx="${ex}" ry="${ey}" fill="url(#gold)"/><ellipse cx="${cx}" cy="${cy}" rx="${ex-5}" ry="${ey-5}" fill="url(#mahog)"/><ellipse cx="${cx}" cy="${cy}" rx="${ex-5}" ry="${ey-5}" fill="url(#sheen)" opacity=".18"/>`;
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2;o+=`<circle cx="${(cx+Math.cos(a)*(ex-14)).toFixed(1)}" cy="${(cy+Math.sin(a)*(ey-14)).toFixed(1)}" r="3.4" fill="url(#gold)"/><circle cx="${(cx+Math.cos(a)*(ex-14)).toFixed(1)}" cy="${(cy+Math.sin(a)*(ey-14)).toFixed(1)}" r="2" fill="url(#ruby)"/>`;}
 o+=`<ellipse cx="${cx}" cy="${cy}" rx="${ex-24}" ry="${ey-24}" fill="url(#gold)"/><ellipse cx="${cx}" cy="${cy}" rx="${ex-27}" ry="${ey-27}" fill="url(#felt)"/><ellipse cx="${cx}" cy="${cy}" rx="${ex-27}" ry="${ey-27}" fill="url(#dam)"/><ellipse cx="${cx}" cy="${cy}" rx="${ex-27}" ry="${ey-27}" fill="url(#spot)"/><ellipse cx="${cx}" cy="${cy}" rx="${ex-38}" ry="${ey-38}" fill="none" stroke="url(#gold)" stroke-width=".8" opacity=".55"/>`;
 o+=hc(cx,cy+4,170,'#FFD6E0','opacity=".05"')+goldText(cx,cy+ey-48,'COLOUR RUSH',13,'middle','letter-spacing="4" opacity=".55"');
 // direction arrows round the discard
 const dx=300,dy=176,ar=74;
 const arc=(a0,a1)=>{const p=(a)=>`${(dx+Math.cos(a)*ar).toFixed(1)} ${(dy+Math.sin(a)*ar*.82).toFixed(1)}`;const ae=a1,hx=dx+Math.cos(ae)*ar,hy=dy+Math.sin(ae)*ar*.82,tx=-Math.sin(ae),ty=Math.cos(ae)*.82;
  return `<path d="M${p(a0)} A${ar} ${ar*.82} 0 0 1 ${p(a1)}" stroke="url(#gold)" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M${(hx+tx*9).toFixed(1)} ${(hy+ty*9).toFixed(1)} L${(hx-ty*6).toFixed(1)} ${(hy+tx*6).toFixed(1)} L${(hx+ty*6).toFixed(1)} ${(hy-tx*6).toFixed(1)}Z" fill="url(#gold)"/>`;};
 o+=arc(-2.7,-0.6)+arc(0.45,2.55);
 // draw pile
 o+=back(132,178,-8)+back(136,174,-3)+back(140,170,3);
 o+=`<text x="140" y="246" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="11" fill="#F3B6C4" letter-spacing="1">DRAW PILE</text>`;
 // discard
 o+=face(306,180,14,'g','4')+face(300,176,-4,'r','7');
 o+=`<rect x="262" y="120" width="76" height="40" fill="url(#glint)" opacity=".25" transform="rotate(-30 300 176)"/>`;
 // hand fan
 const hand=[['b','2','n'],['y','5','n'],['g','9','n'],['r','+2','a'],['w','W','w'],['r','⇄','a']];
 hand.forEach(([c,v,k],i)=>{const a=(i-2.5)*10;o+=face(452+i*20,316+Math.abs(i-2.5)*5,a,c,v,k);});
 o+=sparkle(560,262,5)+sparkle(452,270,3.4)+sparkle(196,92,3.4)+sparkle(420,60,4);
 return [SVG(`0 0 ${W} ${Hh}`,`<defs>${JDEFS}<linearGradient id="wild" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E0143E"/><stop offset=".33" stop-color="#F2B32A"/><stop offset=".66" stop-color="#13A866"/><stop offset="1" stop-color="#2D6FE0"/></linearGradient></defs>`+o),W,Hh];};

// ---------- FIND THE SPY ----------
items.spy=()=>{const W=320,Hh=220;let o=`<g filter="url(#sh)"><rect x="6" y="6" width="${W-12}" height="${Hh-12}" rx="14" fill="url(#gold)"/></g><rect x="10" y="10" width="${W-20}" height="${Hh-20}" rx="11" fill="url(#vel)"/><rect x="10" y="10" width="${W-20}" height="${Hh-20}" rx="11" fill="url(#dam)"/>`;
 o+=`<rect x="18" y="18" width="${W-36}" height="${Hh-36}" rx="7" fill="none" stroke="url(#gold)" stroke-width="1"/><rect x="22" y="22" width="${W-44}" height="${Hh-44}" rx="5" fill="none" stroke="url(#gold)" stroke-width=".5" opacity=".6"/>`;
 // folds
 o+=`<path d="M18 ${Hh-18} L${W/2} 120 L${W-18} ${Hh-18}" fill="none" stroke="url(#gold)" stroke-width=".8" opacity=".45"/>`;
 // flap
 o+=`<path d="M14 14 L${W-14} 14 L${W/2} 122 Z" fill="url(#velflap)"/><path d="M14 14 L${W-14} 14 L${W/2} 122 Z" fill="url(#dam)"/><path d="M14 14 L${W/2} 122 L${W-14} 14" fill="none" stroke="url(#gold)" stroke-width="1.8"/><path d="M26 18 L${W/2} 112 L${W-26} 18" fill="none" stroke="url(#gold)" stroke-width=".6" opacity=".7"/>`;
 // corner guards
 [[10,10,1,1],[W-10,10,-1,1],[10,Hh-10,1,-1],[W-10,Hh-10,-1,-1]].forEach(([x,y,sx,sy])=>o+=`<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><path d="M0 11 L0 0 L28 0 L28 4 L4 4 L4 28 L0 28Z" fill="url(#gold)"/><path d="M0 0 L22 0 Q8 8 0 22Z" fill="url(#gold)" filter="url(#sh)"/><circle cx="7" cy="7" r="2.4" fill="url(#ruby)"/></g>`);
 // wax seal with drips
 const sx=W/2,sy=118;let blob='';for(let k=0;k<22;k++){const a=k/22*Math.PI*2,r=34+(k%2?3.5:-1)+(k%5===0?2:0);blob+=(k?'L':'M')+(sx+Math.cos(a)*r).toFixed(1)+' '+(sy+Math.sin(a)*r).toFixed(1);}
 o+=`<path d="M${sx-20} ${sy+26} Q${sx-22} ${sy+46} ${sx-16} ${sy+48} Q${sx-11} ${sy+46} ${sx-13} ${sy+28}Z M${sx+16} ${sy+28} Q${sx+16} ${sy+40} ${sx+21} ${sy+41} Q${sx+25} ${sy+38} ${sx+23} ${sy+24}Z" fill="url(#wax)"/>`;
 o+=`<g filter="url(#sh)"><path d="${blob}Z" fill="url(#wax)"/></g><circle cx="${sx}" cy="${sy}" r="25" fill="none" stroke="#5E0416" stroke-width="2" opacity=".55"/><circle cx="${sx}" cy="${sy}" r="25.8" fill="none" stroke="#FF8DA4" stroke-width=".7" opacity=".5"/>`;
 for(let i=0;i<20;i++){const a=i/20*Math.PI*2;o+=`<circle cx="${(sx+Math.cos(a)*29).toFixed(1)}" cy="${(sy+Math.sin(a)*29).toFixed(1)}" r=".9" fill="#5E0416" opacity=".6"/>`;}
 // gold masquerade mask + heart
 o+=`<g transform="translate(${sx} ${sy+3}) scale(1.15)"><path d="M-24 -12 C-20 -8 -12 -9 -5 -6 L0 -4 L5 -6 C12 -9 20 -8 24 -12 C24 -2 20 7 10 8 C6 8 3 5 0 4 C-3 5 -6 8 -10 8 C-20 7 -24 -2 -24 -12Z" fill="url(#gold)" stroke="#5A3A0C" stroke-width=".6"/><path d="M-15 -1 C-12 -5 -6 -4 -4 -1 C-6 2 -12 2 -15 -1Z M15 -1 C12 -5 6 -4 4 -1 C6 2 12 2 15 -1Z" fill="#5E0416"/><circle cx="-24" cy="-12" r="1.6" fill="url(#ruby)"/><circle cx="24" cy="-12" r="1.6" fill="url(#ruby)"/><circle cx="0" cy="4.5" r="1.4" fill="url(#ruby)"/><path d="M-15 -6 Q-10 -9 -4 -6" stroke="#FFF4C8" stroke-width=".9" fill="none" opacity=".8"/></g>`+hc(sx,sy-15,9,'url(#gold)','stroke="#5A3A0C" stroke-width="1"');
 o+=`<path d="M${sx-24} ${sy-12} Q${sx-20} ${sy-24} ${sx-8} ${sy-27}" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".45"/>`;
 // ribbon
 const ry=176;o+=`<path d="M${sx-104} ${ry-11} L${sx-86} ${ry-11} L${sx-86} ${ry+11} L${sx-104} ${ry+11} L${sx-96} ${ry}Z M${sx+104} ${ry-11} L${sx+86} ${ry-11} L${sx+86} ${ry+11} L${sx+104} ${ry+11} L${sx+96} ${ry}Z" fill="#5A0618" stroke="url(#gold)" stroke-width=".8"/>`;
 o+=`<g filter="url(#sh)"><rect x="${sx-88}" y="${ry-14}" width="176" height="28" rx="3" fill="url(#gold)"/></g><rect x="${sx-85}" y="${ry-11}" width="170" height="22" rx="2" fill="url(#ribbon)"/>`+goldText(sx,ry-.8,'TOP SECRET',14,'middle','letter-spacing="3"');
 o+=`<text x="${sx}" y="34" text-anchor="middle" font-family="${SER}" font-style="italic" font-size="11" fill="#F4D58A" opacity=".9">for your eyes only</text>`+sparkle(sx+44,sy-30,3.4)+sparkle(sx-40,sy+30,2.6);
 return [SVG(`0 0 ${W} ${Hh}`,o),W,Hh];};

for(const [name,fn] of Object.entries(items)){const [s,w,h]=fn();const k=2;const W=w*k,Hh=h*k;const html=path.join(OUT,name+'.html');
 fs.writeFileSync(html,`<html><body style="margin:0;background:transparent">${s.replace('<svg ','<svg style="width:'+W+'px;height:'+Hh+'px;display:block" ')}</body></html>`);
 execFileSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--hide-scrollbars','--default-background-color=00000000','--screenshot='+path.join(OUT,name+'.png'),'--window-size='+W+','+Hh,'file:///'+html.split(path.sep).join('/')],{stdio:'ignore'});}
console.log('ok');
