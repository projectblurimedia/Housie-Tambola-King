// PK02 Kisses Valentine celebration sound: romantic BGM + lip-smack kisses on the scene's kiss moments.
const fs=require('fs');
const SR=44100,DUR=6.6,N=Math.round(SR*DUR);
const L=new Float32Array(N),R=new Float32Array(N);
let seed=12345;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
const mtof=m=>440*Math.pow(2,(m-69)/12);
function biquad(type,f,q){const w=2*Math.PI*f/SR,c=Math.cos(w),s=Math.sin(w),a=s/(2*q);let b0,b1,b2,a0,a1,a2;
 if(type==='lp'){b0=(1-c)/2;b1=1-c;b2=(1-c)/2;}else if(type==='hp'){b0=(1+c)/2;b1=-(1+c);b2=(1+c)/2;}else{b0=a;b1=0;b2=-a;}
 a0=1+a;a1=-2*c;a2=1-a;let x1=0,x2=0,y1=0,y2=0;return x=>{const y=(b0*x+b1*x1+b2*x2-a1*y1-a2*y2)/a0;x2=x1;x1=x;y2=y1;y1=y;return y;};}
const KL=new Float32Array(N),KR=new Float32Array(N);
const addK=(i,v,pan=0)=>{if(i<0||i>=N)return;KL[i]+=v*(1-Math.max(0,pan));KR[i]+=v*(1+Math.min(0,pan));};
const add=(i,v,pan=0)=>{if(i<0||i>=N)return;L[i]+=v*(1-Math.max(0,pan));R[i]+=v*(1+Math.min(0,pan));};
// ---------- BGM ----------
const BPM=84,beat=60/BPM,bar=beat*4*0.5; // chord every 2 beats? use 1.43s per chord
const CH=[[53,57,60,64],[50,53,57,60],[46,50,53,57],[48,53,55,58],[53,57,60,65]]; // Fmaj7 Dm7 Bbmaj7 C7sus F
const chordT=1.45;
// pad: detuned saws, lowpass, slow swell
for(let ci=0;ci<CH.length;ci++){const t0=ci*chordT,len=(ci===CH.length-1?DUR-t0:chordT+.25);
 for(const m of CH[ci]){for(const det of [-0.08,0.08]){const f=mtof(m+12)*Math.pow(2,det/12);const lp=biquad('lp',1400,0.7);let ph=rnd();
  const i0=Math.round(t0*SR),n=Math.round(len*SR);
  for(let k=0;k<n;k++){const t=k/SR;ph+=f/SR;ph-=Math.floor(ph);const saw=2*ph-1;let env=Math.min(1,t/0.45)*Math.min(1,(len-t)/0.35);if(env<0)env=0;add(i0+k,lp(saw)*env*0.015,det>0?.35:-.35);}}}}
// bass
for(let ci=0;ci<CH.length;ci++){const t0=ci*chordT,len=ci===CH.length-1?DUR-t0:chordT;const f=mtof(CH[ci][0]-12);const i0=Math.round(t0*SR),n=Math.round(len*SR);
 for(let k=0;k<n;k++){const t=k/SR;const env=Math.min(1,t/0.02)*Math.exp(-t*1.1)*Math.min(1,(len-t)/0.08);add(i0+k,(Math.sin(2*Math.PI*f*t)+.25*Math.sin(4*Math.PI*f*t))*env*0.16,0);}}
// electric piano (FM tine) arpeggio in eighths
const ep=(t0,m,vel,pan)=>{const f=mtof(m),i0=Math.round(t0*SR),n=Math.round(1.6*SR);for(let k=0;k<n;k++){const t=k/SR;const idx=1.6*Math.exp(-t*7);const env=Math.min(1,t/0.004)*Math.exp(-t*2.6);
 const v=Math.sin(2*Math.PI*f*t+idx*Math.sin(2*Math.PI*f*14*t)*0.25+Math.sin(2*Math.PI*f*t)*idx*0.4);add(i0+k,v*env*vel,pan);}};
const eighth=beat/2;
for(let ci=0;ci<CH.length;ci++){const t0=ci*chordT;const ns=CH[ci];const pat=[0,1,2,3,2,1];for(let j=0;j<pat.length;j++){const tt=t0+j*(chordT/6);if(tt>DUR-0.6)break;ep(tt,ns[pat[j]]+12,0.034,(j%2?.3:-.3));}}
// bell melody (music box)
const bell=(t0,m,vel)=>{const f=mtof(m),i0=Math.round(t0*SR),n=Math.round(2.2*SR);for(let k=0;k<n;k++){const t=k/SR;const env=Math.min(1,t/0.002)*Math.exp(-t*2.2);const v=Math.sin(2*Math.PI*f*t)+.35*Math.sin(2*Math.PI*f*2.76*t)*Math.exp(-t*5)+.18*Math.sin(2*Math.PI*f*5.4*t)*Math.exp(-t*9);add(i0+k,v*env*vel,0.15);}};
[[0.0,81],[0.72,79],[1.08,77],[1.45,77],[2.17,76],[2.53,74],[2.9,74],[3.25,81],[3.62,84],[4.35,79],[4.72,77],[5.08,76],[5.8,77]].forEach(([t,m])=>bell(t,m,0.048));
// brushed shaker on off-beats
for(let t=eighth;t<DUR-0.5;t+=eighth*2){const hp=biquad('hp',6000,0.7);const i0=Math.round(t*SR),n=Math.round(0.07*SR);for(let k=0;k<n;k++){const e=Math.exp(-k/SR*55);add(i0+k,hp(rnd()*2-1)*e*0.03,0.2);}}
// ---------- KISSES ----------
const STYLE=process.argv[3]||'A';
// state-variable band-pass with a moving centre
function svf(){let low=0,band=0;return (x,fc,q)=>{const f=2*Math.sin(Math.PI*Math.min(fc,SR/6)/SR);low+=f*band;const high=x-low-q*band;band+=f*high;return band;};}
const pop=(i,size,pan,fc=3000,dec=900)=>{const bp=biquad('bp',fc,1.2);for(let k=0;k<Math.round(0.012*SR);k++){const t=k/SR;addK(i+k,bp(rnd()*2-1)*Math.min(1,t/0.0003)*Math.exp(-t*dec)*1.6*size,pan);}for(let k=0;k<Math.round(0.02*SR);k++){const t=k/SR;addK(i+k,Math.sin(2*Math.PI*160*t)*Math.exp(-t*160)*0.35*size,pan);}};
// A: smooch squeak - lips suck in with a rising squeak, then snap open
function squeak(i0,size,pan,pitch,len,f0,f1){const bn=svf();let ph=0;const n=Math.round(len*SR);
 for(let k=0;k<n;k++){const t=k/SR,u=t/len;const f=f0*Math.pow(f1/f0,u)*pitch;ph+=2*Math.PI*f/SR;const e=Math.min(1,t/0.008)*(0.45+0.55*u)*Math.min(1,(len-t)/0.003);
  const tone=Math.sin(ph)+0.35*Math.sin(2*ph)+0.12*Math.sin(3*ph);const air=bn(rnd()*2-1,f,0.25);addK(i0+k,(tone*0.32+air*0.55)*e*size,pan);}
 pop(i0+n,size,pan,2800);}
function kissA(t0,size,pan,pitch){squeak(Math.round(t0*SR),size,pan,pitch,0.075,650,1900);}
// B: double smooch - two quick squeaks, the second higher
function kissB(t0,size,pan,pitch){const i=Math.round(t0*SR);squeak(i,size*0.8,pan,pitch,0.05,700,1600);squeak(i+Math.round(0.11*SR),size,pan,pitch*1.12,0.06,750,2000);}
// C: "mmm-WAH" - closed lips hum, the lips burst open, an open "wah"
function kissC(t0,size,pan,pitch){const i0=Math.round(t0*SR);const lp=biquad('lp',380,1);let p=0;const nm=Math.round(0.11*SR);
 for(let k=0;k<nm;k++){const t=k/SR;p+=(210*pitch)/SR;p-=Math.floor(p);addK(i0+k,lp(2*p-1)*Math.min(1,t/0.03)*0.5*size,pan);}
 pop(i0+nm,size*0.9,pan,2400);const F1=svf(),F2=svf();let p2=0;const nw=Math.round(0.2*SR);
 for(let k=0;k<nw;k++){const t=k/SR,u=t/0.2;const f0=(235-35*u)*pitch;p2+=f0/SR;p2-=Math.floor(p2);const src=2*p2-1;const e=Math.min(1,t/0.006)*Math.exp(-t*11);
  addK(i0+nm+k,(F1(src,320+480*Math.min(1,u*3),0.18)*1.0+F2(src,950+300*Math.min(1,u*3),0.15)*0.6)*e*0.55*size,pan);}}
// D: blown kiss - short hum, a soft pop and a breath of air with sparkles
function kissD(t0,size,pan,pitch){const i0=Math.round(t0*SR);squeak(i0,size*0.7,pan,pitch,0.05,600,1500);const hp=biquad('hp',1800,0.7);const s0=i0+Math.round(0.06*SR);
 for(let k=0;k<Math.round(0.35*SR);k++){const t=k/SR;addK(s0+k,hp(rnd()*2-1)*Math.min(1,t/0.02)*Math.exp(-t*9)*0.25*size,pan);}
 for(let j=0;j<3;j++)bell(t0+0.12+j*0.06,95+[0,4,7][j],0.02*size);}
const kiss=(t,sz,pan,p)=>({A:kissA,B:kissB,C:kissC,D:kissD})[STYLE](t,sz,pan,p);
// kisses all through the music
const KT=[0.30,0.62,0.95,1.24,1.55,1.82,2.10,2.38];KT.forEach((t,i)=>kiss(t,1.0,[-0.5,0.5,-0.25,0.3,-0.55,0.55,-0.2,0.2][i],0.9+rnd()*0.25));
// the big kiss at 3.0: a long "mmm" with lips pressed, then a big "mwah" smack, a quick double kiss, harp glissando + shimmer
{const t0=2.70,i0=Math.round(t0*SR);const lp=biquad('lp',380,1);let p=0;for(let k=0;k<Math.round(0.30*SR);k++){const t=k/SR;p+=(190+12*t)/SR;p-=Math.floor(p);const e=Math.min(1,t/0.06)*Math.min(1,(0.30-t)/0.02);addK(i0+k,lp(2*p-1)*e*0.22,0);}
 kiss(2.985,1.5,0,0.82);kiss(3.45,0.9,-0.35,1.0);kiss(3.62,0.9,0.35,1.08);
 for(let j=0;j<12;j++)bell(3.05+j*0.035,72+[0,4,7,9,12,16,19,21,24,28,31,33][j],0.03);
 const hp=biquad('hp',5000,0.7);const s0=Math.round(2.4*SR);for(let k=0;k<Math.round(0.6*SR);k++){const t=k/SR;add(s0+k,hp(rnd()*2-1)*Math.pow(t/0.6,2)*0.06,0);}}
// a last kiss as the music ends
kiss(4.9,1.0,0.2,0.95);kiss(5.6,0.8,-0.2,1.05);
// ---------- reverb (Schroeder) ----------
function reverb(buf,mix){const combs=[1557,1617,1491,1422].map(d=>({d,b:new Float32Array(d),i:0}));const aps=[225,556].map(d=>({d,b:new Float32Array(d),i:0}));const out=new Float32Array(buf.length);
 for(let n=0;n<buf.length;n++){let s=0;for(const c of combs){const y=c.b[c.i];c.b[c.i]=buf[n]+y*0.8;c.i=(c.i+1)%c.d;s+=y;}s/=4;for(const a of aps){const y=a.b[a.i];const v=-0.5*s+y;a.b[a.i]=s+0.5*y;a.i=(a.i+1)%a.d;s=v;}out[n]=buf[n]+s*mix;}return out;}
const ML=reverb(L,0.35),MR=reverb(R,0.35),DL=reverb(KL,0.1),DR=reverb(KR,0.1);const OL=new Float32Array(N),OR=new Float32Array(N);for(let n=0;n<N;n++){OL[n]=ML[n]+DL[n];OR[n]=MR[n]+DR[n];}
// fade end + normalise
let pk=0;for(let n=0;n<N;n++){const t=n/SR;const f=t>DUR-0.5?Math.max(0,(DUR-t)/0.5):1;OL[n]*=f;OR[n]*=f;pk=Math.max(pk,Math.abs(OL[n]),Math.abs(OR[n]));}
const g=0.89/pk;const data=Buffer.alloc(N*4);for(let n=0;n<N;n++){data.writeInt16LE(Math.round(Math.max(-1,Math.min(1,OL[n]*g))*32767),n*4);data.writeInt16LE(Math.round(Math.max(-1,Math.min(1,OR[n]*g))*32767),n*4+2);}
const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+data.length,4);h.write('WAVE',8);h.write('fmt ',12);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(SR,24);h.writeUInt32LE(SR*4,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(data.length,40);
fs.writeFileSync(process.argv[2],Buffer.concat([h,data]));console.log('peak',pk.toFixed(3),'bytes',data.length+44);
