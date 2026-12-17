export const CELL = { width:64, height:64, sole:61 };
export const RATE = 12;
export const CLIPS = {
  reposo:{frames:12,loop:true},
  carrera:{frames:8,loop:true},
  salto:{frames:12,loop:false},
};
export const TINTS = {
  ink:'#160e26', hair:'#291939', hairLight:'#492551', skinDark:'#90352d',
  skin:'#f68144', skinLight:'#ffac63', redDark:'#781633', red:'#ed3432',
  tealDark:'#126066', teal:'#31d8bb', light:'#fff1ce',
};
export const clamp = (n,min,max) => Math.min(max,Math.max(min,n));
const key = [[0,0],[.14,0],[.24,.02],[.49,.43],[.7,.29],[.84,0],[1,0]];
function jumpHeight(t){
  const i=key.findIndex(([end])=>end>=t);if(i<=0)return 0;
  const [start,a]=key[i-1],[end,b]=key[i];return a+(b-a)*(t-start)/(end-start);
}
export function frameIndex(clip,elapsed){
  const {frames,loop}=CLIPS[clip], i=Math.floor(Math.max(0,elapsed)*RATE+1e-8);
  return loop?i%frames:Math.min(i,frames-1);
}
export function sample(clip,index){
  const {frames,loop}=CLIPS[clip];
  const t=clamp(index,0,frames-1)/(loop?frames:frames-1), phase=t*Math.PI*2;
  const run=clip==='carrera', jump=clip==='salto', rise=jump?jumpHeight(t):0;
  const gather=jump?Math.max(0,1-Math.abs(t-.15)*7):0;
  const land=jump?Math.max(0,1-Math.abs(t-.86)*7):0;
  const lift=jump?rise/.43:0;
  const bounce=run? .045*Math.abs(Math.sin(phase)):.012*Math.sin(phase);
  const hip=[0,.67 + bounce-.16*gather-.12*land,0];
  const shoulder=[run?.14:jump?.12*lift:.023,hip[1]+.47,0];
  const head=[shoulder[0]+.075,shoulder[1]+.2,0];
  const limbs=[-1,1].map((side,s)=>{
    const p=phase+s*Math.PI;
    const stride=run?.37*Math.sin(p):jump?side*.13*lift:side*.08;
    const shoeY=run?.19*Math.max(0,-Math.cos(p)):jump?.21*lift*(s?.7:1):0;
    const hz=.155*side;
    const hipAt=[hip[0],hip[1],hz];
    const knee=[stride*.52+.115+.14*gather+.12*land,.34+.32*shoeY,hz];
    const foot=[stride,shoeY,hz];
    const shoulderAt=[shoulder[0],shoulder[1]-.035,hz*1.38];
    const swing=run?-.32*Math.sin(p):jump?.28*lift:0;
    const elbow=[shoulderAt[0]+swing-.11,shoulderAt[1]-.26+lift*.18,hz*1.68];
    const hand=[elbow[0]+.13+swing*.30,elbow[1]-.13+lift*.32,hz*1.55];
    return {hipAt,knee,foot,shoulderAt,elbow,hand};
  });
  return { hip,shoulder,head,limbs,rise,phase };
}
