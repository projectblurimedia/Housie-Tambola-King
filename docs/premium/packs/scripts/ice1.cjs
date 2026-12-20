// PK04 Frozen Ice winner: icy shimmer, crystal shatter, sleigh bells, celesta waltz.
const fs=require('fs');
const SR=44100,DUR=5.2,N=Math.round(SR*DUR);
const L=new Float32Array(N),R=new Float32Array(N);
let seed=12345;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
const mtof=m=>440*Math.pow(2,(m-69)/12);
function biquad(type,f,q){const w=2*Math.PI*f/SR,c=Math.cos(w),s=Math.sin(w),a=s/(2*q);let b0,b1,b2,a0,a1,a2;
 if(type==='lp'){b0=(1-c)/2;b1=1-c;b2=(1-c)/2;}else if(type==='hp'){b0=(1+c)/2;b1=-(1+c);b2=(1+c)/2;}else{b0=a;b1=0;b2=-a;}
 a0=1+a;a1=-2*c;a2=1-a;let x1=0,x2=0,y1=0,y2=0;return x=>{const y=(b0*x+b1*x1+b2*x2-a1*y1-a2*y2)/a0;x2=x1;x1=x;y2=y1;y1=y;return y;};}
const KL=new Float32Array(N),KR=new Float32Array(N);
const addK=(i,v,pan=0)=>{if(i<0||i>=N)return;KL[i]+=v*(1-Math.max(0,pan));KR[i]+=v*(1+Math.min(0,pan));};
const add=(i,v,pan=0)=>{if(i<0||i>=N)return;L[i]+=v*(1-Math.max(0,pan));R[i]+=v*(1+Math.min(0,pan));};
// Royal Gold winner, take 3: cinematic and grand. A riser into a deep impact on the star burst (1.2 s),
// a choir "aah" with an ensemble of horns, golden bells as the coins fly, a slow majestic theme, long hall reverb.
const svf=()=>{let lo=0,bd=0;return (x,fc,q)=>{const f=2*Math.sin(Math.PI*Math.min(fc,SR/6)/SR);lo+=f*bd;const hi=x-lo-q*bd;bd+=f*hi;return bd;};};
// choir: many detuned saws through "aah" formants (F1 750, F2 1150, F3 2600), slow vibrato
const choir=(t0,len,ms,vel)=>{for(const m of ms)for(let v=0;v<4;v++){const F1=svf(),F2=svf(),F3=svf();let ph=rnd();const det=(v-1.5)*0.07,vr=4.6+v*0.4,pan=(v%2?1:-1)*0.5;
 const i0=Math.round(t0*SR),n=Math.round((len+0.8)*SR);for(let k=0;k<n;k++){const t=k/SR;const f=mtof(m)*Math.pow(2,det/12)*(1+0.006*Math.sin(2*Math.PI*vr*t+v));ph+=f/SR;ph-=Math.floor(ph);const s=2*ph-1;
  const y=F1(s,750,0.12)*1.0+F2(s,1150,0.12)*0.6+F3(s,2600,0.15)*0.25;let e=Math.min(1,t/0.5)*Math.min(1,(len+0.8-t)/0.8);if(e<0)e=0;add(i0+k,y*e*vel,pan);}}};
// ensemble horn section: 4 voices each, soft attack, warm
const horns=(t0,len,ms,vel)=>{for(const m of ms)for(let v=0;v<4;v++){let ph=rnd(),y=0;const det=(v-1.5)*0.05;const i0=Math.round((t0+v*0.008)*SR),n=Math.round((len+0.5)*SR);
 for(let k=0;k<n;k++){const t=k/SR;const att=Math.min(1,t/0.12);const rel=t>len?Math.max(0,1-(t-len)/0.5):1;ph+=mtof(m)*Math.pow(2,det/12)/SR;ph-=Math.floor(ph);
  const fc=500+1500*att*(0.7+0.3*Math.sin(Math.PI*Math.min(1,t/len)));const a=1-Math.exp(-2*Math.PI*fc/SR);y+=a*((2*ph-1)-y);add(i0+k,y*att*rel*vel,(v-1.5)*0.3);}}};
const strings=(t0,len,ms,vel)=>{for(const m of ms)for(const d of [-0.1,0,0.1]){const lp=biquad('lp',3200,0.7);let ph=rnd();const i0=Math.round(t0*SR),n=Math.round((len+0.6)*SR);
 for(let k=0;k<n;k++){const t=k/SR;ph+=mtof(m)*Math.pow(2,d/12)*(1+0.004*Math.sin(2*Math.PI*5.4*t+m))/SR;ph-=Math.floor(ph);let e=Math.min(1,t/0.3)*Math.min(1,(len+0.6-t)/0.6);if(e<0)e=0;add(i0+k,lp(2*ph-1)*e*vel,d*4);}}};
const bell=(t0,m,vel,pan=0)=>{const f=mtof(m),i0=Math.round(t0*SR),n=Math.round(3*SR);for(let k=0;k<n;k++){const t=k/SR;const v=Math.sin(2*Math.PI*f*t)+0.5*Math.sin(2*Math.PI*f*2.0*t)*Math.exp(-t*2)+0.35*Math.sin(2*Math.PI*f*3.01*t)*Math.exp(-t*4)+0.2*Math.sin(2*Math.PI*f*5.4*t)*Math.exp(-t*8);add(i0+k,v*Math.min(1,t/0.001)*Math.exp(-t*1.5)*vel,pan);}};
const harp=(t0,m,vel)=>{const f=mtof(m),i0=Math.round(t0*SR),n=Math.round(2.2*SR);for(let k=0;k<n;k++){const t=k/SR;add(i0+k,(Math.sin(2*Math.PI*f*t)+0.3*Math.sin(4*Math.PI*f*t)*Math.exp(-t*6))*Math.min(1,t/0.002)*Math.exp(-t*2.2)*vel,0.4*Math.sin(m*1.7));}};
// impact: sub drop + body thump + noise burst
const impact=(t0,vel)=>{const i0=Math.round(t0*SR),n=Math.round(2.5*SR);let ph=0;const lp=biquad('lp',900,0.7);for(let k=0;k<n;k++){const t=k/SR;ph+=(38+70*Math.exp(-t*9))/SR;add(i0+k,(Math.sin(2*Math.PI*ph)*Math.exp(-t*1.4)*1.0+lp(rnd()*2-1)*Math.exp(-t*14)*0.5)*Math.min(1,t/0.002)*vel,0);}};
const riser=(t0,len,vel)=>{const F=svf(),i0=Math.round(t0*SR),n=Math.round(len*SR);for(let k=0;k<n;k++){const t=k/SR,u=t/len;add(i0+k,F(rnd()*2-1,400+6000*u*u,0.3)*Math.pow(u,2)*vel,Math.sin(t*9)*0.4);}};
const shimmer=(t0,len,vel)=>{const hp=biquad('hp',6000,0.7),i0=Math.round(t0*SR),n=Math.round(len*SR);for(let k=0;k<n;k++){const t=k/SR;add(i0+k,hp(rnd()*2-1)*Math.min(1,t/0.004)*Math.exp(-t*1.3)*vel,rnd()-0.5);}};
const timp=(t0,m,vel)=>{const f0=mtof(m),i0=Math.round(t0*SR),n=Math.round(2.2*SR);let ph=0;for(let k=0;k<n;k++){const t=k/SR;ph+=f0*(1+0.08*Math.exp(-t*20))/SR;add(i0+k,(Math.sin(2*Math.PI*ph)+0.3*Math.sin(3*Math.PI*ph)*Math.exp(-t*6))*Math.min(1,t/0.005)*Math.exp(-t*2)*vel,0);}};
// trumpet: additive brass, brightness opens on the attack, pitch scoop, delayed vibrato
const trumpet=(t0,len,m,vel,pan=0)=>{const f0=mtof(m),i0=Math.round(t0*SR),n=Math.round((len+0.35)*SR);const ph=new Float64Array(14);
 for(let k=0;k<n;k++){const t=k/SR;const att=Math.min(1,t/0.03);const rel=t>len?Math.max(0,1-(t-len)/0.35):1;const br=Math.min(1,t/0.06)*(0.75+0.25*Math.exp(-t*3));
  const vib=t>0.25?0.004*Math.sin(2*Math.PI*5.6*t)*Math.min(1,(t-0.25)/0.2):0;const f=f0*(1-0.018*Math.exp(-t*40))*(1+vib);let s=0;
  for(let h=1;h<=13;h++){ph[h]+=f*h/SR;s+=Math.sin(2*Math.PI*ph[h])*Math.pow(h,-0.75)*Math.exp(-(h-1)*(1.15-br)*0.55);}
  add(i0+k,s*att*rel*vel*(1+0.25*Math.exp(-t*12)),pan);}};
const brassChord=(t0,len,ms,vel)=>ms.forEach((m,j)=>{trumpet(t0+j*0.006,len,m,vel,(j-(ms.length-1)/2)*0.35);trumpet(t0+0.012+j*0.004,len,m+0.08,vel*0.6,-(j-(ms.length-1)/2)*0.3);});
// cymbal crash: inharmonic metal partials + bright noise
const cymbal=(t0,vel,dec=2.2)=>{const hp=biquad('hp',3500,0.7),hp2=biquad('hp',7000,0.7);const fr=[263,397,541,619,803,1009,1357,1721,2333,3011];const ph=fr.map(()=>rnd());const i0=Math.round(t0*SR),n=Math.round((dec+1)*SR);
 for(let k=0;k<n;k++){const t=k/SR;let s=0;fr.forEach((f,j)=>{ph[j]+=f*3.3/SR;s+=(ph[j]%1<0.5?1:-1);});const nz=rnd()*2-1;const v=hp(s*0.08+nz)*0.6+hp2(nz)*0.5;add(i0+k,v*Math.min(1,t/0.003)*Math.exp(-t*3/dec)*vel,(rnd()-0.5)*0.6);}};
const revCym=(t0,len,vel)=>{const hp=biquad('hp',4000,0.7),i0=Math.round(t0*SR),n=Math.round(len*SR);for(let k=0;k<n;k++){const u=k/n;add(i0+k,hp(rnd()*2-1)*Math.pow(u,3)*vel,(rnd()-0.5)*0.8);}};
const timpRoll=(t0,len,m,v0,v1)=>{for(let t=0;t<len;t+=0.05){const u=t/len;timp(t0+t,m,(v0+(v1-v0)*u*u)*(0.85+0.3*rnd()));}};
const celesta=(t0,m,vel,pan=0)=>{const f=mtof(m),i0=Math.round(t0*SR),n=Math.round(1.6*SR);for(let k=0;k<n;k++){const t=k/SR;add(i0+k,(Math.sin(2*Math.PI*f*t)+0.25*Math.sin(2*Math.PI*f*4*t)*Math.exp(-t*9))*Math.min(1,t/0.001)*Math.exp(-t*3)*vel,pan);}};
// ---- score (E major, airy winter waltz)
// sleigh bells: a cluster of tiny jingles (inharmonic, very short)
const jingle=(t0,vel,pan=0)=>{const hp=biquad('hp',5000,0.7);for(let j=0;j<5;j++){const i0=Math.round((t0+j*0.007+rnd()*0.006)*SR),n=Math.round(0.16*SR);const fr=[5200,6900,8300,9600].map(f=>f*(0.92+rnd()*0.16));for(let k=0;k<n;k++){const t=k/SR;let v=0;for(const f of fr)v+=Math.sin(2*Math.PI*f*t);v=v*0.25+ (rnd()*2-1)*0.5;add(i0+k,hp(v)*vel*Math.exp(-t*34),pan);}}};
// glass ping: high pure partials, quick decay (ice crystals)
const ping=(t0,f,vel,pan=0)=>{const i0=Math.round(t0*SR),n=Math.round(0.9*SR);for(let k=0;k<n;k++){const t=k/SR;add(i0+k,(Math.sin(2*Math.PI*f*t)+0.4*Math.sin(2*Math.PI*f*2.76*t)*Math.exp(-t*9))*vel*Math.exp(-t*6),pan);}};
// crystal shatter: bright noise crack + a spray of glass pings
const shatter=(t0,vel)=>{const hp=biquad('hp',2500,0.7),i0=Math.round(t0*SR),n=Math.round(0.5*SR);for(let k=0;k<n;k++){const t=k/SR;add(i0+k,hp(rnd()*2-1)*vel*Math.exp(-t*16),rnd()*0.6-0.3);}
 for(let i=0;i<34;i++)ping(t0+rnd()*0.45*Math.pow(rnd(),1.5),2400+rnd()*6500,0.012*(1-i/40),rnd()*1.6-0.8);};
// icy wind: band-passed noise with a slow swell
const wind=(t0,len,vel)=>{const F=svf(),i0=Math.round(t0*SR),n=Math.round(len*SR);for(let k=0;k<n;k++){const t=k/SR,u=t/len;const fc=700+900*Math.sin(u*Math.PI)+300*Math.sin(t*3.1);add(i0+k,F(rnd()*2-1,fc,0.18)*vel*Math.sin(u*Math.PI),Math.sin(t*1.7)*0.6);}};
wind(0,5.2,0.05);
// intro: falling snow chimes + riser into the burst at 1.2
[100,96,103,99,95,102,98,94].forEach((m,i)=>celesta(0.05+i*0.13,m,0.02,(i%2?0.5:-0.5)));
riser(0.3,0.9,0.05);revCym(0.6,0.6,0.05);
// 1.2: the ice-shard burst
shatter(1.2,0.18);impact(1.2,0.16);cymbal(1.2,0.06,2.6);
strings(1.2,3.8,[52,59,64,68,71],0.006);choir(1.25,3.6,[76,80,83],0.0028);
[[1.2,[52,64,68,71]],[2.2,[49,61,64,68]],[3.2,[45,57,64,69]],[4.0,[47,59,63,66,71]]].forEach(([t,ms])=>harp(t,ms[0],0.05));
// sleigh bells in waltz time (beat 0.333 s) from 1.3 to 4.5
for(let t=1.3,b=0;t<4.5;t+=0.333,b++)jingle(t,b%3===0?0.05:0.03,(b%2?0.35:-0.35));
// celesta melody: a bright winter waltz
const MEL=[[1.4,83,.3],[1.73,80,.3],[2.07,83,.3],[2.4,88,.6],[3.07,87,.3],[3.4,85,.3],[3.73,83,.3],[4.07,80,.3],[4.4,83,.6]];
MEL.forEach(([t,m])=>{celesta(t,m,0.05,0.1);celesta(t+0.005,m+12,0.018,-0.2);bell(t,m+12,0.006,0.3);});
// 3.0: sparkling ring — a harp glissando up and glass pings
[64,66,68,71,73,76,78,80,83,85,88,90,92,95].forEach((m,j)=>harp(3.0+j*0.035,m,0.03));
for(let i=0;i<14;i++)ping(3.05+i*0.05,mtof(88+[0,4,7,11,12,16][i%6]),0.012,(i%2?0.5:-0.5));
// end: a soft shimmering chord
shimmer(4.2,1.0,0.02);[88,92,95,100].forEach((m,j)=>bell(4.4+j*0.06,m,0.008,(j%2?0.4:-0.4)));
// long hall reverb
function reverb(buf,mix,fb){const combs=[1687,1601,2053,2251,1499,1777].map(d=>({d,b:new Float32Array(d),i:0,lp:0}));const aps=[347,113,37].map(d=>({d,b:new Float32Array(d),i:0}));const out=new Float32Array(buf.length);
 for(let n=0;n<buf.length;n++){let s=0;for(const c of combs){const y=c.b[c.i];c.lp=c.lp*0.3+y*0.7;c.b[c.i]=buf[n]+c.lp*fb;c.i=(c.i+1)%c.d;s+=y;}s/=6;for(const a of aps){const y=a.b[a.i];const v=-0.6*s+y;a.b[a.i]=s+0.6*y;a.i=(a.i+1)%a.d;s=v;}out[n]=buf[n]*(1-mix*0.3)+s*mix;}return out;}
const OL=reverb(L,0.65,0.86),OR=reverb(R,0.65,0.87);let pk=0;for(let n=0;n<N;n++){const t=n/SR;const f=t>DUR-0.7?Math.max(0,(DUR-t)/0.7):1;OL[n]*=f;OR[n]*=f;pk=Math.max(pk,Math.abs(OL[n]),Math.abs(OR[n]));}
// gentle soft-clip limiter then normalise
const g=1.25/pk;const sc=x=>Math.tanh(x);const data=Buffer.alloc(N*4);let p2=0;for(let n=0;n<N;n++){p2=Math.max(p2,Math.abs(sc(OL[n]*g)),Math.abs(sc(OR[n]*g)));}const g2=0.9/p2;
for(let n=0;n<N;n++){data.writeInt16LE(Math.round(sc(OL[n]*g)*g2*32767),n*4);data.writeInt16LE(Math.round(sc(OR[n]*g)*g2*32767),n*4+2);}
const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+data.length,4);h.write('WAVE',8);h.write('fmt ',12);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(SR,24);h.writeUInt32LE(SR*4,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(data.length,40);
fs.writeFileSync(process.argv[2],Buffer.concat([h,data]));console.log('peak',pk.toFixed(3));
