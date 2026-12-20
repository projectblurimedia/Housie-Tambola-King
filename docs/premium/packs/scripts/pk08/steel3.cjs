// PK08 Brushed Steel winner, take 3: a modern power anthem. Mechanical clicks and a metal riser, a huge braam hit at twelve, then a driving beat with synth bass, bright plucks and a soaring lead in D, ending on a last hit and a chime.
const fs=require('fs');
const SR=44100,DUR=8.2,N=Math.round(SR*DUR);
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
// ---- score (D major, dreamy: D – Bm – G – A – D)
// warm pad: soft triangle voices, gently detuned, slow swell (no buzz)
const wpad=(t0,len,ms,vel)=>{for(const m of ms)for(let v=0;v<3;v++){let ph=rnd();const det=(v-1)*0.06,i0=Math.round(t0*SR),n=Math.round((len+1.2)*SR),pan=(v-1)*0.5;const lp=biquad('lp',1800,0.6);
 for(let k=0;k<n;k++){const t=k/SR;ph+=mtof(m+det)/SR;ph-=Math.floor(ph);const tri=1-4*Math.abs(ph-0.5);const env=Math.min(1,t/0.8)*(t>len?Math.max(0,1-(t-len)/1.2):1);add(i0+k,lp(tri)*vel*env*(1+0.15*Math.sin(t*4.2)),pan);}}};
// glass harp: pure partials with a soft bloom
const gl=(t0,m,vel,pan=0,dec=2.4)=>{const f=mtof(m),i0=Math.round(t0*SR),n=Math.round(dec*1.6*SR);for(let k=0;k<n;k++){const t=k/SR;const a=Math.min(1,t/0.012);const v=Math.sin(2*Math.PI*f*t)+0.3*Math.sin(2*Math.PI*f*2*t)*Math.exp(-t*3)+0.12*Math.sin(2*Math.PI*f*3.01*t)*Math.exp(-t*5);add(i0+k,v*vel*a*Math.exp(-t*2.2/dec),pan);}};
// music box: bright tines with a quick shimmer
const mb=(t0,m,vel,pan=0)=>{const f=mtof(m),i0=Math.round(t0*SR),n=Math.round(1.6*SR);for(let k=0;k<n;k++){const t=k/SR;const v=Math.sin(2*Math.PI*f*t)+0.45*Math.sin(2*Math.PI*f*4.03*t)*Math.exp(-t*14)+0.2*Math.sin(2*Math.PI*f*6.1*t)*Math.exp(-t*22);add(i0+k,v*vel*Math.exp(-t*2.6),pan);}};
const whoosh=(t0,vel,pan)=>{const F=svf(),i0=Math.round(t0*SR),n=Math.round(1.1*SR);for(let k=0;k<n;k++){const t=k/SR,u=t/1.1;const env=Math.sin(Math.min(1,u*1.3)*Math.PI);add(i0+k,F(rnd()*2-1,6000-4500*u,0.3)*vel*env,pan*(1-2*u));}
 for(let j=0;j<6;j++)gl(t0+0.08+j*0.07,[98,95,93,91,90,86][j],0.006,pan*(1-j/3));};
const soft=(t0,vel)=>{const i0=Math.round(t0*SR),n=Math.round(2.6*SR);let ph=0;const lp=biquad('lp',300,0.7);for(let k=0;k<n;k++){const t=k/SR;ph+=(62*Math.exp(-t*0.8)+42)/SR;add(i0+k,(Math.sin(2*Math.PI*ph)+lp(rnd()*2-1)*0.4*Math.exp(-t*6))*vel*Math.min(1,t/0.02)*Math.exp(-t*1.3));}};
const BPM=128,BT=60/BPM;
const kick=(t0,vel)=>{const i0=Math.round(t0*SR),n=Math.round(0.45*SR);let ph=0;for(let k=0;k<n;k++){const t=k/SR;ph+=(45+140*Math.exp(-t*30))/SR;add(i0+k,Math.sin(2*Math.PI*ph)*Math.exp(-t*7)*vel+ (k<SR*0.004?(rnd()*2-1)*0.3*vel:0));}};
const snare=(t0,vel)=>{const bp=biquad('bp',1900,0.8),i0=Math.round(t0*SR),n=Math.round(0.3*SR);let ph=0;for(let k=0;k<n;k++){const t=k/SR;ph+=190/SR;add(i0+k,(bp(rnd()*2-1)*1.4*Math.exp(-t*14)+Math.sin(2*Math.PI*ph)*0.5*Math.exp(-t*30))*vel,0.05);}};
const hat=(t0,vel,open)=>{const hp=biquad('hp',8000,0.7),i0=Math.round(t0*SR),n=Math.round((open?0.25:0.06)*SR);for(let k=0;k<n;k++){const t=k/SR;add(i0+k,hp(rnd()*2-1)*Math.exp(-t*(open?14:70))*vel,0.35);}};
const clickM=(t0,vel)=>{const bp=biquad('bp',3400,5),i0=Math.round(t0*SR),n=Math.round(0.04*SR);for(let k=0;k<n;k++){const t=k/SR;add(i0+k,bp(rnd()*2-1)*Math.exp(-t*220)*vel*4,(rnd()-0.5)*0.6);}};
// saw voice with a resonant low-pass envelope
const saw=(t0,len,m,vel,{cut=800,env=3000,dec=6,q=0.4,det=[0],pan=0,att=0.003,rel=0.08}={})=>{for(const d of det){const F=svf();let ph=rnd();const i0=Math.round(t0*SR),n=Math.round((len+rel)*SR);
 for(let k=0;k<n;k++){const t=k/SR;ph+=mtof(m+d)/SR;ph-=Math.floor(ph);const fc=cut+env*Math.exp(-t*dec);const y=F(2*ph-1,fc,q);const e=Math.min(1,t/att)*(t>len?Math.max(0,1-(t-len)/rel):1);add(i0+k,y*e*vel/det.length,pan+(d*3));}}};
const braam=(t0,vel)=>{[26,38,45,50].forEach(m=>saw(t0,1.4,m,vel,{cut:150,env:1600,dec:1.2,q:0.25,det:[-0.12,0,0.12],att:0.02,rel:0.6}));};
// ---- intro: clicks speed up with a metal riser
{let t=0.2,dt=0.2;while(t<2.3){clickM(t,0.10+0.06*(t/2.3));t+=dt;dt=Math.max(0.045,dt*0.86);}}
riser(0.8,1.55,0.12);revCym(1.25,1.1,0.07);
for(let i=0;i<4;i++)kick(1.4+i*0.24,0.12+i*0.06);
// ---- twelve: huge hit
impact(2.35,0.6);braam(2.35,0.09);cymbal(2.35,0.25,2.6);shimmer(2.35,1.0,0.06);bell(2.36,86,0.04);
// ---- groove from 2.35 + 1 beat
const g0=2.35+BT; // 2 beats of the braam ringing, then the beat drops
const chords=[[38,50,57,62,66],[35,47,54,59,62],[31,43,55,59,62],[33,45,52,57,61]]; // D Bm G A
for(let bar=0;bar<4;bar++){const tb=g0+bar*2*BT;const ch=chords[bar];
 for(let b=0;b<2;b++){const t=tb+b*BT;kick(t,0.42);if(b%2)snare(t,0.32);hat(t+BT/2,0.12,bar===3&&b===1);hat(t,0.07);
  saw(t+BT/2,BT*0.45,ch[0]-12+12,0.07,{cut:180,env:1200,dec:18,q:0.3,det:[0,0.08]});saw(t,BT*0.4,ch[0],0.06,{cut:160,env:900,dec:20,q:0.3});}
 // bright plucks: 16ths arpeggio
 for(let s=0;s<8;s++){const m=ch[1+(s%4)]+12;saw(tb+s*BT/4,BT*0.2,m,0.022,{cut:900,env:5200,dec:22,q:0.5,det:[-0.07,0.07],pan:(s%2?0.4:-0.4)});}
 // soft pad underneath
 saw(tb,2*BT,ch[2],0.012,{cut:700,env:400,dec:1,q:0.6,det:[-0.1,0,0.1],att:0.15,rel:0.3});}
// soaring lead over bars 3–4
const ld=[[0,0.75,78],[0.75,0.25,81],[1,1,83],[2,0.5,81],[2.5,0.5,78],[3,1,79],[4,0.75,81],[4.75,0.25,83],[5,1,85],[6,2,86]];
ld.forEach(([b,l,m])=>saw(g0+b*BT,l*BT*0.95,m,0.035,{cut:1400,env:3500,dec:4,q:0.35,det:[-0.1,0,0.1],att:0.01,rel:0.15}));
// light-sweep whooshes
whoosh(3.15,0.05,-0.6);whoosh(4.95,0.05,0.6);
// ---- ending: last hit and a chime
const tEnd=g0+8*BT;impact(tEnd,0.4);cymbal(tEnd,0.18,2);braam(tEnd,0.05);bell(Math.max(6.9,tEnd+0.05),86,0.05);gl(Math.max(6.9,tEnd+0.05),98,0.03,0,2.2);
console.error('end hit at',tEnd.toFixed(2));
// long hall reverb
function reverb(buf,mix,fb){const combs=[1687,1601,2053,2251,1499,1777].map(d=>({d,b:new Float32Array(d),i:0,lp:0}));const aps=[347,113,37].map(d=>({d,b:new Float32Array(d),i:0}));const out=new Float32Array(buf.length);
 for(let n=0;n<buf.length;n++){let s=0;for(const c of combs){const y=c.b[c.i];c.lp=c.lp*0.3+y*0.7;c.b[c.i]=buf[n]+c.lp*fb;c.i=(c.i+1)%c.d;s+=y;}s/=6;for(const a of aps){const y=a.b[a.i];const v=-0.6*s+y;a.b[a.i]=s+0.6*y;a.i=(a.i+1)%a.d;s=v;}out[n]=buf[n]*(1-mix*0.3)+s*mix;}return out;}
const OL=reverb(L,0.65,0.86),OR=reverb(R,0.65,0.87);let pk=0;for(let n=0;n<N;n++){const t=n/SR;const f=t>DUR-0.7?Math.max(0,(DUR-t)/0.7):1;OL[n]*=f;OR[n]*=f;pk=Math.max(pk,Math.abs(OL[n]),Math.abs(OR[n]));}
// gentle soft-clip limiter then normalise
const g=1.25/pk;const sc=x=>Math.tanh(x);const data=Buffer.alloc(N*4);let p2=0;for(let n=0;n<N;n++){p2=Math.max(p2,Math.abs(sc(OL[n]*g)),Math.abs(sc(OR[n]*g)));}const g2=0.9/p2;
for(let n=0;n<N;n++){data.writeInt16LE(Math.round(sc(OL[n]*g)*g2*32767),n*4);data.writeInt16LE(Math.round(sc(OR[n]*g)*g2*32767),n*4+2);}
const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+data.length,4);h.write('WAVE',8);h.write('fmt ',12);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(SR,24);h.writeUInt32LE(SR*4,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(data.length,40);
fs.writeFileSync(process.argv[2],Buffer.concat([h,data]));console.log('peak',pk.toFixed(3));
