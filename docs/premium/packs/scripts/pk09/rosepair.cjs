// PK09 symbol = rose 41: two closed roses on crossed gold stems (owner's pick). Single cupped rose for small numbered spots.
const {cupRose,stem,sepals}=require('./rose50/roses.cjs');
const f2=v=>(+v).toFixed(2);
const leafG=(x,y,a,sc=1)=>`<g transform="translate(${f2(x)},${f2(y)}) rotate(${f2(a)}) scale(${sc})"><path d="M0,0 C4,-6 13,-6 17,0 C13,6 4,6 0,0Z" fill="url(#gold)" stroke="#5a3a08" stroke-width=".5"/><path d="M1,0 L15,0" stroke="#7A5210" stroke-width=".6"/></g>`;
function pair(){const R=46,a=cupRose(R*.62,'dark',{gold:1}),b=cupRose(R*.62,'velvet',{});
 return `<defs>${a.defs}${b.defs}</defs><g transform="translate(-16,-8) rotate(-18)"><g transform="translate(0,-6)">${stem(R*.62,'gold',{leaves:0})}${sepals(R*.62,'gold')}</g><g filter="url(#sh)" transform="translate(0,-6)">${a.g}</g></g><g transform="translate(16,-8) rotate(18)"><g transform="translate(0,-6)">${stem(R*.62,'gold',{leaves:0})}${sepals(R*.62,'gold')}</g><g filter="url(#sh)" transform="translate(0,-6)">${b.g}</g></g>${leafG(-4,40,200)}${leafG(4,40,-20)}`;}
// symbol fitted inside radius r, centred at x,y
function roseSym(x,y,r){return `<g transform="translate(${f2(x)} ${f2(y+r*.02)}) scale(${f2(r/50)})">${pair()}</g>`;}
function roseCup(x,y,r,col='dark'){const c=cupRose(r,col,{gold:1});return `<defs>${c.defs}</defs><g transform="translate(${f2(x)} ${f2(y+r*.12)})" filter="url(#sh)">${c.g}</g>`;}
module.exports={roseSym,roseCup,pair};
