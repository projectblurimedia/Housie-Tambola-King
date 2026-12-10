const TAU=Math.PI*2,R=Math.random,mtof=m=>440*2**((m-69)/12);
const FIRE=['#ff3b6b','#ffd23f','#3bf0ff','#b86bff','#4dff88','#ff8a3d'],GOLD=['#fff1b0','#ffd34d','#f5b700','#ffb020'],PINK=['#ff7aa2','#ff4f7b','#ffc2d4','#e11d48'],HOLI=['#ff2e93','#ffd400','#22e06b','#2bb8ff','#ff7a1a','#a64dff'],WING=['#ff7ad9','#a66bff','#4cc9ff','#ffd23f','#ff9f43'];
const rgba=(h,a)=>{let x=h.slice(1);if(x.length===3)x=x.replace(/./g,c=>c+c);const n=parseInt(x.slice(0,6),16);return`rgba(${n>>16},${n>>8&255},${n&255},${a})`};
const SPR={};
function glow(c){if(SPR[c])return SPR[c];const v=document.createElement('canvas');v.width=v.height=64;const g=v.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.18,c);r.addColorStop(.5,rgba(c,.3));r.addColorStop(1,rgba(c,0));g.fillStyle=r;g.fillRect(0,0,64,64);return SPR[c]=v}
function soft(c){const k='s'+c;if(SPR[k])return SPR[k];const v=document.createElement('canvas');v.width=v.height=64;const g=v.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,rgba(c,.9));r.addColorStop(.5,rgba(c,.45));r.addColorStop(1,rgba(c,0));g.fillStyle=r;g.fillRect(0,0,64,64);return SPR[k]=v}

/* ---------- shapes (drawn at the origin, size s) ---------- */
function heartPath(g,s){g.beginPath();g.moveTo(0,s*.35);g.bezierCurveTo(-s*1.1,-s*.35,-s*.45,-s*1.05,0,-s*.45);g.bezierCurveTo(s*.45,-s*1.05,s*1.1,-s*.35,0,s*.35);g.closePath()}
function star(g,s,n=5,i=.45){g.beginPath();for(let k=0;k<n*2;k++){const a=-Math.PI/2+k*Math.PI/n,r=k%2?s*i:s;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath()}
const D={
 coin(g,p,s){const gr=g.createRadialGradient(-s*.3,-s*.3,0,0,0,s);gr.addColorStop(0,'#fff6c8');gr.addColorStop(.5,'#ffc933');gr.addColorStop(1,'#b37400');g.fillStyle=gr;g.beginPath();g.arc(0,0,s,0,TAU);g.fill();g.strokeStyle='#fff1a8';g.lineWidth=s*.12;g.beginPath();g.arc(0,0,s*.72,0,TAU);g.stroke();g.fillStyle='#a86a00';star(g,s*.42);g.fill()},
 petal(g,p,s){const gr=g.createLinearGradient(0,-s,0,s);gr.addColorStop(0,p.c2||'#ffd1de');gr.addColorStop(1,p.c);g.fillStyle=gr;g.beginPath();g.moveTo(0,-s);g.bezierCurveTo(s*.9,-s*.5,s*.7,s*.8,0,s);g.bezierCurveTo(-s*.7,s*.8,-s*.9,-s*.5,0,-s);g.fill()},
 heart(g,p,s){const gr=g.createRadialGradient(-s*.3,-s*.4,0,0,0,s*1.2);gr.addColorStop(0,'#ffd6e2');gr.addColorStop(.45,p.c);gr.addColorStop(1,'#7a0026');g.fillStyle=gr;heartPath(g,s);g.fill()},
 conf(g,p,s){g.fillStyle=p.c;g.fillRect(-s,-s*.45,s*2,s*.9);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(-s,-s*.45,s*2,s*.2)},
 ribbon(g,p,s){g.strokeStyle=p.c;g.lineWidth=s*.35;g.lineCap='round';g.beginPath();for(let k=0;k<=12;k++){const x=-s*1.6+k*s*.27,y=Math.sin(k*.9+p.age*8)*s*.45;k?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()},
 balloon(g,p,s){g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1;g.beginPath();g.moveTo(0,s*1.2);g.quadraticCurveTo(s*.3,s*1.8,0,s*2.4);g.stroke();const gr=g.createRadialGradient(-s*.35,-s*.45,0,0,0,s*1.3);gr.addColorStop(0,'#fff');gr.addColorStop(.25,p.c);gr.addColorStop(1,'#00000088');g.fillStyle=gr;g.beginPath();g.ellipse(0,0,s*.85,s*1.1,0,0,TAU);g.fill();g.fillStyle=p.c;g.beginPath();g.moveTo(-s*.15,s*1.2);g.lineTo(s*.15,s*1.2);g.lineTo(0,s*1.05);g.fill()},
 hballoon(g,p,s){g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1;g.beginPath();g.moveTo(0,s*.35);g.lineTo(p.tx||0,p.ty||s*2.4);g.stroke();D.heart(g,p,s)},
 star5(g,p,s){g.fillStyle=p.c;star(g,s);g.fill()},
 gem(g,p,s){g.fillStyle=p.c;g.beginPath();g.moveTo(-s,-s*.3);g.lineTo(-s*.5,-s*.8);g.lineTo(s*.5,-s*.8);g.lineTo(s,-s*.3);g.lineTo(0,s);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.moveTo(-s*.5,-s*.8);g.lineTo(0,-s*.3);g.lineTo(-s,-s*.3);g.fill();g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=s*.08;g.beginPath();g.moveTo(-s,-s*.3);g.lineTo(s,-s*.3);g.stroke()},
 crown(g,p,s){const gr=g.createLinearGradient(0,-s,0,s);gr.addColorStop(0,'#fff3b0');gr.addColorStop(.5,'#f5b700');gr.addColorStop(1,'#9a6400');g.fillStyle=gr;g.beginPath();g.moveTo(-s,s*.6);g.lineTo(-s*1.05,-s*.5);g.lineTo(-s*.5,0);g.lineTo(0,-s*.9);g.lineTo(s*.5,0);g.lineTo(s*1.05,-s*.5);g.lineTo(s,s*.6);g.closePath();g.fill();g.fillStyle='#7a4a00';g.fillRect(-s,s*.45,s*2,s*.25);[['#ff3b6b',-s*.55],['#3bf0ff',0],['#4dff88',s*.55]].forEach(([c,x])=>{g.fillStyle=c;g.beginPath();g.arc(x,s*.2,s*.13,0,TAU);g.fill()})},
 feather(g,p,s){g.strokeStyle='#c9a227';g.lineWidth=s*.06;g.beginPath();g.moveTo(0,s*1.6);g.lineTo(0,-s*.9);g.stroke();g.fillStyle='rgba(20,160,120,.85)';g.beginPath();g.ellipse(0,-s*.1,s*.55,s*1.1,0,0,TAU);g.fill();g.fillStyle='#0e5fa8';g.beginPath();g.ellipse(0,-s*.45,s*.36,s*.46,0,0,TAU);g.fill();g.fillStyle='#22d3ee';g.beginPath();g.ellipse(0,-s*.45,s*.24,s*.3,0,0,TAU);g.fill();g.fillStyle='#ffd23f';g.beginPath();g.ellipse(0,-s*.43,s*.12,s*.15,0,0,TAU);g.fill();g.fillStyle='#1b1033';g.beginPath();g.arc(0,-s*.43,s*.07,0,TAU);g.fill()},
 fly(g,p,s){const f=.2+.8*Math.abs(Math.cos(p.age*(p.fl||18)+(p.ph||0)));g.save();g.scale(f,1);[[-1],[1]].forEach(([d])=>{g.fillStyle=p.c;g.beginPath();g.ellipse(d*s*.55,-s*.25,s*.55,s*.45,d*.5,0,TAU);g.fill();g.fillStyle=rgba(p.c,.75);g.beginPath();g.ellipse(d*s*.4,s*.35,s*.35,s*.32,-d*.5,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.arc(d*s*.6,-s*.35,s*.12,0,TAU);g.fill()});g.restore();g.fillStyle='#2a1440';g.fillRect(-s*.07,-s*.6,s*.14,s*1.2)},
 drop(g,p,s){const gr=g.createRadialGradient(-s*.25,-s*.1,0,0,0,s);gr.addColorStop(0,'#fffbe0');gr.addColorStop(.4,p.c||'#ffc933');gr.addColorStop(1,'#a86a00');g.fillStyle=gr;g.beginPath();g.moveTo(0,-s*1.3);g.bezierCurveTo(s*.6,-s*.3,s*.8,s*.2,s*.8,s*.4);g.arc(0,s*.4,s*.8,0,Math.PI);g.bezierCurveTo(-s*.8,s*.2,-s*.6,-s*.3,0,-s*1.3);g.fill()},
 rocket(g,p,s){g.fillStyle='#f1f5f9';g.beginPath();g.moveTo(0,-s*1.4);g.quadraticCurveTo(s*.6,-s*.4,s*.45,s*.6);g.lineTo(-s*.45,s*.6);g.quadraticCurveTo(-s*.6,-s*.4,0,-s*1.4);g.fill();g.fillStyle='#ef4444';g.beginPath();g.moveTo(-s*.45,s*.2);g.lineTo(-s*.85,s*.9);g.lineTo(-s*.4,s*.6);g.fill();g.beginPath();g.moveTo(s*.45,s*.2);g.lineTo(s*.85,s*.9);g.lineTo(s*.4,s*.6);g.fill();g.fillStyle='#38bdf8';g.beginPath();g.arc(0,-s*.45,s*.2,0,TAU);g.fill();g.globalCompositeOperation='lighter';g.drawImage(glow('#ff8a3d'),-s*.6,s*.5,s*1.2,s*(1.4+R()*.5));g.globalCompositeOperation='source-over'}
};

/* ---------- particle system (one per stage) ---------- */
class Sys{
 constructor(cv,d){this.cv=cv;this.g=cv.getContext('2d');this.d=d;this.ps=[];this.flash=0;this.shk=0;this.ei=0;this.t=0;this.acc={};this.st={}}
 size(){const r=this.cv.getBoundingClientRect(),dp=Math.min(2,devicePixelRatio||1);this.W=r.width;this.H=r.height;this.u=Math.min(this.W,this.H)/300;this.cv.width=r.width*dp;this.cv.height=r.height*dp;this.g.setTransform(dp,0,0,dp,0,0)}
 add(p){if(this.ps.length>900)return p;p.age=0;p.a=p.a??1;p.rot=p.rot??0;p.vr=p.vr??0;p.drag=p.drag??1;p.ax=p.ax??0;p.ay=p.ay??0;p.vx=p.vx??0;p.vy=p.vy??0;this.ps.push(p);return p}
 emit(key,rate,dt,fn){this.acc[key]=(this.acc[key]||0)+rate*dt;while(this.acc[key]>=1){this.acc[key]--;fn()}}
 reset(){this.ps=[];this.ei=0;this.t=0;this.flash=0;this.shk=0;this.acc={};this.st={}}
 step(dt){
  const d=this.d;this.t+=dt;
  while(this.ei<d.ev.length&&d.ev[this.ei][0]<=this.t){d.ev[this.ei][1](this,this.d.evArg?.[this.ei]);this.ei++}
  d.loop&&d.loop(this,this.t,dt);
  for(let i=this.ps.length-1;i>=0;i--){const p=this.ps[i];p.age+=dt;if(p.age>=p.life){p.die&&p.die(this,p);this.ps.splice(i,1);continue}
   p.vx+=p.ax*dt;p.vy+=p.ay*dt;if(p.drag!==1){const k=p.drag**dt;p.vx*=k;p.vy*=k}
   if(p.swirl){const dx=p.x-this.W/2,dy=p.y-this.H/2,r=Math.hypot(dx,dy)+20,f=p.swirl(this.t);p.vx+=-dy/r*f*dt;p.vy+=dx/r*f*dt}
   p.x+=p.vx*dt+(p.wob?Math.cos(p.age*p.wf+(p.ph||0))*p.wob*dt:0);p.y+=p.vy*dt;p.rot+=p.vr*dt;
   if(p.floor!=null&&p.y>p.floor&&p.vy>0){p.y=p.floor;p.vy*=-(p.bnc??.35);p.vx*=.5;p.vr*=.4;if(Math.abs(p.vy)<25*this.u){p.vy=0;p.ay=0;p.vx=0;p.vr=0}}
   if(p.trail){p.ta=(p.ta||0)+dt*p.trail;while(p.ta>=1){p.ta--;this.add({k:'glit',x:p.x,y:p.y,vx:p.vx*.05,vy:p.vy*.05+12*this.u,ay:30*this.u,s:p.s*.7,c:p.tc||p.c,life:.5+R()*.6,add:1,tw:12})}}}
  this.flash*=Math.exp(-dt*9);this.shk*=Math.exp(-dt*10);
 }
 draw(){
  const g=this.g,W=this.W,H=this.H,d=this.d;g.setTransform(g.getTransform());
  const bg=g.createLinearGradient(0,0,W*.4,H);bg.addColorStop(0,d.bg[0]);bg.addColorStop(1,d.bg[1]);g.fillStyle=bg;g.fillRect(0,0,W,H);
  const vg=g.createRadialGradient(W/2,H*.45,0,W/2,H*.45,Math.max(W,H)*.7);vg.addColorStop(0,rgba(d.glow||'#ffffff',.16));vg.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=vg;g.fillRect(0,0,W,H);
  g.save();if(this.shk>.3)g.translate((R()-.5)*this.shk,(R()-.5)*this.shk);
  d.back&&d.back(g,this,this.t);
  for(const p of this.ps){const u=p.age/p.life;let a=p.a*(u<(p.fi??.06)?u/(p.fi??.06):u>(p.fo??.7)?(1-u)/(1-(p.fo??.7)):1);if(p.tw)a*=.35+.65*Math.abs(Math.sin(p.age*p.tw+(p.ph||0)));if(a<=.01)continue;
   const s=p.s*(p.g1!=null?p.g0+(p.g1-p.g0)*(1-(1-u)**2):1);g.globalAlpha=Math.min(1,a);
   if(p.k==='spark'||p.k==='glit'){g.globalCompositeOperation='lighter';g.drawImage(glow(p.c),p.x-s,p.y-s,s*2,s*2);g.globalCompositeOperation='source-over';continue}
   if(p.k==='streak'){const sp=Math.hypot(p.vx,p.vy)+1e-3,L=Math.min(s*7,sp*.09);g.globalCompositeOperation='lighter';g.strokeStyle=p.c;g.lineWidth=s*.45;g.lineCap='round';g.beginPath();g.moveTo(p.x-p.vx/sp*L,p.y-p.vy/sp*L);g.lineTo(p.x,p.y);g.stroke();g.drawImage(glow(p.c),p.x-s,p.y-s,s*2,s*2);g.globalCompositeOperation='source-over';continue}
   if(p.k==='smoke'||p.k==='cloud'){g.drawImage(soft(p.c),p.x-s,p.y-s,s*2,s*2);continue}
   if(p.k==='ring'){g.globalCompositeOperation='lighter';g.strokeStyle=p.c;g.lineWidth=Math.max(.5,(1-u)*4*this.u);g.beginPath();g.arc(p.x,p.y,s,0,TAU);g.stroke();g.globalCompositeOperation='source-over';continue}
   if(p.k==='bolt'){g.globalCompositeOperation='lighter';g.lineJoin='round';[[10,rgba(p.c,.25)],[4,rgba(p.c,.6)],[1.6,'#fff']].forEach(([w,c])=>{g.strokeStyle=c;g.lineWidth=w*this.u;g.beginPath();p.pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()});g.globalCompositeOperation='source-over';continue}
   g.save();g.translate(p.x,p.y);g.rotate(p.rot);if(p.flip)g.scale(Math.cos(p.age*p.flip+(p.ph||0)),1);D[p.k](g,p,s);g.restore()}
  g.globalAlpha=1;d.front&&d.front(g,this,this.t);g.restore();
  if(this.flash>.01){g.fillStyle=rgba(d.flashC||'#ffffff',Math.min(.85,this.flash));g.fillRect(0,0,W,H)}
 }
}

/* ---------- spawners ---------- */
function burst(S,x,y,o){const u=S.u,n=o.n||60,sp=(o.sp||120)*u;for(let i=0;i<n;i++){let a,v;
 if(o.shape==='ring'){a=i/n*TAU;v=sp}else if(o.shape==='heart'){const th=i/n*TAU,hx=16*Math.sin(th)**3,hy=-(13*Math.cos(th)-5*Math.cos(2*th)-2*Math.cos(3*th)-Math.cos(4*th));a=Math.atan2(hy,hx);v=sp*Math.hypot(hx,hy)/17}else if(o.shape==='star'){const th=i/n*TAU;a=th-Math.PI/2;v=sp*(.45+.55*Math.abs(Math.cos(th*2.5)))}else{a=R()*TAU;v=sp*(.35+.65*Math.sqrt(R()))}
 S.add({k:o.k||'streak',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,ay:(o.grav??40)*u,drag:o.drag??.35,s:(o.s||3)*u*(.7+R()*.6),c:o.cols[i%o.cols.length],life:(o.life||1.6)*(.75+R()*.5),add:1,trail:o.trail||0,tc:o.tc,tw:o.tw||0,ph:R()*6,fo:o.fo??.6,rot:R()*TAU,vr:(R()-.5)*(o.spin||0),flip:o.flip||0})}
 S.add({k:'spark',x,y,s:sp*.9,c:o.cols[0],life:.35,fi:.01,fo:.1,a:.9});if(o.ring!==false)S.add({k:'ring',x,y,s:sp*1.05,g0:.1,g1:1,c:o.cols[1]||o.cols[0],life:.6,fi:.01,fo:.2});}
function rise(S,x,y,dur,c){const u=S.u;S.add({k:'spark',x:x+(R()-.5)*6*u,y:S.H+5,vx:0,vy:-(S.H+5-y)/dur,s:3.2*u,c:c||'#fff1b0',life:dur,trail:70,tc:'#ffb020',fi:.01,fo:.97,add:1})}
function rain(S,key,dt,rate,mk){S.emit(key,rate,dt,mk)}
function spark(S,x,y,c,s,life){S.add({k:'spark',x,y,s:s*S.u,c,life:life||.4,fi:.02,fo:.2})}

/* ---------- audio (Web Audio, scheduled on the same timeline) ---------- */
let AC,MS,RV,NB;
function audio(){if(AC)return AC;AC=new (window.AudioContext||window.webkitAudioContext)();const cp=AC.createDynamicsCompressor();cp.connect(AC.destination);MS=AC.createGain();MS.gain.value=.7;MS.connect(cp);RV=AC.createConvolver();const L=AC.sampleRate*2.4,b=AC.createBuffer(2,L,AC.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<L;i++)d[i]=(R()*2-1)*(1-i/L)**2.6}RV.buffer=b;const rg=AC.createGain();rg.gain.value=.45;RV.connect(rg);rg.connect(cp);NB=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate);const nd=NB.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=R()*2-1;return AC}
function outp(n,w=.35){n.connect(MS);const g=AC.createGain();g.gain.value=w;n.connect(g);g.connect(RV)}
function env(t,a,d,pk){const g=AC.createGain();g.gain.setValueAtTime(1e-4,t);g.gain.exponentialRampToValueAtTime(pk,t+a);g.gain.exponentialRampToValueAtTime(1e-4,t+a+d);return g}
function tone(t,f,ty,a,d,pk,f2,w){const o=AC.createOscillator();o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+a+d);const g=env(t,a,d,pk);o.connect(g);outp(g,w);o.start(t);o.stop(t+a+d+.05)}
function noise(t,ft,f,q,a,d,pk,f2,w){const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const b=AC.createBiquadFilter();b.type=ft;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+a+d);b.Q.value=q;const g=env(t,a,d,pk);s.connect(b);b.connect(g);outp(g,w);s.start(t,R()*2);s.stop(t+a+d+.05)}
const SFX={
 boom(t,v=1){tone(t,120,'sine',.004,.9,.9*v,32,.2);noise(t,'lowpass',500,.7,.004,1.1,.7*v,70,.3)},
 whistle(t,d){tone(t,650,'sine',.06,d,.06,2300,.4)},
 crackle(t,d,n,v=1){for(let i=0;i<n;i++)noise(t+R()*d,'bandpass',2500+R()*4500,1.5,.001,.03,(.1+R()*.12)*v,0,.2)},
 ching(t,f=2600,v=1){tone(t,f,'sine',.002,.5,.14*v);tone(t,f*1.5,'sine',.002,.35,.07*v);tone(t,f*2.76,'sine',.002,.2,.05*v)},
 chime(t,m,v=.14){const f=mtof(m);tone(t,f,'sine',.003,1.4,v,0,.6);tone(t,f*2.01,'sine',.003,.6,v*.3,0,.6);tone(t,f*3.9,'sine',.003,.3,v*.12,0,.6)},
 bell(t,m,v=.12){const f=mtof(m);[[1,1,2],[2,.6,1.4],[2.4,.4,1],[3,.3,.8],[4.2,.2,.6],[.5,.3,2.4]].forEach(([r,g,d])=>tone(t,f*r,'sine',.002,d,v*g,0,.6))},
 pop(t,v=1){noise(t,'bandpass',1300,.8,.001,.07,.8*v,0,.2);tone(t,320,'sine',.001,.08,.4*v,80,.1)},
 whoosh(t,d,f0,f1,v=.4){noise(t,'bandpass',f0,1.1,d*.45,d*.55,v,f1,.4)},
 thunder(t,v=1){noise(t,'highpass',1800,.5,.001,.16,.9*v,0,.3);noise(t+.06,'lowpass',320,.5,.01,2.4,.9*v,55,.5)},
 dhol(t,v=1,slap){tone(t,98,'sine',.002,.3,.8*v,52,.15);if(slap)noise(t,'bandpass',1800,1,.001,.07,.3*v,0,.2)},
 pluck(t,m,v=.16){tone(t,mtof(m),'triangle',.002,1.3,v,0,.5);tone(t,mtof(m)*2,'sine',.002,.5,v*.3,0,.5)},
 harp(t,ns,gap,v=.14){ns.forEach((m,i)=>SFX.pluck(t+i*gap,m,v))},
 beat(t,v=1){tone(t,62,'sine',.006,.26,.9*v,44,.1);tone(t+.19,56,'sine',.006,.22,.65*v,40,.1)},
 brass(t,ns,d,v=.09){ns.forEach(m=>[-4,4].forEach(dt=>{const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=mtof(m);o.detune.value=dt;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(500,t);f.frequency.linearRampToValueAtTime(2600,t+.08);f.frequency.linearRampToValueAtTime(1500,t+d);const g=AC.createGain();g.gain.setValueAtTime(1e-4,t);g.gain.exponentialRampToValueAtTime(v,t+.05);g.gain.setValueAtTime(v,t+d*.8);g.gain.exponentialRampToValueAtTime(1e-4,t+d+.15);o.connect(f);f.connect(g);outp(g,.4);o.start(t);o.stop(t+d+.2)}))},
 pad(t,d,ns,v=.04){ns.forEach(m=>tone(t,mtof(m),'triangle',d*.35,d*.65,v,0,.7))},
 flute(t,ns,v=.1){let x=t;ns.forEach(([m,d])=>{const o=AC.createOscillator();o.type='sine';o.frequency.value=mtof(m);const l=AC.createOscillator();l.frequency.value=5.5;const lg=AC.createGain();lg.gain.value=mtof(m)*.012;l.connect(lg);lg.connect(o.frequency);const g=env(x,.05,d,v);o.connect(g);outp(g,.5);o.start(x);l.start(x);o.stop(x+d+.1);l.stop(x+d+.1);noise(x,'bandpass',mtof(m)*2,3,.02,.1,v*.3,0,.3);x+=d})},
 sizzle(t,d,v=.12){noise(t,'highpass',5000,.7,.1,d,v,0,.3)},
 roar(t,d,v=.5){noise(t,'bandpass',250,1,d*.7,.3,v,3500,.3)},
 zap(t,v=1){tone(t,1800,'sawtooth',.002,.25,.06*v,120,.3);noise(t,'highpass',3000,.6,.001,.12,.4*v,0,.3)},
 squeak(t){tone(t,880,'triangle',.03,.3,.07,1600,.3)},
 splash(t,v=1){noise(t,'bandpass',900,.6,.005,.35,.5*v,3000,.4);for(let i=0;i<6;i++)tone(t+.03+R()*.15,1200+R()*1800,'sine',.002,.08,.05*v,0,.3)},
 flutter(t,d,v=.05){const s=AC.createBufferSource();s.buffer=NB;s.loop=true;const b=AC.createBiquadFilter();b.type='bandpass';b.frequency.value=3000;const g=AC.createGain();g.gain.value=0;const l=AC.createOscillator();l.frequency.value=19;const lg=AC.createGain();lg.gain.value=v;l.connect(lg);lg.connect(g.gain);const e=env(t,.2,d,1);s.connect(b);b.connect(g);g.connect(e);outp(e,.3);s.start(t);l.start(t);s.stop(t+d+.3);l.stop(t+d+.3)},
 swell(t,d,ns,v=.05){ns.forEach(m=>[-6,6].forEach(dt=>{const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=mtof(m);o.detune.value=dt;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(400,t);f.frequency.linearRampToValueAtTime(2200,t+d);const g=env(t,d*.8,d*.4,v);o.connect(f);f.connect(g);outp(g,.6);o.start(t);o.stop(t+d*1.3)}))}
};
const PENTA=[72,74,76,79,81,84,86,88,91,93,96];

/* ---------- the 48 designs ---------- */
// ev: [time, visual(S)] ; snd: [time, (t)=>sound] — both lists use the same times.
const C=[];const def=(cel,code,name,desc,dur,bg,glow,build)=>{const d={cel,code,name,desc,dur,bg,glow,ev:[],snd:[]};build(d);d.ev.sort((a,b)=>a[0]-b[0]);C.push(d)};
const at=(d,t,v,s)=>{if(v)d.ev.push([t,v]);if(s)d.snd.push([t,s])};

const CELS=['Fireworks','Coin rain','Rose petals','Diya lights','Confetti cannon','Lightning','Crown drop','Peacock dance','Balloon party','Star shower','Treasure chest','Love hearts','Rocket launch','Holi colours','Golden rain','Butterflies'];

// W01 Fireworks
def(0,'W01-A','Grand finale','Shells whistle up and open into multi-colour peonies with trails; a three-shell finale lights the sky.',6,['#03041a','#160d3a'],'#ff3b6b',d=>{
 [[.6,.3,.32],[1.25,.7,.26],[1.85,.48,.45],[2.5,.25,.55],[3.05,.74,.5]].forEach(([t,x,y],i)=>{at(d,t-.55,S=>rise(S,x*S.W,y*S.H,.55),t0=>SFX.whistle(t0,.55));at(d,t,S=>burst(S,x*S.W,y*S.H,{cols:[FIRE[i%6],FIRE[(i+2)%6],'#fff'],n:70,sp:130}),t0=>{SFX.boom(t0,.8);SFX.crackle(t0+.4,.8,18)})});
 [[.3,.3],[.7,.28],[.5,.2]].forEach(([x,y],i)=>{at(d,3.6,S=>rise(S,x*S.W,y*S.H,.55),i?null:t0=>SFX.whistle(t0,.55));at(d,4.15+i*.08,S=>{burst(S,x*S.W,y*S.H,{cols:[FIRE[(i*2+1)%6],'#fff',FIRE[i]],n:90,sp:150,trail:1.5});S.shk=6*S.u;S.flash=.25},t0=>{SFX.boom(t0,1);SFX.crackle(t0+.35,1.2,30)})});
 at(d,.6,null,t0=>SFX.pad(t0,5,[60,67,72,76],.025))});
def(0,'W01-B','Golden willow','Slow gold shells that droop into long glittering willow trails, crackling as they fall.',6.5,['#05030c','#1c1206'],'#ffd34d',d=>{
 [[.7,.3,.3],[1.9,.7,.25],[3.1,.5,.38],[4.1,.35,.22]].forEach(([t,x,y],i)=>{at(d,t-.6,S=>rise(S,x*S.W,y*S.H,.6,'#ffe9a8'),t0=>SFX.whistle(t0,.6));at(d,t,S=>burst(S,x*S.W,y*S.H,{k:'spark',cols:GOLD,n:55,sp:95,drag:.5,grav:22,life:3,s:2.4,trail:4,tc:'#ffcf5a',fo:.5,ring:false}),t0=>{SFX.boom(t0,.75);SFX.crackle(t0+.6,2.2,45,.7);SFX.sizzle(t0+.4,2,.05)})});
 at(d,.4,null,t0=>SFX.pad(t0,6,[57,64,69],.03))});
def(0,'W01-C','Shaped shells','Shells burst into a heart, a ring with a core, a five-point star and a double-ring finale.',6,['#0a0322','#22093a'],'#ff7ad9',d=>{
 const S5=[['heart',.5,.36,['#ff4f7b','#ffc2d4']],['ring',.28,.3,['#3bf0ff','#b86bff']],['star',.72,.3,['#ffd23f','#fff']],['ring',.5,.4,['#4dff88','#ff8a3d']]];
 S5.forEach(([sh,x,y,cols],i)=>{const t=.7+i*1.05;at(d,t-.55,S=>rise(S,x*S.W,y*S.H,.55),t0=>SFX.whistle(t0,.55));at(d,t,S=>{burst(S,x*S.W,y*S.H,{shape:sh,cols,n:sh==='ring'?64:80,sp:sh==='heart'?95:110,drag:.4,grav:18,life:1.8});if(sh==='ring')burst(S,x*S.W,y*S.H,{shape:'ring',cols:[cols[1]],n:36,sp:55,drag:.4,grav:18,ring:false});if(i===3)S.shk=5*S.u},t0=>{SFX.boom(t0,.85);SFX.chime(t0+.05,[84,88,91,96][i]);SFX.crackle(t0+.5,.6,14)})})});

// W02 Coin rain
def(1,'W02-A','Jackpot cascade','Gold coins pour down, clink and pile up into a glittering heap — every clink in time.',6,['#120a02','#3a2606'],'#ffc933',d=>{
 for(let i=0;i<30;i++){const t=.15+i*.13+R()*.05,x=.08+R()*.84,vy=60+R()*60;at(d,t,S=>{const u=S.u,fl=S.H-14*u-R()*26*u;S.add({k:'coin',x:x*S.W,y:-14*u,vy:vy*u,ay:520*u,s:(9+R()*4)*u,life:6-t,floor:fl,bnc:.3,flip:9,ph:R()*6,rot:(R()-.5)*.6,vr:(R()-.5)*3,fo:.95})});
  const y0=-14,g=520,fl=300-14-13;const tl=(-vy+Math.sqrt(vy*vy+2*g*(fl-y0)))/g;at(d,t+tl,S=>spark(S,x*S.W,S.H-20*S.u,'#fff1b0',10,.3),t0=>SFX.ching(t0,2200+R()*1400))}
 at(d,0,null,t0=>{SFX.harp(t0,[72,76,79,84,88,91],.07,.1)})});
def(1,'W02-B','Coin fountain','Three surges of coins shoot up from the centre in a fountain and shower back down with sparkles.',5.5,['#140b00','#402a05'],'#ffd34d',d=>{
 [.2,1.6,3].forEach((t,k)=>{at(d,t,S=>{const u=S.u;for(let i=0;i<26;i++){const a=-Math.PI/2+(R()-.5)*1.1,v=(260+R()*140)*u;S.add({k:'coin',x:S.W/2,y:S.H+10*u,vx:Math.cos(a)*v,vy:Math.sin(a)*v,ay:380*u,s:(7+R()*5)*u,life:2.6,flip:10,ph:R()*6,vr:(R()-.5)*6,fo:.85});}for(let i=0;i<14;i++)S.add({k:'glit',x:S.W/2+(R()-.5)*40*u,y:S.H-10*u,vx:(R()-.5)*80*u,vy:-(200+R()*200)*u,ay:260*u,s:3*u,c:GOLD[i%4],life:1.6,add:1,tw:14})},t0=>{SFX.whoosh(t0,.5,600,3000,.35);for(let i=0;i<14;i++)SFX.ching(t0+.8+R()*1.1,2000+R()*1800,.8)});});
 at(d,.2,null,t0=>SFX.bell(t0,84,.1))});
def(1,'W02-C','Spinning gold','Big minted coins spin down slowly in 3D with shine sweeps and land in a row with a ring.',6,['#0f0a1c','#2b1c06'],'#ffd34d',d=>{
 for(let i=0;i<7;i++){const t=.3+i*.55,x=(i+.5)/7;at(d,t,S=>{const u=S.u;S.add({k:'coin',x:x*S.W,y:-24*u,vy:30*u,ay:140*u,s:18*u,life:6-t,floor:S.H-30*u,bnc:.25,flip:5,ph:i,fo:.95});});
  const g=140,vy=30,fl=300-30+24;const tl=(-vy+Math.sqrt(vy*vy+2*g*fl))/g;at(d,t+tl,S=>{burst(S,x*S.W,S.H-30*S.u,{k:'glit',cols:GOLD,n:12,sp:60,grav:60,life:.8,s:2.5,ring:true})},t0=>{SFX.ching(t0,1800+i*180,1.2);SFX.chime(t0+.02,PENTA[i+2],.06)})}
 at(d,0,null,t0=>SFX.pad(t0,5.5,[60,64,67,71],.03))});

// W03 Rose petals
def(2,'W03-A','Petal storm','Rose petals fall and get caught in a swirling storm in the middle, then settle down again.',7,['#2a0414','#5c0f2e'],'#ff7aa2',d=>{
 d.loop=(S,t,dt)=>rain(S,'p',dt,14,()=>{const u=S.u;S.add({k:'petal',x:R()*S.W,y:-10*u,vy:(40+R()*30)*u,s:(5+R()*4)*u,c:PINK[(R()*4)|0],life:7,wob:40*u,wf:2+R()*2,ph:R()*6,vr:(R()-.5)*3,flip:4,swirl:tt=>tt>1.6&&tt<4.2?Math.sin((tt-1.6)/2.6*Math.PI)*260*S.u:0,fo:.92})});
 at(d,1.6,null,t0=>{SFX.whoosh(t0,2.6,300,1400,.25);SFX.harp(t0+.2,[72,74,76,79,81,84,86,88,91,93],.09,.1)});
 [.5,1.2,4.6,5.4,6].forEach((t,i)=>at(d,t,S=>spark(S,(.2+R()*.6)*S.W,(.2+R()*.5)*S.H,'#ffd1de',14,.5),t0=>SFX.chime(t0,PENTA[i+4],.08)));
 at(d,0,null,t0=>SFX.pad(t0,6.5,[65,69,72,76],.03))});
def(2,'W03-B','Rose bloom','A rose opens in the centre, glows, then bursts its petals over the card to flutter down.',6,['#1e0410','#4a0b24'],'#ff4f7b',d=>{
 d.back=(g,S,t)=>{if(t>2.1)return;const o=Math.min(1,t/1.6),u=S.u;g.save();g.translate(S.W/2,S.H*.45);g.globalCompositeOperation='lighter';g.drawImage(glow('#ff4f7b'),-90*u*o,-90*u*o,180*u*o,180*u*o);g.globalCompositeOperation='source-over';for(let L=0;L<4;L++)for(let k=0;k<6;k++){g.save();g.rotate(k/6*TAU+L*.5+t*.2);g.translate(0,-(8+L*9)*u*o);D.petal(g,{c:PINK[L%4]},(10+L*6)*u*o);g.restore()}g.restore()};
 at(d,0,null,t0=>SFX.swell(t0,1.8,[65,69,72],.04));at(d,.2,null,t0=>SFX.harp(t0,[60,64,67,72,76,79],.22,.1));
 at(d,2.1,S=>{burst(S,S.W/2,S.H*.45,{k:'petal',cols:PINK,n:60,sp:150,drag:.4,grav:50,life:3.6,s:7,spin:4,flip:4,fo:.8});S.flash=.2;S.flashC='#ffc2d4'},t0=>{SFX.whoosh(t0,.8,800,3000,.3);SFX.chime(t0,84,.12);SFX.chime(t0+.12,88,.1);SFX.chime(t0+.24,91,.1)});
 [3,3.6,4.3,5].forEach((t,i)=>at(d,t,null,t0=>SFX.chime(t0,PENTA[6-i],.06)))});
def(2,'W03-C','Petal waterfall','A soft waterfall of petals pours from the top centre and fans out, with light rays behind.',6,['#2b0a1f','#140612'],'#ffc2d4',d=>{
 d.back=(g,S,t)=>{g.save();g.translate(S.W/2,-20*S.u);g.rotate(Math.sin(t*.4)*.1);g.globalCompositeOperation='lighter';for(let k=0;k<7;k++){g.rotate(.12);const gr=g.createLinearGradient(0,0,0,S.H);gr.addColorStop(0,'rgba(255,194,212,.18)');gr.addColorStop(1,'rgba(255,194,212,0)');g.fillStyle=gr;g.beginPath();g.moveTo(-6,0);g.lineTo(-30*S.u-k*4,S.H*1.1);g.lineTo(30*S.u+k*4,S.H*1.1);g.lineTo(6,0);g.fill()}g.restore()};
 d.loop=(S,t,dt)=>rain(S,'w',dt,26,()=>{const u=S.u,a=(R()-.5)*1.6;S.add({k:'petal',x:S.W/2+(R()-.5)*20*u,y:-8*u,vx:Math.sin(a)*90*u,vy:(50+R()*40)*u,ay:20*u,drag:.7,s:(4+R()*4)*u,c:PINK[(R()*4)|0],life:5,wob:25*u,wf:3,ph:R()*6,vr:(R()-.5)*4,flip:5,fo:.9})});
 for(let i=0;i<12;i++)at(d,.1+i*.45,null,t0=>SFX.pluck(t0,PENTA[[0,2,4,5,4,2,1,3,5,6,5,3][i]],.08));at(d,0,null,t0=>SFX.pad(t0,5.6,[65,72,76],.03))});

// W04 Diya lights
const diyaRow=(g,S,t,lit,n,y)=>{const u=S.u;for(let i=0;i<n;i++){const x=(i+.5)/n*S.W,on=t>=lit[i];g.save();g.translate(x,y);const s=14*u;g.fillStyle='#8a3b0b';g.beginPath();g.moveTo(-s,0);g.quadraticCurveTo(0,s*1.1,s,0);g.closePath();g.fill();g.fillStyle='#e0902a';g.fillRect(-s,-1.5*u,s*2,3*u);if(on){const f=1+Math.sin(t*22+i)*.12,k=Math.min(1,(t-lit[i])*6);g.globalCompositeOperation='lighter';g.drawImage(glow('#ff9a2e'),-34*u*k,-46*u*k,68*u*k,68*u*k);g.globalCompositeOperation='source-over';g.fillStyle='#ffb020';g.beginPath();g.ellipse(0,-9*u,3.5*u*k,8*u*f*k,0,0,TAU);g.fill();g.fillStyle='#fff6c8';g.beginPath();g.ellipse(0,-7*u,1.6*u*k,4*u*f*k,0,0,TAU);g.fill()}g.restore()}};
def(3,'W04-A','Diwali night','Seven diyas light one by one with a bell each, a glowing rangoli blooms and gold sparks drift down.',6,['#0d0614','#2a1206'],'#ff9a2e',d=>{
 const lit=[.3,.75,1.2,1.65,2.1,2.55,3];d.back=(g,S,t)=>{const u=S.u;if(t>3.2){const k=Math.min(1,(t-3.2)*1.2);g.save();g.translate(S.W/2,S.H*.42);g.rotate(t*.15);g.globalAlpha=k;for(let r=0;r<3;r++)for(let i=0;i<12;i++){g.save();g.rotate(i/12*TAU+r*.26);g.translate(0,-(22+r*22)*u);D.petal(g,{c:['#ff4f7b','#ffd23f','#22e06b'][r],c2:'#fff'},(7+r*2)*u*k);g.restore()}g.globalCompositeOperation='lighter';g.drawImage(glow('#ffb020'),-60*u,-60*u,120*u,120*u);g.restore()}diyaRow(g,S,t,lit,7,S.H-22*u)};
 lit.forEach((t,i)=>at(d,t,S=>{burst(S,(i+.5)/7*S.W,S.H-34*S.u,{k:'glit',cols:GOLD,n:10,sp:50,grav:-10,life:.9,s:2.4,ring:false})},t0=>{SFX.bell(t0,[72,74,76,79,81,84,86][i],.08);SFX.sizzle(t0,.15,.05)}));
 at(d,3.2,null,t0=>{SFX.bell(t0,60,.16);SFX.harp(t0+.1,[60,62,64,67,69,72],.12,.12)});
 d.loop=(S,t,dt)=>t>3.2&&rain(S,'g',dt,10,()=>S.add({k:'glit',x:R()*S.W,y:-4,vy:(30+R()*30)*S.u,s:2.2*S.u,c:GOLD[(R()*4)|0],life:4,add:1,tw:9}));
 at(d,0,null,t0=>SFX.pad(t0,5.5,[48,55,60],.03))});
def(3,'W04-B','Diya garland','A marigold garland swings across the top; its hanging diyas light left to right, each with a chime.',6,['#120612','#2b0d06'],'#ffb020',d=>{
 const lit=[.4,.9,1.4,1.9,2.4,2.9];d.back=(g,S,t)=>{const u=S.u,sw=Math.sin(t*1.6)*4*u;g.strokeStyle='#e8a628';g.lineWidth=2*u;g.beginPath();for(let k=0;k<=30;k++){const x=k/30*S.W,y=24*u+Math.sin(k/30*Math.PI)*38*u+sw*Math.sin(k/30*Math.PI);k?g.lineTo(x,y):g.moveTo(x,y);if(k%2===0){g.save();g.fillStyle=k%4?'#ff7a1a':'#ffd400';g.beginPath();g.arc(x,y,4.5*u,0,TAU);g.fill();g.restore()}}g.stroke();
  lit.forEach((l,i)=>{const fx=(i+.5)/6,x=fx*S.W,y=24*u+Math.sin(fx*Math.PI)*38*u,len=(40+(i%2)*28)*u,a=Math.sin(t*2.2+i)*.18;g.save();g.translate(x,y);g.rotate(a);g.strokeStyle='#e8a628';g.lineWidth=1.2*u;g.beginPath();g.moveTo(0,0);g.lineTo(0,len);g.stroke();g.translate(0,len+6*u);diyaRow(g,{W:0,H:0,u},t,[l],1,0);g.restore()})};
 d.back2=1;lit.forEach((t,i)=>at(d,t,null,t0=>{SFX.chime(t0,PENTA[i+3],.1);SFX.sizzle(t0,.12,.04)}));
 d.loop=(S,t,dt)=>rain(S,'g',dt,12,()=>S.add({k:'glit',x:R()*S.W,y:-4,vy:(30+R()*30)*S.u,s:2.2*S.u,c:GOLD[(R()*4)|0],life:4,add:1,tw:9}));
 at(d,3.4,null,t0=>{SFX.bell(t0,67,.14);SFX.bell(t0+.5,72,.1)});at(d,0,null,t0=>SFX.pad(t0,5.6,[55,62,67],.03))});
def(3,'W04-C','Sparklers','Three phuljhadi sparklers light one after another and spray crackling gold sparks.',6,['#07040c','#1a0b1f'],'#ffd34d',d=>{
 const on=[.3,1.2,2.1];d.back=(g,S,t)=>{const u=S.u;[.25,.5,.75].forEach((fx,i)=>{g.save();g.translate(fx*S.W,S.H);g.rotate((i-1)*.35);g.strokeStyle='#6b7280';g.lineWidth=3*u;g.beginPath();g.moveTo(0,0);g.lineTo(0,-120*u);g.stroke();if(t>on[i]&&t<5.6){g.globalCompositeOperation='lighter';g.drawImage(glow('#fff1b0'),-26*u,-146*u,52*u,52*u);g.globalCompositeOperation='source-over'}g.restore()})};
 d.loop=(S,t,dt)=>{[.25,.5,.75].forEach((fx,i)=>{if(t<on[i]||t>5.6)return;const a0=-Math.PI/2+(i-1)*.35,tipx=fx*S.W+Math.sin((i-1)*.35)*120*S.u,tipy=S.H-Math.cos((i-1)*.35)*120*S.u;rain(S,'s'+i,dt,110,()=>{const a=R()*TAU,v=(60+R()*140)*S.u;S.add({k:'streak',x:tipx,y:tipy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,ay:120*S.u,drag:.2,s:1.6*S.u,c:R()<.3?'#fff':GOLD[(R()*4)|0],life:.35+R()*.4,add:1,fo:.4,die:(S2,p)=>{if(R()<.12)for(let k=0;k<3;k++)S2.add({k:'glit',x:p.x,y:p.y,vx:(R()-.5)*60*S.u,vy:(R()-.5)*60*S.u,s:1.4*S.u,c:'#fff1b0',life:.2,add:1})}})})})};
 on.forEach((t,i)=>at(d,t,S=>burst(S,[.25,.5,.75][i]*S.W,S.H-118*S.u,{k:'glit',cols:['#fff','#ffd34d'],n:20,sp:70,life:.5,s:2,ring:false}),t0=>{SFX.whoosh(t0,.25,3000,6000,.3);SFX.sizzle(t0,5.3-t,.07);SFX.crackle(t0,5.3-t,40,.6)}));
 at(d,.3,null,t0=>SFX.bell(t0,79,.06))});

// W05 Confetti cannon
const cannon=(g,x,y,ang,rec,u)=>{g.save();g.translate(x,y);g.rotate(ang);g.translate(0,rec);const gr=g.createLinearGradient(-9*u,0,9*u,0);gr.addColorStop(0,'#1f2937');gr.addColorStop(.5,'#94a3b8');gr.addColorStop(1,'#1f2937');g.fillStyle=gr;g.fillRect(-9*u,-46*u,18*u,46*u);g.fillStyle='#f5b700';g.fillRect(-11*u,-50*u,22*u,7*u);g.fillStyle='#7c2d12';g.beginPath();g.arc(0,4*u,10*u,0,TAU);g.fill();g.restore()};
def(4,'W05-A','Twin cannons','Gold-rimmed cannons recoil and boom twice; confetti and ribbons arc up to the top and flutter down.',5.5,['#0c0a2a','#2a1260'],'#3bf0ff',d=>{
 const vs=[.3,2.3];d.back=(g,S,t)=>{const u=S.u;const r=vs.reduce((s,v)=>t>v&&t<v+.25?Math.sin((t-v)/.25*Math.PI)*8*u:s,0);cannon(g,26*u,S.H-14*u,.6,r,u);cannon(g,S.W-26*u,S.H-14*u,-.6,r,u)};
 vs.forEach((v,k)=>at(d,v,S=>{const u=S.u;[[1,30],[-1,S.W-30]].forEach(([dir,x0])=>{const mx=x0+dir*26*u,my=S.H-48*u;S.add({k:'spark',x:mx,y:my,s:40*u,c:'#fff1b0',life:.25,fi:.01});for(let i=0;i<4;i++)S.add({k:'smoke',x:mx,y:my,vx:dir*(20+R()*30)*u,vy:-(20+R()*30)*u,s:18*u,g0:.5,g1:2,c:'#cbd5e1',life:1.2,a:.5});for(let i=0;i<46;i++){const a=-Math.PI/2+dir*(.15+R()*.6),v=(330+R()*200)*u;S.add({k:i%5?'conf':'ribbon',x:mx,y:my,vx:Math.cos(a)*v,vy:Math.sin(a)*v,ay:300*u,drag:.25,s:(4+R()*3)*u,c:FIRE[i%6],life:3.4,flip:8+R()*6,ph:R()*6,vr:(R()-.5)*8,wob:30*u,wf:4,fo:.85})}});S.shk=5*u},t0=>{SFX.boom(t0,.7);SFX.pop(t0,1);SFX.whoosh(t0+.05,1.6,5000,2000,.12);SFX.crackle(t0+.3,1.6,30,.4);SFX.brass(t0+.25,[72+k*5,76+k*5,79+k*5],.5)}));
 at(d,1.2,null,t0=>SFX.brass(t0,[77,81,84],.7,.07))});
def(4,'W05-B','Confetti bomb','A fuse fizzes across, then a confetti bomb blows in the centre — flash, shockwave, streamers everywhere.',5,['#0e0726','#3a0f4a'],'#ff3b6b',d=>{
 d.back=(g,S,t)=>{const u=S.u;if(t<1.4){const x=S.W*.15+(S.W*.35)*(t/1.4);g.strokeStyle='#a16207';g.lineWidth=2*u;g.beginPath();g.moveTo(S.W*.15,S.H*.5);g.lineTo(S.W/2-14*u,S.H*.5);g.stroke();g.globalCompositeOperation='lighter';g.drawImage(glow('#ffb020'),x-10*u,S.H*.5-10*u,20*u,20*u);g.globalCompositeOperation='source-over';g.fillStyle='#1f2937';g.beginPath();g.arc(S.W/2,S.H*.5,16*u,0,TAU);g.fill();g.fillStyle='#ff3b6b';g.fillRect(S.W/2-4*u,S.H*.5-22*u,8*u,7*u)}};
 d.loop=(S,t,dt)=>{if(t<1.4){const x=S.W*.15+(S.W*.35)*(t/1.4);rain(S,'f',dt,60,()=>S.add({k:'glit',x,y:S.H*.5,vx:(R()-.5)*60*S.u,vy:-(20+R()*60)*S.u,ay:120*S.u,s:1.6*S.u,c:'#ffd34d',life:.3,add:1}))}};
 at(d,0,null,t0=>SFX.sizzle(t0,1.4,.1));
 at(d,1.4,S=>{burst(S,S.W/2,S.H*.5,{k:'conf',cols:FIRE,n:90,sp:260,drag:.3,grav:120,life:3,s:5,spin:10,flip:10,fo:.8});burst(S,S.W/2,S.H*.5,{k:'ribbon',cols:FIRE,n:16,sp:220,drag:.3,grav:120,life:3,s:6,ring:false});burst(S,S.W/2,S.H*.5,{k:'streak',cols:['#fff','#ffd23f'],n:30,sp:200,life:.8,ring:false});S.flash=.7;S.shk=10*S.u;for(let i=0;i<6;i++)S.add({k:'smoke',x:S.W/2,y:S.H*.5,vx:(R()-.5)*80*S.u,vy:(R()-.5)*80*S.u,s:26*S.u,g0:.5,g1:2.4,c:'#a5b4fc',life:1.6,a:.45})},t0=>{SFX.boom(t0,1.1);SFX.pop(t0,1.2);SFX.whoosh(t0+.05,2,6000,1800,.14);SFX.crackle(t0+.2,2,40,.5);SFX.brass(t0+.3,[72,76,79,84],.9,.08)})});
def(4,'W05-C','Ribbon rain','Curly ribbons and confetti tumble down across the whole card while party horns toot.',5.5,['#0a1430','#26145c'],'#ffd23f',d=>{
 d.loop=(S,t,dt)=>t<4.6&&rain(S,'r',dt,30,()=>{const u=S.u;S.add({k:R()<.35?'ribbon':'conf',x:R()*S.W,y:-10*u,vy:(60+R()*50)*u,ay:20*u,s:(4+R()*3)*u,c:FIRE[(R()*6)|0],life:4.5,flip:6+R()*6,ph:R()*6,vr:(R()-.5)*4,wob:35*u,wf:2+R()*2,fo:.9})});
 [.2,1.3,2.6].forEach((t,i)=>at(d,t,S=>S.flash=.08,t0=>{tone(t0,mtof(67+i*2),'square',.02,.35,.05,mtof(74+i*2),.3);SFX.pop(t0,.5)}));
 [[72,.2],[76,.2],[79,.2],[84,.4],[79,.2],[84,.6]].reduce((x,[m,dd])=>(at(d,x,null,t0=>tone(t0,mtof(m),'triangle',.003,.35,.12,0,.4)),x+dd),.5);
 at(d,0,null,t0=>SFX.whoosh(t0,4.5,4000,3000,.05))});

// W06 Lightning
function boltPts(x0,y0,x1,y1,n,j){const pts=[[x0,y0]];for(let i=1;i<n;i++){const f=i/n;pts.push([x0+(x1-x0)*f+(R()-.5)*j,y0+(y1-y0)*f+(R()-.5)*j*.3])}pts.push([x1,y1]);return pts}
def(5,'W06-A','Thunderstorm','Rain lashes down; bolts split the sky and strike the ground with a flash, a crack and rolling thunder.',5.5,['#03050c','#111a36'],'#a5f3fc',d=>{
 d.loop=(S,t,dt)=>rain(S,'r',dt,70,()=>S.add({k:'streak',x:R()*S.W*1.2,y:-10,vx:-60*S.u,vy:520*S.u,s:1.2*S.u,c:'#7dd3fc',life:.8,a:.4,add:1,fo:.9}));
 [[.4,.3],[1.5,.72],[2.4,.45],[3.5,.2],[3.65,.8]].forEach(([t,x],i)=>at(d,t,S=>{const gx=x*S.W,gy=S.H*.86;const pts=boltPts(gx+(R()-.5)*60*S.u,0,gx,gy,14,40*S.u);S.add({k:'bolt',pts,c:'#bae6fd',life:.35,fi:.01,fo:.3});if(R()<.8){const m=pts[6];S.add({k:'bolt',pts:boltPts(m[0],m[1],m[0]+(R()-.5)*120*S.u,m[1]+80*S.u,6,20*S.u),c:'#bae6fd',life:.25,fi:.01})}S.flash=.75;S.flashC='#dbeafe';S.shk=8*S.u;burst(S,gx,gy,{k:'streak',cols:['#fff','#fde047','#a5f3fc'],n:18,sp:110,grav:180,life:.6,s:2})},t0=>SFX.thunder(t0,i===4?.7:1)));
 at(d,0,null,t0=>SFX.whoosh(t0,5.2,2500,2000,.08))});
def(5,'W06-B','Electric arcs','Two plasma orbs crackle with live arcs between them, building up to a blinding discharge.',5,['#05021a','#1b0b3f'],'#a855f7',d=>{
 d.back=(g,S,t)=>{const u=S.u,y=S.H*.48,ax=S.W*.15,bx=S.W*.85,k=Math.min(1,t/3);[ax,bx].forEach(x=>{g.globalCompositeOperation='lighter';g.drawImage(glow('#a855f7'),x-30*u*(1+k),y-30*u*(1+k),60*u*(1+k),60*u*(1+k));g.drawImage(glow('#e9d5ff'),x-10*u,y-10*u,20*u,20*u);g.globalCompositeOperation='source-over'});if(t<3.3){const n=1+Math.floor(k*3);for(let j=0;j<n;j++){const pts=boltPts(ax,y,bx,y,16,(20+k*40)*u);g.globalCompositeOperation='lighter';g.lineJoin='round';[[8,'rgba(168,85,247,.25)'],[3,'rgba(216,180,254,.7)'],[1.2,'#fff']].forEach(([w,c])=>{g.strokeStyle=c;g.lineWidth=w*u;g.beginPath();pts.forEach(([x,yy],i)=>i?g.lineTo(x,yy):g.moveTo(x,yy));g.stroke()});g.globalCompositeOperation='source-over'}}};
 d.loop=(S,t,dt)=>t<3.3&&rain(S,'z',dt,20,()=>{const x=S.W*(.15+R()*.7);S.add({k:'glit',x,y:S.H*.48+(R()-.5)*30*S.u,vx:(R()-.5)*90*S.u,vy:(R()-.5)*90*S.u,s:2*S.u,c:'#e9d5ff',life:.4,add:1})});
 at(d,0,null,t0=>{const o=AC.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(60,t0);o.frequency.linearRampToValueAtTime(140,t0+3.3);const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(400,t0);f.frequency.linearRampToValueAtTime(2400,t0+3.3);const g=env(t0,1,2.3,.08);o.connect(f);f.connect(g);outp(g,.2);o.start(t0);o.stop(t0+3.4)});
 for(let i=0;i<10;i++)at(d,.2+i*.31,null,t0=>SFX.zap(t0,.6));
 at(d,3.3,S=>{S.flash=1;S.flashC='#f3e8ff';S.shk=12*S.u;burst(S,S.W/2,S.H*.48,{k:'streak',cols:['#fff','#d8b4fe','#a855f7'],n:70,sp:220,grav:20,life:1.2,s:2.4});for(let r=0;r<3;r++)S.add({k:'ring',x:S.W/2,y:S.H*.48,s:(120+r*50)*S.u,g0:.05,g1:1,c:'#c084fc',life:.6+r*.2,fi:.01})},t0=>{SFX.thunder(t0,.9);SFX.zap(t0,1.4);SFX.swell(t0+.1,1.2,[48,55,60],.05)})});
def(5,'W06-C','Neon strike','A neon bolt slams into the centre, rings of energy race out and violet sparks rain down.',5,['#08001a','#2a0040'],'#f0abfc',d=>{
 [[.5,.5],[2.2,.35],[2.35,.65],[3.6,.5]].forEach(([t,x],i)=>at(d,t,S=>{const gx=x*S.W,gy=S.H*.55;S.add({k:'bolt',pts:boltPts(gx,0,gx,gy,10,30*S.u),c:'#f0abfc',life:.4,fi:.01,fo:.35});S.flash=.45;S.flashC='#f5d0fe';S.shk=6*S.u;for(let r=0;r<3;r++)S.add({k:'ring',x:gx,y:gy,s:(70+r*40)*S.u,g0:.05,g1:1,c:['#f0abfc','#22d3ee','#a855f7'][r],life:.7+r*.15,fi:.01});burst(S,gx,gy,{k:'glit',cols:['#f0abfc','#22d3ee','#fff'],n:30,sp:140,grav:120,life:1.4,s:2.4,ring:false})},t0=>{SFX.zap(t0,1.5);tone(t0,110,'sawtooth',.005,.5,.12,40,.3);SFX.boom(t0,.6);SFX.chime(t0+.05,[84,88,91,96][i],.08)}));
 d.loop=(S,t,dt)=>rain(S,'n',dt,10,()=>S.add({k:'glit',x:R()*S.W,y:-5,vy:(40+R()*40)*S.u,s:2*S.u,c:R()<.5?'#f0abfc':'#22d3ee',life:3.5,add:1,tw:10}));
 at(d,0,null,t0=>SFX.pad(t0,4.6,[50,57,62],.035))});

// W07 Crown drop
def(6,'W07-A','Coronation','A beam of light opens and a jewelled crown descends into it, landing with a fanfare and golden rays.',6,['#120a00','#2e1c04'],'#ffd34d',d=>{
 d.back=(g,S,t)=>{const u=S.u,k=Math.min(1,t/.8);g.globalCompositeOperation='lighter';const gr=g.createLinearGradient(0,0,0,S.H);gr.addColorStop(0,`rgba(255,230,160,${.35*k})`);gr.addColorStop(1,'rgba(255,230,160,0)');g.fillStyle=gr;g.beginPath();g.moveTo(S.W/2-20*u,0);g.lineTo(S.W/2+20*u,0);g.lineTo(S.W/2+90*u,S.H);g.lineTo(S.W/2-90*u,S.H);g.fill();if(t>2.6){g.save();g.translate(S.W/2,S.H*.5);g.rotate(t*.3);const a=Math.min(1,(t-2.6)*2);for(let i=0;i<16;i++){g.rotate(TAU/16);g.fillStyle=`rgba(255,214,90,${.12*a})`;g.beginPath();g.moveTo(0,0);g.lineTo(-10*u,-200*u);g.lineTo(10*u,-200*u);g.fill()}g.restore()}g.globalCompositeOperation='source-over';
  const y=t<2.6?-50*u+(S.H*.5+50*u)*(1-(1-t/2.6)**2):S.H*.5,sc=t>2.6&&t<2.9?1+Math.sin((t-2.6)/.3*Math.PI)*.12:1;g.save();g.translate(S.W/2,y);g.scale(sc,sc);g.globalCompositeOperation='lighter';g.drawImage(glow('#ffd34d'),-60*u,-60*u,120*u,120*u);g.globalCompositeOperation='source-over';D.crown(g,{},34*u);g.restore()};
 at(d,0,null,t0=>{SFX.swell(t0,2.6,[60,64,67,72],.035);SFX.harp(t0+.3,[60,64,67,72,76,79,84],.3,.07)});
 at(d,2.6,S=>{S.shk=6*S.u;burst(S,S.W/2,S.H*.5,{k:'star5',cols:GOLD,n:26,sp:160,grav:80,life:1.8,s:5,spin:6,fo:.7});burst(S,S.W/2,S.H*.5,{k:'glit',cols:GOLD,n:40,sp:120,grav:40,life:1.6,s:2.4,ring:false})},t0=>{SFX.boom(t0,.6);SFX.bell(t0,72,.16);SFX.brass(t0+.05,[60,64,67,72],1.6,.09)});
 d.loop=(S,t,dt)=>t>2.6&&rain(S,'g',dt,14,()=>S.add({k:'glit',x:R()*S.W,y:-4,vy:(30+R()*40)*S.u,s:2.2*S.u,c:GOLD[(R()*4)|0],life:3.4,add:1,tw:9}))});
def(6,'W07-B','Crown rain','Golden crowns tumble down, land with a clang and bounce, each throwing a spray of gold.',5.5,['#1a1002','#060402'],'#ffd34d',d=>{
 for(let i=0;i<8;i++){const t=.2+i*.42,x=.1+((i*.37)%1)*.8,vy=40;at(d,t,S=>S.add({k:'crown',x:x*S.W,y:-20*S.u,vy:vy*S.u,ay:520*S.u,s:15*S.u,life:5.5-t,floor:S.H-22*S.u,bnc:.4,rot:(R()-.5)*.8,vr:(R()-.5)*4,fo:.95}));
  const g=520,fl=300-22+20,tl=(-vy+Math.sqrt(vy*vy+2*g*fl))/g,vl=vy+g*tl,tb=2*.4*vl/g;at(d,t+tl,S=>{burst(S,x*S.W,S.H-22*S.u,{k:'glit',cols:GOLD,n:14,sp:90,grav:160,life:.8,s:2.4})},t0=>{SFX.bell(t0,[79,81,84,86,88,84,81,91][i],.12);noise(t0,'bandpass',2500,1.5,.001,.08,.3,0,.2);SFX.ching(t0+tb,3200,.4)})}
 at(d,0,null,t0=>SFX.brass(t0,[67,72],.3,.07));at(d,3.8,null,t0=>SFX.brass(t0,[72,76,79,84],1.2,.08))});
def(6,'W07-C','Jewel crown','A crown spins in 3D at the centre while jewels orbit it, glinting on every pass.',6,['#0c0420','#2a0b3a'],'#b86bff',d=>{
 d.back=(g,S,t)=>{const u=S.u;g.save();g.translate(S.W/2,S.H*.48);g.globalCompositeOperation='lighter';g.drawImage(glow('#b86bff'),-90*u,-90*u,180*u,180*u);g.globalCompositeOperation='source-over';const pos=[];for(let i=0;i<6;i++){const a=t*1.6+i/6*TAU;pos.push([Math.cos(a)*95*u,Math.sin(a)*34*u,Math.sin(a),i])}pos.filter(p=>p[2]<0).forEach(p=>{g.save();g.translate(p[0],p[1]);D.gem(g,{c:['#38bdf8','#ff3b6b','#4dff88','#a66bff','#ffd23f','#ff9f43'][p[3]]},(7+p[2]*2)*u);g.restore()});g.save();g.scale(Math.cos(t*2),1);D.crown(g,{},36*u);g.restore();pos.filter(p=>p[2]>=0).forEach(p=>{g.save();g.translate(p[0],p[1]);D.gem(g,{c:['#38bdf8','#ff3b6b','#4dff88','#a66bff','#ffd23f','#ff9f43'][p[3]]},(8+p[2]*3)*u);g.restore()});g.restore()};
 for(let k=0;k<14;k++){const t=.2+k*TAU/1.6/6;if(t<5.6)at(d,t,S=>{const a=t*1.6+(k%6)/6*TAU;},t0=>SFX.chime(t0,PENTA[(k*3)%PENTA.length],.07))}
 d.loop=(S,t,dt)=>rain(S,'g',dt,10,()=>S.add({k:'glit',x:R()*S.W,y:-4,vy:(30+R()*30)*S.u,s:2*S.u,c:R()<.5?'#e9d5ff':'#ffd34d',life:3.5,add:1,tw:10}));
 at(d,0,null,t0=>{SFX.bell(t0,72,.12);SFX.pad(t0,5.6,[60,67,71,76],.03)})});

// W08 Peacock
const fan=(g,S,t,open,shake,glowing)=>{const u=S.u,n=15,L=Math.min(S.H*.62,160*u);g.save();g.translate(S.W/2,S.H*.96);for(let i=0;i<n;i++){const a=(-84+168*i/(n-1))*Math.PI/180*open+shake*(i%2?1:-1)*.05;g.save();g.rotate(a);g.translate(0,-L*.55);D.feather(g,{},L*.42);if(glowing>0){g.globalCompositeOperation='lighter';g.globalAlpha=glowing;g.drawImage(glow(i%2?'#22d3ee':'#ffd23f'),-14*u,-L*.42*.43-14*u-L*.0,28*u,28*u);g.globalAlpha=1;g.globalCompositeOperation='source-over'}g.restore()}const s=30*u;g.fillStyle='#1d4ed8';g.beginPath();g.ellipse(0,-s*.6,s*.38,s*.95,0,0,TAU);g.fill();g.fillStyle='#1e40af';g.beginPath();g.arc(0,-s*1.55,s*.3,0,TAU);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(s*.1,-s*1.6,s*.07,0,TAU);g.fill();g.fillStyle='#f59e0b';g.beginPath();g.moveTo(s*.28,-s*1.58);g.lineTo(s*.48,-s*1.52);g.lineTo(s*.28,-s*1.46);g.fill();g.restore()};
def(7,'W08-A','Peacock fan','The peacock fans its tail open with a whoosh, shimmers on every dhol beat, then folds it away.',6.5,['#032a2c','#021712'],'#22d3ee',d=>{
 const beats=[1.6,2.05,2.5,2.95,3.4,3.85,4.3,4.75];d.back=(g,S,t)=>{const o=t<.3?0:t<1.4?1-(1-(t-.3)/1.1)**3:t<5.4?1:Math.max(0,1-((t-5.4)/.9)**2);let sh=0,gl=.15;beats.forEach(b=>{if(t>b&&t<b+.3){sh+=Math.sin((t-b)/.3*Math.PI*3)*(1-(t-b)/.3);gl=Math.max(gl,1-(t-b)/.3)}});fan(g,S,t,o,sh,gl*o)};
 at(d,.3,null,t0=>{SFX.whoosh(t0,1.1,300,3500,.35);SFX.harp(t0,[62,66,69,74,78,81],.12,.1)});beats.forEach((b,i)=>at(d,b,S=>burst(S,S.W/2,S.H*.4,{k:'glit',cols:['#22d3ee','#ffd23f','#4dff88'],n:10,sp:150,grav:30,life:.8,s:2.2,ring:false}),t0=>SFX.dhol(t0,i%4?.6:.9,i%2)));
 at(d,1.6,null,t0=>SFX.flute(t0,[[76,.45],[79,.45],[81,.7],[79,.45],[76,.45],[74,.9]],.09));at(d,5.4,null,t0=>SFX.whoosh(t0,.9,3500,300,.3))});
def(7,'W08-B','Feather fall','Shimmering peacock feathers drift down slowly, swaying, their eyes catching the light.',6,['#03201f','#0b3b2c'],'#4dff88',d=>{
 d.loop=(S,t,dt)=>rain(S,'f',dt,3.2,()=>{const u=S.u;S.add({k:'feather',x:R()*S.W,y:-50*u,vy:(35+R()*20)*u,s:(16+R()*8)*u,life:6,wob:45*u,wf:1.3+R(),ph:R()*6,rot:(R()-.5)*.8,vr:(R()-.5)*.8,fo:.85})});
 d.loop2=1;const L=d.loop;d.loop=(S,t,dt)=>{L(S,t,dt);rain(S,'g',dt,8,()=>S.add({k:'glit',x:R()*S.W,y:-4,vy:(30+R()*30)*S.u,s:2*S.u,c:R()<.5?'#22d3ee':'#ffd23f',life:4,add:1,tw:10}))};
 at(d,.2,null,t0=>SFX.flute(t0,[[69,.5],[72,.5],[74,.7],[76,.5],[74,.5],[72,.6],[69,1.2]],.08));[.8,1.9,3,4.1,5.2].forEach((t,i)=>at(d,t,null,t0=>SFX.chime(t0,PENTA[[6,8,7,9,10][i]],.06)));at(d,0,null,t0=>SFX.pad(t0,5.6,[57,64,69],.03))});
def(7,'W08-C','Royal twirl','A royal peacock opens its tail over turning golden rays; a spiral of sparkles dances around it.',6,['#0a1240','#031f2e'],'#ffd23f',d=>{
 d.back=(g,S,t)=>{const u=S.u;g.save();g.translate(S.W/2,S.H*.96);g.rotate(t*.25);g.globalCompositeOperation='lighter';for(let i=0;i<18;i++){g.rotate(TAU/18);g.fillStyle='rgba(255,210,63,.07)';g.beginPath();g.moveTo(0,0);g.lineTo(-14*u,-260*u);g.lineTo(14*u,-260*u);g.fill()}g.restore();const o=t<.2?0:Math.min(1,1-(1-(t-.2)/1.2)**3);fan(g,S,t,o,Math.sin(t*6)*.4,.5+.5*Math.sin(t*4))};
 d.loop=(S,t,dt)=>rain(S,'s',dt,30,()=>{const a=S.t*3,r=(40+((S.t*40)%90))*S.u;S.add({k:'glit',x:S.W/2+Math.cos(a)*r,y:S.H*.55+Math.sin(a)*r*.5,vy:20*S.u,s:2.4*S.u,c:['#ffd23f','#22d3ee','#4dff88'][(R()*3)|0],life:1,add:1,tw:12})});
 at(d,.2,null,t0=>SFX.whoosh(t0,1.2,300,3500,.3));for(let i=0;i<10;i++)at(d,.5+i*.5,null,t0=>{SFX.pluck(t0,[62,69,74,72,69,67,69,74,76,74][i],.13);SFX.dhol(t0,i%2?.4:.7,i%3===2)})});

// W09 Balloons
def(8,'W09-A','Balloon release','A bunch of shiny balloons is let go and floats up, swaying, to a bouncy tune.',6,['#120a3a','#4b1a7a'],'#ff7ad9',d=>{
 d.loop=(S,t,dt)=>t<4.4&&rain(S,'b',dt,4.5,()=>{const u=S.u;S.add({k:'balloon',x:(.1+R()*.8)*S.W,y:S.H+30*u,vy:-(55+R()*30)*u,s:(11+R()*5)*u,c:['#ff3b6b','#3bf0ff','#ffd23f','#b86bff','#4dff88','#ff8a3d'][(R()*6)|0],life:6,wob:20*u,wf:1.5,ph:R()*6,rot:0,fo:.9})});
 at(d,.1,null,t0=>SFX.squeak(t0));[[72,.25],[76,.25],[79,.25],[76,.25],[84,.5],[79,.25],[81,.25],[84,.75],[88,.25],[84,.25],[81,.25],[79,.25],[76,.5],[84,.8]].reduce((x,[m,dd])=>(at(d,x,null,t0=>{tone(t0,mtof(m),'sine',.003,.4,.12,0,.3);tone(t0,mtof(m)*4,'sine',.003,.12,.03)}),x+dd),.4)});
def(8,'W09-B','Pop party','Balloons rise and pop at the top, one after another, each into a burst of confetti.',6,['#1a0b3f','#3b0e5c'],'#ffd23f',d=>{
 const pops=[[1.2,.25,.3],[1.8,.7,.25],[2.4,.45,.38],[3,.2,.22],[3.5,.8,.35],[4,.55,.2]];
 pops.forEach(([tp,x,y],i)=>{const riseT=1.1;at(d,tp-riseT,S=>{S.add({k:'balloon',x:x*S.W,y:S.H+20*S.u,vy:-(S.H+20*S.u-y*S.H)/riseT,s:14*S.u,c:['#ff3b6b','#3bf0ff','#ffd23f','#b86bff','#4dff88','#ff8a3d'][i],life:riseT,fo:.99,fi:.02,wob:10*S.u,wf:3})},t0=>SFX.squeak(t0));
  at(d,tp,S=>{burst(S,x*S.W,y*S.H,{k:'conf',cols:FIRE,n:30,sp:150,grav:140,drag:.35,life:2.4,s:4,flip:10,spin:8,fo:.8});S.flash=.08},t0=>{SFX.pop(t0,1.2);SFX.chime(t0+.02,PENTA[i+3],.08);SFX.whoosh(t0,.5,5000,2500,.08)})})});
def(8,'W09-C','Heart balloons','A bunch of heart balloons tied together floats up gently, glitter falling from it, to a music box.',6,['#2a0618','#5a0f3a'],'#ff7aa2',d=>{
 d.back=(g,S,t)=>{const u=S.u,cy=S.H+60*u-t*55*u,cx=S.W/2+Math.sin(t*1.2)*14*u;const hs=[[-36,-70,'#ff4f7b'],[0,-92,'#e11d48'],[36,-70,'#ff7aa2'],[-20,-40,'#ffc2d4'],[22,-42,'#ff4f7b']];hs.forEach(([dx,dy,c],i)=>{const x=cx+dx*u+Math.sin(t*2+i)*4*u,y=cy+dy*u;g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;g.beginPath();g.moveTo(x,y+8*u);g.lineTo(cx,cy+30*u);g.stroke();g.save();g.translate(x,y);g.rotate(Math.sin(t*2+i)*.1);D.heart(g,{c},20*u);g.restore()});g.fillStyle='#ffd23f';g.beginPath();g.arc(cx,cy+30*u,3*u,0,TAU);g.fill()};
 d.loop=(S,t,dt)=>rain(S,'g',dt,14,()=>{const cx=S.W/2+Math.sin(t*1.2)*14*S.u,cy=S.H+60*S.u-t*55*S.u-50*S.u;S.add({k:'glit',x:cx+(R()-.5)*90*S.u,y:cy,vy:(40+R()*40)*S.u,s:2*S.u,c:R()<.5?'#ffd1de':'#ffd23f',life:2.5,add:1,tw:10})});
 [[84,.3],[88,.3],[86,.3],[84,.6],[79,.3],[81,.3],[84,.6],[88,.3],[91,.3],[88,.3],[86,.6],[84,1]].reduce((x,[m,dd])=>(at(d,x,null,t0=>SFX.chime(t0,m,.1)),x+dd),.3);at(d,0,null,t0=>SFX.pad(t0,5.6,[60,65,69],.03))});

// W10 Star shower
def(9,'W10-A','Meteor shower','Bright meteors streak down the night with long glowing tails; stars twinkle with a chime.',5,['#01030f','#0b1640'],'#a5f3fc',d=>{
 for(let i=0;i<14;i++){const t=.1+i*.3+R()*.1,x=-.1+R()*.7;at(d,t,S=>{const u=S.u;S.add({k:'streak',x:x*S.W,y:-10*u,vx:220*u,vy:300*u,s:3.4*u,c:['#fff','#a5f3fc','#fde68a'][i%3],life:1.1,add:1,trail:40,tc:'#bae6fd',fo:.6})},i%2?null:t0=>SFX.whoosh(t0,.6,6000,1500,.12))}
 for(let i=0;i<8;i++){const t=.3+i*.55;at(d,t,S=>{const x=(.1+R()*.8)*S.W,y=(.08+R()*.5)*S.H;S.add({k:'star5',x,y,s:7*S.u,c:'#fff',life:.6,g0:.2,g1:1.2,fi:.3,fo:.5,vr:2});spark(S,x,y,'#bae6fd',16,.6)},t0=>SFX.chime(t0,PENTA[(i*2)%11]+12,.08))}
 d.loop=(S,t,dt)=>{if(!S.st.bg){S.st.bg=1;for(let i=0;i<40;i++)S.add({k:'glit',x:R()*S.W,y:R()*S.H,s:1.4*S.u,c:'#fff',life:5,add:1,tw:3+R()*4,ph:R()*6,fi:.02,fo:.95})}};
 at(d,0,null,t0=>SFX.pad(t0,4.6,[60,64,67,71],.03))});
def(9,'W10-B','Galaxy spiral','Stars pour out of a glowing core in turning spiral arms, a slow cosmic swirl.',6,['#04010f','#1a0b3f'],'#b86bff',d=>{
 d.back=(g,S,t)=>{g.globalCompositeOperation='lighter';const u=S.u,s=(50+Math.sin(t*3)*6)*u;g.drawImage(glow('#e9d5ff'),S.W/2-s,S.H/2-s,s*2,s*2);g.drawImage(glow('#b86bff'),S.W/2-s*2,S.H/2-s*2,s*4,s*4);g.globalCompositeOperation='source-over'};
 d.loop=(S,t,dt)=>rain(S,'g',dt,90,()=>{const arm=(R()*3)|0,a=t*1.4+arm*TAU/3+R()*.3,v=(40+R()*40)*S.u;S.add({k:'glit',x:S.W/2,y:S.H/2,vx:Math.cos(a)*v,vy:Math.sin(a)*v,swirl:()=>70*S.u,s:(1.6+R()*1.6)*S.u,c:['#fff','#e9d5ff','#a5f3fc','#fde68a'][(R()*4)|0],life:2.4,add:1,tw:8,ph:R()*6})});
 at(d,0,null,t0=>SFX.swell(t0,2,[57,64,69,76],.03));for(let i=0;i<12;i++)at(d,.4+i*.42,null,t0=>SFX.chime(t0,PENTA[i%11]+(i>5?12:0),.06))});
def(9,'W10-C','Wishing star','One great shooting star crosses the sky with a glitter tail, then bursts into a falling star rain.',5.5,['#020316','#101a4a'],'#fde68a',d=>{
 at(d,.2,S=>{const u=S.u;S.add({k:'star5',x:-20*u,y:S.H*.2,vx:(S.W+40*u)/1.6*.62,vy:S.H*.25/1.6,s:12*u,c:'#fff3b0',life:1.6,vr:3,trail:80,tc:'#fde68a',fo:.98});},t0=>{SFX.whoosh(t0,1.6,1500,6000,.25);SFX.harp(t0,[72,76,79,84,88,91,96],.2,.08)});
 at(d,1.8,S=>{const x=S.W*.62,y=S.H*.45;burst(S,x,y,{k:'star5',cols:['#fff3b0','#fde68a','#fff'],n:30,sp:150,grav:90,drag:.5,life:2.6,s:5,spin:4});S.flash=.35;S.flashC='#fef3c7'},t0=>{SFX.boom(t0,.5);SFX.bell(t0,84,.14);for(let i=0;i<10;i++)SFX.chime(t0+.2+i*.22,PENTA[10-i],.07)});
 d.loop=(S,t,dt)=>t>1.9&&rain(S,'s',dt,12,()=>S.add({k:'star5',x:R()*S.W,y:-8,vy:(50+R()*40)*S.u,s:(3+R()*3)*S.u,c:R()<.5?'#fff':'#fde68a',life:3,vr:2}))});

// W11 Treasure chest
const chest=(g,S,x,y,s,lid,shake)=>{g.save();g.translate(x+shake,y);g.fillStyle='#7c3f12';g.fillRect(-s,-s*.2,s*2,s*1.1);g.fillStyle='#f5b700';g.fillRect(-s,-s*.2,s*2,s*.14);g.fillRect(-s*.55,-s*.2,s*.14,s*1.1);g.fillRect(s*.41,-s*.2,s*.14,s*1.1);g.save();g.translate(0,-s*.2);g.scale(1,Math.cos(lid));g.fillStyle='#9a5218';g.beginPath();g.moveTo(-s,0);g.quadraticCurveTo(0,-s*1.1,s,0);g.closePath();g.fill();g.fillStyle='#f5b700';g.fillRect(-s,-s*.08,s*2,s*.12);g.restore();g.fillStyle='#ffd34d';g.fillRect(-s*.14,-s*.18,s*.28,s*.34);g.restore()};
def(10,'W11-A','Chest blast','The chest rattles three times, then blasts open: golden rays, a flash and a fountain of gems and coins.',5,['#1c0f02','#3d2206'],'#ffb020',d=>{
 const R3=[.3,.75,1.2],O=1.6;d.back=(g,S,t)=>{const u=S.u;if(t>O){g.save();g.translate(S.W/2,S.H*.6);g.rotate(t*.4);g.globalCompositeOperation='lighter';for(let i=0;i<14;i++){g.rotate(TAU/14);g.fillStyle='rgba(255,214,90,.1)';g.beginPath();g.moveTo(0,0);g.lineTo(-16*u,-240*u);g.lineTo(16*u,-240*u);g.fill()}g.restore()}let sh=0;R3.forEach(r=>{if(t>r&&t<r+.2)sh=Math.sin((t-r)*60)*4*u});chest(g,S,S.W/2,S.H*.68,46*u,t>O?Math.min(1.3,(t-O)*6):0,sh)};
 R3.forEach(r=>at(d,r,null,t0=>{tone(t0,90,'sine',.002,.12,.5,50);noise(t0,'bandpass',900,2,.001,.08,.4,0,.1);for(let k=0;k<3;k++)SFX.ching(t0+.02+k*.03,2800+k*300,.3)}));
 at(d,O,S=>{S.flash=.6;S.flashC='#fff1b0';S.shk=10*S.u;const u=S.u;for(let i=0;i<50;i++){const a=-Math.PI/2+(R()-.5)*1.6,v=(220+R()*220)*u;S.add({k:i%3?'gem':'coin',x:S.W/2,y:S.H*.62,vx:Math.cos(a)*v,vy:Math.sin(a)*v,ay:380*u,s:(5+R()*5)*u,c:['#38bdf8','#ff3b6b','#4dff88','#a66bff'][i%4],life:3,vr:(R()-.5)*10,flip:i%3?0:10,fo:.85})}burst(S,S.W/2,S.H*.6,{k:'glit',cols:GOLD,n:40,sp:200,grav:80,life:1.4,s:2.6})},t0=>{SFX.boom(t0,1);SFX.swell(t0,1.4,[60,64,67,71,74],.05);for(let i=0;i<24;i++)SFX.ching(t0+.2+R()*2.2,2000+R()*2000,.8)})});
def(10,'W11-B','Gem fountain','A sparkling fountain of jewels plays from the bottom, each gem catching the light as it falls back.',5.5,['#06132a','#140a3a'],'#38bdf8',d=>{
 d.loop=(S,t,dt)=>t<4.4&&rain(S,'g',dt,24,()=>{const u=S.u,a=-Math.PI/2+(R()-.5)*.8,v=(300+R()*120)*u;S.add({k:'gem',x:S.W/2+(R()-.5)*12*u,y:S.H+8*u,vx:Math.cos(a)*v,vy:Math.sin(a)*v,ay:420*u,s:(5+R()*4)*u,c:['#38bdf8','#ff3b6b','#4dff88','#a66bff','#ffd23f'][(R()*5)|0],life:2.2,vr:(R()-.5)*8,fo:.85,die:(S2,p)=>{}})});
 d.back=(g,S,t)=>{g.globalCompositeOperation='lighter';g.drawImage(glow('#38bdf8'),S.W/2-60*S.u,S.H-60*S.u,120*S.u,120*S.u);g.globalCompositeOperation='source-over'};
 at(d,0,null,t0=>SFX.whoosh(t0,4.4,800,1600,.12));for(let i=0;i<16;i++)at(d,.3+i*.26,null,t0=>SFX.chime(t0,PENTA[(i*4)%11]+12,.06));at(d,0,null,t0=>SFX.pad(t0,5,[57,64,69,73],.03))});
def(10,'W11-C','Golden glow','The lid lifts slowly, golden light pours out and gems float up glittering in the beams.',6,['#120a02','#2b1704'],'#ffd34d',d=>{
 d.back=(g,S,t)=>{const u=S.u,lid=Math.min(1.25,Math.max(0,(t-.4)/1.6)*1.25);g.globalCompositeOperation='lighter';const k=lid/1.25;for(let i=0;i<5;i++){const gr=g.createLinearGradient(0,S.H*.6,0,0);gr.addColorStop(0,`rgba(255,214,90,${.28*k})`);gr.addColorStop(1,'rgba(255,214,90,0)');g.fillStyle=gr;g.beginPath();g.moveTo(S.W/2-30*u,S.H*.6);g.lineTo(S.W/2+30*u,S.H*.6);g.lineTo(S.W/2+(i-2)*50*u+40*u,0);g.lineTo(S.W/2+(i-2)*50*u-40*u,0);g.fill()}g.globalCompositeOperation='source-over';chest(g,S,S.W/2,S.H*.7,48*u,lid,0)};
 d.loop=(S,t,dt)=>t>1.5&&t<5&&rain(S,'g',dt,6,()=>{const u=S.u;S.add({k:'gem',x:S.W/2+(R()-.5)*60*u,y:S.H*.6,vx:(R()-.5)*30*u,vy:-(40+R()*30)*u,s:(5+R()*4)*u,c:['#38bdf8','#ff3b6b','#4dff88','#a66bff'][(R()*4)|0],life:3,vr:(R()-.5)*2,wob:15*u,wf:2,trail:6,tc:'#fff1b0'})});
 at(d,.4,null,t0=>{noise(t0,'bandpass',300,4,.3,1.2,.15,600,.2);SFX.swell(t0+.6,2.2,[60,64,67,72,76],.04)});at(d,1.8,null,t0=>{SFX.bell(t0,79,.12);SFX.harp(t0+.2,[72,76,79,84,88,91,96],.25,.08)})});

// W12 Hearts
def(11,'W12-A','Heartbeat','A big glossy heart beats lub-dub; on every beat a ring of little hearts flies out.',5,['#2a0412','#6b0f2c'],'#ff4f7b',d=>{
 const B=[.3,1.5,2.7,3.9];d.back=(g,S,t)=>{const u=S.u;let k=0;B.forEach(b=>{const x=t-b;if(x>0&&x<.2)k+=Math.sin(x/.2*Math.PI)*.2;if(x>.19&&x<.37)k+=Math.sin((x-.19)/.18*Math.PI)*.1});g.save();g.translate(S.W/2,S.H*.5);g.globalCompositeOperation='lighter';g.globalAlpha=.4+k*2.5;g.drawImage(glow('#ff4f7b'),-120*u,-120*u,240*u,240*u);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.scale(1+k,1+k);D.heart(g,{c:'#e11d48'},62*u);g.restore()};
 B.forEach(b=>at(d,b,S=>{burst(S,S.W/2,S.H*.48,{k:'heart',shape:'ring',cols:PINK,n:14,sp:130,drag:.5,grav:10,life:1.4,s:6});S.add({k:'ring',x:S.W/2,y:S.H*.48,s:120*S.u,g0:.2,g1:1,c:'#ffc2d4',life:.7,fi:.01})},t0=>{SFX.beat(t0);SFX.whoosh(t0,.5,1200,3000,.06)}));
 [[76,.6],[79,.6],[84,1.2],[81,.6],[79,1.2]].reduce((x,[m,dd])=>(at(d,x,null,t0=>SFX.chime(t0,m,.07)),x+dd),.5);at(d,0,null,t0=>SFX.pad(t0,4.6,[53,60,65],.035))});
def(11,'W12-B','Heart rain','Glossy hearts rain down, tumbling and flipping, each landing in time with a music-box note.',5.5,['#3a0414','#7a1036'],'#ffc2d4',d=>{
 for(let i=0;i<20;i++){const t=.1+i*.22,x=.06+R()*.88;at(d,t,S=>S.add({k:'heart',x:x*S.W,y:-12*S.u,vy:(90+R()*30)*S.u,ay:60*S.u,s:(7+R()*5)*S.u,c:PINK[i%4],life:4,flip:4,ph:R()*6,wob:20*S.u,wf:2,fo:.9}),t0=>SFX.chime(t0,[84,88,91,88,86,84,79,81,84,86,88,91,93,91,88,86,84,81,79,84][i],.08))}
 at(d,0,null,t0=>SFX.pad(t0,5,[53,60,65,69],.035))});
def(11,'W12-C','Heart explosion','A heart swells and glows, then bursts into a shower of little hearts and sparkles.',5,['#26030f','#5a0a26'],'#ff4f7b',d=>{
 d.back=(g,S,t)=>{if(t>1.6)return;const u=S.u,k=t/1.6,s=(30+k*40)*u*(1+Math.sin(t*20)*.03*k);g.save();g.translate(S.W/2+(R()-.5)*k*4*u,S.H*.48);g.globalCompositeOperation='lighter';g.drawImage(glow('#ff7aa2'),-s*2,-s*2,s*4,s*4);g.globalCompositeOperation='source-over';D.heart(g,{c:'#e11d48'},s);g.restore()};
 at(d,0,null,t0=>{SFX.swell(t0,1.6,[53,60,65,69],.05);noise(t0,'bandpass',400,2,1.4,.2,.1,3000,.2)});
 at(d,1.6,S=>{S.flash=.5;S.flashC='#ffd1de';S.shk=8*S.u;burst(S,S.W/2,S.H*.48,{k:'heart',cols:PINK,n:44,sp:200,drag:.45,grav:90,life:2.8,s:7,spin:4,flip:3});burst(S,S.W/2,S.H*.48,{k:'glit',cols:['#fff','#ffc2d4'],n:40,sp:160,grav:50,life:1.6,s:2.4,ring:false})},t0=>{SFX.boom(t0,.8);SFX.pop(t0,1);for(let i=0;i<8;i++)SFX.chime(t0+.15+i*.18,PENTA[10-i],.08)})});

// W13 Rockets
const launch=(d,t,x,y,climb,cols,shape)=>{at(d,t,S=>{const u=S.u;const p=S.add({k:'rocket',x:x*S.W,y:S.H+20*u,vy:-(S.H+20*u-y*S.H)/climb,s:9*u,life:climb,fo:.99,fi:.01,trail:40,tc:'#ffb020'});},t0=>SFX.roar(t0,climb,.35));
 for(let k=0;k<6;k++)at(d,t+climb*k/6,S=>{const yy=S.H+20*S.u-(S.H+20*S.u-y*S.H)*k/6;S.add({k:'smoke',x:x*S.W,y:yy+14*S.u,vx:(R()-.5)*20*S.u,vy:10*S.u,s:12*S.u,g0:.6,g1:2.2,c:'#94a3b8',life:1.4,a:.45})});
 at(d,t+climb,S=>{burst(S,x*S.W,y*S.H,{cols,n:shape?70:80,sp:140,shape});S.flash=.12},t0=>{SFX.boom(t0,.9);SFX.crackle(t0+.3,.9,22)})};
def(12,'W13-A','Rocket barrage','Six rockets fire in quick succession, roaring up on smoke trails and bursting in colour.',5.5,['#02030f','#151a45'],'#ff8a3d',d=>{[[.1,.2,.3],[.5,.8,.26],[.9,.4,.4],[1.3,.62,.2],[1.7,.3,.5],[2.1,.7,.45]].forEach(([t,x,y],i)=>launch(d,t,x,y,.7,[FIRE[i],FIRE[(i+3)%6],'#fff']))});
def(12,'W13-B','Mega rocket','One huge rocket climbs on a thick smoke plume and erupts into a giant three-layer burst.',6,['#03020c','#1d1240'],'#ffd23f',d=>{
 const tb=2.2;at(d,.2,S=>{const u=S.u;S.add({k:'rocket',x:S.W/2,y:S.H+30*u,vy:-(S.H+30*u-S.H*.35)/2,s:16*u,life:2,fo:.99,fi:.01,trail:90,tc:'#ff8a3d'})},t0=>{SFX.roar(t0,2,.6);tone(t0,50,'sawtooth',.3,1.7,.08,90,.2)});
 d.loop=(S,t,dt)=>t>.2&&t<tb&&rain(S,'sm',dt,26,()=>{const y=S.H+30*S.u-(S.H+30*S.u-S.H*.35)*((t-.2)/2);S.add({k:'smoke',x:S.W/2+(R()-.5)*10*S.u,y:y+26*S.u,vx:(R()-.5)*40*S.u,vy:20*S.u,s:16*S.u,g0:.6,g1:2.6,c:'#94a3b8',life:2,a:.4})});
 at(d,tb,S=>{const x=S.W/2,y=S.H*.35;burst(S,x,y,{cols:['#ffd23f','#fff'],n:110,sp:190,trail:3});burst(S,x,y,{cols:['#ff3b6b'],n:60,sp:120,shape:'ring',ring:false});burst(S,x,y,{cols:['#3bf0ff'],n:40,sp:70,shape:'ring',ring:false});S.flash=.6;S.shk=12*S.u},t0=>{SFX.boom(t0,1.3);SFX.boom(t0+.08,.8);SFX.crackle(t0+.4,1.6,60);SFX.brass(t0+.1,[60,67,72,76],1.4,.08)})});
def(12,'W13-C','Ring rockets','Rockets burst into perfect rings inside rings, each with a bright chime.',5.5,['#020418','#0f1a4a'],'#3bf0ff',d=>{[[.1,.3,.3],[.9,.7,.28],[1.7,.5,.45],[2.5,.25,.5],[3.1,.75,.42]].forEach(([t,x,y],i)=>{launch(d,t,x,y,.7,[FIRE[(i+2)%6]],'ring');at(d,t+.7,S=>{burst(S,x*S.W,y*S.H,{cols:[FIRE[(i+4)%6]],n:40,sp:80,shape:'ring',ring:false});burst(S,x*S.W,y*S.H,{cols:['#fff'],n:24,sp:40,shape:'ring',ring:false})},t0=>SFX.chime(t0+.03,PENTA[i*2],.1))})});

// W14 Holi
const powder=(S,x,y,c,n=6)=>{const u=S.u;for(let i=0;i<n;i++)S.add({k:'cloud',x:x+(R()-.5)*30*u,y:y+(R()-.5)*20*u,vx:(R()-.5)*70*u,vy:(R()-.5)*50*u-10*u,drag:.4,s:30*u,g0:.3,g1:2.4,c,life:2.4,a:.75,fi:.04,fo:.4});burst(S,x,y,{k:'spark',cols:[c,'#fff'],n:26,sp:170,grav:160,life:1.1,s:2.4,ring:false})};
def(13,'W14-A','Colour throw','Fistfuls of gulal are thrown at five spots — clouds bloom and specks fly on a dhol beat.',5.5,['#1a0a24','#2a0a3a'],'#ff2e93',d=>{
 for(let t=0,i=0;t<5;t+=.25,i++)at(d,t,null,t0=>SFX.dhol(t0,i%4?.45:.8,i%2));[[.3,.3,.35],[1.1,.7,.3],[1.9,.4,.62],[2.7,.75,.65],[3.5,.5,.45]].forEach(([t,x,y],i)=>at(d,t,S=>{powder(S,x*S.W,y*S.H,HOLI[i]);S.flash=.12;S.flashC=HOLI[i]},t0=>{noise(t0,'lowpass',900,.6,.005,.6,.6,200,.3);SFX.whoosh(t0,.4,800,3000,.15);tone(t0+.05,mtof(84+i*2),'sine',.04,.25,.05,mtof(89+i*2),.4)}))});
def(13,'W14-B','Gulal rain','Coloured powder pours from the sky in soft clouds and bright specks, tinting the whole card.',5.5,['#20061f','#0a1a3a'],'#ffd400',d=>{
 d.loop=(S,t,dt)=>{rain(S,'c',dt,6,()=>S.add({k:'cloud',x:R()*S.W,y:-30*S.u,vy:(50+R()*30)*S.u,s:34*S.u,g0:.6,g1:1.6,c:HOLI[(R()*6)|0],life:5,a:.55,fo:.8}));rain(S,'d',dt,40,()=>S.add({k:'spark',x:R()*S.W,y:-5,vy:(60+R()*50)*S.u,s:2*S.u,c:HOLI[(R()*6)|0],life:4,add:1}))};
 for(let t=0,i=0;t<5.2;t+=.3,i++)at(d,t,null,t0=>SFX.dhol(t0,i%4?.4:.7,i%3===1));at(d,0,null,t0=>SFX.whoosh(t0,5,600,1500,.12));at(d,.6,null,t0=>SFX.flute(t0,[[69,.3],[72,.3],[74,.45],[76,.35],[74,.3],[72,.8]],.07))});
def(13,'W14-C','Pichkari splash','Colour jets arc in from both sides and splash in the middle with a burst of droplets.',5.5,['#081428','#24083a'],'#2bb8ff',d=>{
 [[.3,1,0],[1.2,-1,1],[2.1,1,2],[3,-1,3]].forEach(([t,dir,i])=>{const c=HOLI[i];at(d,t,S=>{},t0=>{SFX.whoosh(t0,.6,2000,600,.3)});
  d.ev.push([t,S=>{S.st['j'+i]=t}]);at(d,t+.6,S=>{const u=S.u,x=S.W*(.5+dir*.05),y=S.H*.5;burst(S,x,y,{k:'drop',cols:[c],n:26,sp:170,grav:300,life:1.4,s:4,spin:0});powder(S,x,y,c,3)},t0=>SFX.splash(t0))});
 d.loop=(S,t,dt)=>{[[.3,1,0],[1.2,-1,1],[2.1,1,2],[3,-1,3]].forEach(([ts,dir,i])=>{if(t>ts&&t<ts+.6){rain(S,'j'+i,dt,70,()=>{const u=S.u,x0=dir>0?-5:S.W+5;S.add({k:'drop',x:x0,y:S.H*.75,vx:dir*S.W*.5/.6*1.0,vy:-260*u,ay:520*u*(.85+R()*.3),s:3.4*u,c:HOLI[i],life:.7,rot:dir*1.1})})}})};
 for(let t=0,i=0;t<5;t+=.3,i++)at(d,t,null,t0=>SFX.dhol(t0,i%4?.35:.6,i%2))});

// W15 Golden rain
def(14,'W15-A','Gold dust curtain','A curtain of fine gold dust falls over the whole card; bright glints flash with a chime.',5,['#120c02','#2e1d04'],'#ffd34d',d=>{
 d.loop=(S,t,dt)=>rain(S,'g',dt,120,()=>S.add({k:'glit',x:R()*S.W,y:-4,vy:(70+R()*70)*S.u,s:(1.2+R()*1.6)*S.u,c:GOLD[(R()*4)|0],life:3,add:1,tw:6+R()*10,ph:R()*6}));
 for(let i=0;i<10;i++){const t=.2+i*.45;at(d,t,S=>{const x=(.1+R()*.8)*S.W,y=(.1+R()*.8)*S.H;S.add({k:'star5',x,y,s:8*S.u,c:'#fff8dc',life:.5,g0:.2,g1:1.3,fi:.3,fo:.5,vr:3});spark(S,x,y,'#ffd34d',22,.5)},t0=>SFX.chime(t0,PENTA[(i*3)%11]+12,.08))}
 at(d,0,null,t0=>{SFX.sizzle(t0,4.6,.04);SFX.swell(t0,4,[60,64,67],.025)})});
def(14,'W15-B','Glitter storm','Gold glitter whirls in a spinning storm and then showers down over everything.',5.5,['#0f0902','#2a1a03'],'#ffd34d',d=>{
 d.loop=(S,t,dt)=>rain(S,'g',dt,t<3?110:60,()=>{const u=S.u;if(t<3){const a=R()*TAU,r=(20+R()*110)*u;S.add({k:'glit',x:S.W/2+Math.cos(a)*r,y:S.H/2+Math.sin(a)*r,vx:-Math.sin(a)*150*u,vy:Math.cos(a)*150*u,swirl:()=>260*u,drag:.8,s:(1.4+R()*1.6)*u,c:GOLD[(R()*4)|0],life:1.4,add:1,tw:12})}else S.add({k:'glit',x:R()*S.W,y:-4,vy:(80+R()*60)*u,s:(1.4+R()*1.6)*u,c:GOLD[(R()*4)|0],life:3,add:1,tw:10})});
 at(d,0,null,t0=>{SFX.whoosh(t0,3,400,2500,.3);SFX.swell(t0,3,[55,62,67],.03)});at(d,3,S=>{S.flash=.25;S.flashC='#fff1b0'},t0=>{SFX.bell(t0,79,.14);for(let i=0;i<8;i++)SFX.chime(t0+.1+i*.2,PENTA[10-i],.06)})});
def(14,'W15-C','Liquid gold','Drops of molten gold fall and splash at the bottom into tiny droplets — every drip heard.',5.5,['#0c0702','#241503'],'#ffb020',d=>{
 for(let i=0;i<16;i++){const t=.1+i*.3,x=.08+R()*.84;const g=420,fl=300-16+10,tl=Math.sqrt(2*fl/g);at(d,t,S=>S.add({k:'drop',x:x*S.W,y:-10*S.u,ay:420*S.u,s:(5+R()*2)*S.u,c:'#ffc933',life:tl,fo:.99}));at(d,t+tl,S=>{const u=S.u;burst(S,x*S.W,S.H-16*u,{k:'drop',shape:'ring',cols:['#ffd34d'],n:8,sp:70,grav:300,life:.5,s:1.8,ring:false});S.add({k:'ring',x:x*S.W,y:S.H-14*u,s:16*u,g0:.1,g1:1,c:'#ffd34d',life:.5,fi:.01})},t0=>{tone(t0,1400+R()*900,'sine',.001,.12,.14,700,.4);noise(t0,'bandpass',2500,2,.001,.05,.12,0,.3)})}
 at(d,0,null,t0=>SFX.pad(t0,5,[57,64,69],.03))});

// W16 Butterflies
def(15,'W16-A','Butterfly garden','Bright butterflies flutter across the card on wavy paths, a harp note as each one arrives.',6.5,['#06281e','#0c3b2a'],'#4dff88',d=>{
 for(let i=0;i<12;i++){const t=.1+i*.4,dir=i%2?-1:1,y=.15+((i*.37)%1)*.7;at(d,t,S=>{const u=S.u;S.add({k:'fly',x:dir>0?-20*u:S.W+20*u,y:y*S.H,vx:dir*(70+R()*30)*u,s:(9+R()*4)*u,c:WING[i%5],life:4.8,wob:60*u,wf:3,ph:R()*6,fl:20,trail:5,tc:WING[i%5],rot:dir*.25})},t0=>SFX.pluck(t0,PENTA[(i*2)%11],.12))}
 at(d,0,null,t0=>{SFX.flutter(t0,5.5,.04);SFX.pad(t0,6,[60,65,69],.03)})});
def(15,'W16-B','Butterfly burst','A cloud of butterflies bursts out of the centre in every direction, wings flashing.',5,['#0a1f30','#1c0f3a'],'#ff7ad9',d=>{
 at(d,.6,S=>{const u=S.u;for(let i=0;i<26;i++){const a=i/26*TAU,v=(90+R()*60)*u;S.add({k:'fly',x:S.W/2,y:S.H/2,vx:Math.cos(a)*v,vy:Math.sin(a)*v,drag:.8,s:(8+R()*5)*u,c:WING[i%5],life:3.6,wob:30*u,wf:4,ph:R()*6,fl:24,rot:a+Math.PI/2,trail:3,tc:WING[i%5]})}S.flash=.25;S.flashC='#ffd6f5'},t0=>{SFX.whoosh(t0,.8,800,4000,.3);SFX.flutter(t0,2.5,.06);SFX.harp(t0,[60,64,67,72,76,79,84,88],.06,.12)});
 d.back=(g,S,t)=>{if(t<.6){const k=t/.6,u=S.u;g.globalCompositeOperation='lighter';g.drawImage(glow('#ff7ad9'),S.W/2-50*u*k,S.H/2-50*u*k,100*u*k,100*u*k);g.globalCompositeOperation='source-over'}};
 at(d,0,null,t0=>SFX.swell(t0,.6,[60,67,72],.04));[1.8,2.4,3,3.6].forEach((t,i)=>at(d,t,null,t0=>SFX.chime(t0,PENTA[8-i],.07)))});
def(15,'W16-C','Firefly night','A night garden: fireflies blink softly while glowing butterflies drift through.',6.5,['#020a10','#06221a'],'#bef264',d=>{
 d.loop=(S,t,dt)=>{if(!S.st.f){S.st.f=1;for(let i=0;i<28;i++)S.add({k:'glit',x:R()*S.W,y:(.2+R()*.75)*S.H,vx:(R()-.5)*12*S.u,vy:(R()-.5)*8*S.u,s:3*S.u,c:'#d9f99d',life:6.4,add:1,tw:2+R()*2,ph:R()*6,wob:10*S.u,wf:1,fi:.02,fo:.95})}};
 for(let i=0;i<6;i++){const t=.3+i*.8,dir=i%2?-1:1;at(d,t,S=>{const u=S.u;S.add({k:'fly',x:dir>0?-20*u:S.W+20*u,y:(.25+R()*.5)*S.H,vx:dir*60*u,s:11*u,c:['#a7f3d0','#c4b5fd','#fbcfe8'][i%3],life:5.5,wob:40*u,wf:2.5,ph:R()*6,fl:14,trail:8,tc:'#d9f99d',rot:dir*.25})},t0=>SFX.chime(t0,[72,76,79,81,84,88][i],.09))}
 at(d,0,null,t0=>{SFX.pad(t0,6,[57,64,69,71],.035);for(let i=0;i<10;i++)tone(t0+i*.6,4200,'sine',.01,.05,.012,0,.4)})});

