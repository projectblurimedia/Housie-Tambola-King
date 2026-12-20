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
// Romantic love-theme for the Kisses winner: warm piano, string swells, harp sweep on the heart burst (3.0 s), chimes at the end.
const C=1.3;const CH=[[51,58,62,65,67],[48,55,58,62,63],[44,51,55,60,63],[46,53,56,60,63],[51,58,63,65,67]]; // Ebmaj9 Cm9 Abmaj7 Bbsus Eb(add9)
// strings: 3 detuned saws, vibrato, slow swell
for(let ci=0;ci<CH.length;ci++){const t0=ci*C,len=ci===4?DUR-t0:C+0.35;const sw=ci===2?1.35:1;
 for(const m of CH[ci].slice(1)){for(const d of [-0.1,0,0.1]){const lp=biquad('lp',ci>=2?2400:1800,0.7);let ph=rnd();const i0=Math.round(t0*SR),n=Math.round(len*SR);
  for(let k=0;k<n;k++){const t=k/SR;const f=mtof(m+12)*Math.pow(2,d/12)*(1+0.003*Math.sin(2*Math.PI*5.2*t+m));ph+=f/SR;ph-=Math.floor(ph);let e=Math.min(1,t/0.4)*Math.min(1,(len-t)/0.4);if(e<0)e=0;add(i0+k,lp(2*ph-1)*e*0.0105*sw,d*3);}}}}
// cello root
for(let ci=0;ci<CH.length;ci++){const t0=ci*C,len=ci===4?DUR-t0:C+0.2;const lp=biquad('lp',700,0.7);let ph=0;const f=mtof(CH[ci][0]);const i0=Math.round(t0*SR),n=Math.round(len*SR);
 for(let k=0;k<n;k++){const t=k/SR;ph+=f*(1+0.004*Math.sin(2*Math.PI*5*t))/SR;ph-=Math.floor(ph);let e=Math.min(1,t/0.25)*Math.min(1,(len-t)/0.3);if(e<0)e=0;add(i0+k,lp(2*ph-1)*e*0.05,0);}}
// piano
const piano=(t0,m,vel,pan=0)=>{const f=mtof(m),i0=Math.round(t0*SR),n=Math.round(3*SR);
 for(let k=0;k<n;k++){const t=k/SR;let v=0;for(let p=1;p<=6;p++){const fp=f*p*Math.sqrt(1+0.0004*p*p);v+=Math.sin(2*Math.PI*fp*t)*Math.pow(p,-1.4)*Math.exp(-t*(1.6+p*1.1));}
  add(i0+k,v*Math.min(1,t/0.003)*vel,pan);}};
// left hand: broken chords
for(let ci=0;ci<CH.length;ci++){const ns=CH[ci];const pat=[0,1,2,3,2,1];for(let j=0;j<6;j++){const tt=ci*C+j*(C/6);if(tt>DUR-0.8)break;piano(tt,ns[pat[j]]+(pat[j]?0:12),0.05,j%2?0.25:-0.25);}}
// melody (right hand, sung softly)
[[0.00,79,.13],[0.65,82,.12],[0.98,79,.1],[1.30,84,.13],[1.95,82,.11],[2.28,79,.1],[2.60,84,.13],[3.00,87,.17],[3.90,86,.13],[4.55,84,.11],[4.88,82,.11],[5.20,79,.13],[5.20,82,.08]].forEach(([t,m,v])=>piano(t,m,v,0.1));
// harp sweep into the heart burst
const harp=(t0,m,vel)=>{const f=mtof(m),i0=Math.round(t0*SR),n=Math.round(2*SR);for(let k=0;k<n;k++){const t=k/SR;const v=Math.sin(2*Math.PI*f*t)+0.3*Math.sin(4*Math.PI*f*t)*Math.exp(-t*6);add(i0+k,v*Math.min(1,t/0.002)*Math.exp(-t*2.4)*vel,0.3*Math.sin(m));}};
[63,65,67,70,72,75,77,79,82,84,87,89,91].forEach((m,j)=>harp(2.62+j*0.029,m,0.045));
// soft cymbal swell to 3.0 and a gentle shimmer after
{const hp=biquad('hp',6000,0.7);const s0=Math.round(2.3*SR);for(let k=0;k<Math.round(0.7*SR);k++){const t=k/SR;add(s0+k,hp(rnd()*2-1)*Math.pow(t/0.7,2.2)*0.07,0);}
 const hp2=biquad('hp',5000,0.7);const s1=Math.round(3.0*SR);for(let k=0;k<Math.round(2.2*SR);k++){const t=k/SR;add(s1+k,hp2(rnd()*2-1)*Math.exp(-t*2.2)*0.035,0);}}
// chimes at the end
const bell=(t0,m,vel)=>{const f=mtof(m),i0=Math.round(t0*SR),n=Math.round(2.2*SR);for(let k=0;k<n;k++){const t=k/SR;const v=Math.sin(2*Math.PI*f*t)+.35*Math.sin(2*Math.PI*f*2.76*t)*Math.exp(-t*5);add(i0+k,v*Math.min(1,t/0.002)*Math.exp(-t*2.2)*vel,0.15);}};
[[5.25,94],[5.4,98],[5.55,101],[5.75,103]].forEach(([t,m])=>bell(t,m,0.03));
// ---------- reverb + write ----------
function reverb(buf,mix){const combs=[1557,1617,1491,1422,1277,1356].map(d=>({d,b:new Float32Array(d),i:0}));const aps=[225,556,441].map(d=>({d,b:new Float32Array(d),i:0}));const out=new Float32Array(buf.length);
 for(let n=0;n<buf.length;n++){let s=0;for(const c of combs){const y=c.b[c.i];c.b[c.i]=buf[n]+y*0.84;c.i=(c.i+1)%c.d;s+=y;}s/=6;for(const a of aps){const y=a.b[a.i];const v=-0.5*s+y;a.b[a.i]=s+0.5*y;a.i=(a.i+1)%a.d;s=v;}out[n]=buf[n]+s*mix;}return out;}
const OL=reverb(L,0.5),OR=reverb(R,0.5);let pk=0;for(let n=0;n<N;n++){const t=n/SR;const f=t>DUR-0.6?Math.max(0,(DUR-t)/0.6):1;OL[n]*=f;OR[n]*=f;pk=Math.max(pk,Math.abs(OL[n]),Math.abs(OR[n]));}
const g=0.89/pk;const data=Buffer.alloc(N*4);for(let n=0;n<N;n++){data.writeInt16LE(Math.round(Math.max(-1,Math.min(1,OL[n]*g))*32767),n*4);data.writeInt16LE(Math.round(Math.max(-1,Math.min(1,OR[n]*g))*32767),n*4+2);}
const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+data.length,4);h.write('WAVE',8);h.write('fmt ',12);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(SR,24);h.writeUInt32LE(SR*4,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(data.length,40);
fs.writeFileSync(process.argv[2],Buffer.concat([h,data]));console.log('peak',pk.toFixed(3));
