// Preview of the chapter I gestures (src/gestos.js) with Yaí's real frames.
//   node tools/gestos.mjs   → .ohmygame/local/revision/gestos.png + .gif
import {createRequire} from 'node:module';
import {writeFileSync,mkdirSync} from 'node:fs';
import * as G from '../src/gestos.js';
const require=createRequire(import.meta.url);
const P=require('./codixel/pixel.js');

const unkey=b=>{for(let i=0;i<b.px.length;i++){const p=b.px[i];if(Math.min(p&255,(p>>16)&255)-((p>>8)&255)>85)b.px[i]=0;}return b;};
const yai=unkey(P.load('public/assets/yai.png')),page=unkey(P.load('public/assets/yucayeque.png'));
const stamps=P.load('public/assets/estampas.png');
// Crops, anchors and height multipliers from src/ancestralArt.js.
const art=(src,[x,y,w,h,a=.5,s=1],H=48)=>{const dh=Math.round(H*s);return {buf:P.resize(P.crop(src,x,y,w,h),Math.round(dh*w/h),dh),a};};
const F={idle:art(yai,[67,26,155,275,.61]),jump:art(yai,[680,18,195,269,.49,.98]),climb:art(yai,[52,662,187,269,.52,.95]),
  fall:art(yai,[675,659,188,195,.47,.74]),swim:art(yai,[18,1031,279,126,.5,.46])};
const fish=P.resize(P.crop(page,610,595,264,193),18),stone=P.resize(P.crop(page,641,356,238,220),29);
const paddler=art(page,[1192,13,157,314,.38],40);
const ball=P.resize(P.crop(stamps,0,0,96,96),40,40);

function ctx(buf){
  return {fillStyle:'#000',fillRect(x,y,w,h){
    const s=this.fillStyle,a=s.length>7?parseInt(s.slice(7,9),16)/255:1;
    const c=[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
      if(i<0||j<0||i>=buf.w||j>=buf.h)continue;
      const o=buf.px[j*buf.w+i];buf.px[j*buf.w+i]=a<1?P.mix(o,P.rgb(...c),a):P.rgb(...c);
    }}};
}
const W=112,H=80,FEET=72;
const put=(b,f,x,feet)=>b.sprite(f.buf,Math.round(x-f.buf.w*f.a),Math.round(feet-f.buf.h));
const scene=(sky,soil)=>{const b=new P.Buf(W,H);b.clear(P.rgb(...sky));if(soil)b.rect(0,FEET,W,H,P.rgb(...soil));return b;};

// Batey: she leaps at the ball, strikes it with her hip, the ball flies off.
function batey(s){
  const b=scene([58,72,66],[150,118,78]),c=ctx(b),bx=50,by=62;
  if(s<0){put(b,F.jump,46+s*28,FEET-30-(s+1)*14);b.sprite(ball,bx-20,by-39);return b;}
  // Her hip meets the ball's front edge (ball centre is 17 px above its base).
  const x=bx+11-G.HIP[0],feet=by-17-G.HIP[1];
  if(s<G.STRIKE){put(b,F.fall,x,feet);G.hipFlash(c,x+G.HIP[0]-3,feet+G.HIP[1],s/G.STRIKE);}
  else put(b,F.jump,x,feet-Math.round((s-G.STRIKE)*60));
  const {dx,dy}=G.ballArc(s,1);b.sprite(ball,Math.round(bx+dx-20),Math.round(by+dy-39));
  return b;
}
// River: she swims to the fish, the cotton net opens and closes on it; then
// the catch hangs from a float.
function river(s){
  const b=scene([32,74,96]),c=ctx(b);b.rect(0,0,W,10,P.rgb(120,170,180));
  const fx=72,fy=48,x=40,feet=58;
  if(s<1){
    put(b,F.swim,x,feet);
    b.sprite(fish,fx-9,fy-6);
    if(s>=0)G.netFan(c,x+18,feet-12,fx,fy,s);
    return b;
  }
  put(b,F.swim,x-Math.round((s-1)*20),feet);
  G.netLine(c,fx,8,fy,(s-1)*2);
  // The float: a small higüero gourd on the surface.
  G.float(c,fx,9);
  b.sprite(fish,fx-9,fy-6);G.netBag(c,fx,fy);
  return b;
}
// Cave: she reaches up and draws a charcoal figure on the wall.
function cave(s){
  const b=scene([92,84,76],[60,52,52]),c=ctx(b),x=44;
  const hx=x+G.REACH_HAND[0],hy=FEET+G.REACH_HAND[1],fx=hx-3,fy=hy-9;
  b.sprite(stone,72,FEET-stone.h+2);
  if(s<0){put(b,F.idle,x,FEET);return b;}
  const tip=G.pictograph(c,fx,fy,Math.min(1,s));
  if(s<1){put(b,F.climb,x,FEET);if(tip)G.dust(c,fx+tip[0],fy+tip[1],s*3);}
  else put(b,F.idle,x-6,FEET);
  return b;
}
// Coast: she raises the guamo to her lips and blows; the families answer.
function coast(s){
  const b=scene([150,190,200],[220,196,140]),c=ctx(b),x=36;
  put(b,paddler,96,FEET);
  if(s<0){put(b,F.idle,x,FEET);return b;}
  put(b,F.climb,x,FEET);
  const m=[x+G.BLOW_MOUTH[0],FEET+G.BLOW_MOUTH[1]],h=[x+G.BLOW_HAND[0],FEET+G.BLOW_HAND[1]];
  G.conch(c,...m,...h);
  G.rings(c,h[0]+2,h[1]-2,s);
  return b;
}

const fps=12,rows=[
  ['batey',batey,[-1,-.5,0,.08,.16,.3,.45,.6,.8]],
  ['red',river,[-1,0,.3,.6,1,1.2,1.6]],
  ['cueva',cave,[-1,0,.15,.3,.45,.6,.8,1,1.3]],
  ['guamo',coast,[-1,0,.15,.3,.45,.6,.8]]
];
mkdirSync('.ohmygame/local/revision',{recursive:true});
const sheets=[],gif=[];
for(const [name,fn,steps] of rows){
  const frames=steps.map(s=>fn(s));
  sheets.push(P.sheet(frames.map((f,i)=>({buf:f,label:`${name} ${steps[i]}`,scale:3})),{cols:9,gap:6}));
  const strip=new P.Buf(W*frames.length,H);frames.forEach((f,i)=>strip.sprite(f,i*W,0));
  sheets.push(P.sheet([{buf:strip,label:'1X',scale:1}],{gap:6}));
  // GIF: each gesture at real speed.
  const T=name==='batey'?.8:name==='red'?1.6:name==='cueva'?1.3:G.BLOW;
  gif.push(...Array.from({length:6},()=>fn(-1)));
  for(let t=0;t<=T;t+=1/fps)gif.push(fn(name==='red'?t/.18*(t<.18?1:0)+(t>=.18?1+(t-.18):0):name==='cueva'?t/.6:name==='guamo'?t/G.BLOW:t));
}
const w=Math.max(...sheets.map(s=>s.w)),h=sheets.reduce((n,s)=>n+s.h,0);
const sheet=new P.Buf(w,h);sheet.clear([22,22,26]);let y=0;for(const s of sheets){sheet.sprite(s,0,y);y+=s.h;}
P.save(sheet,'.ohmygame/local/revision/gestos.png');
writeFileSync('.ohmygame/local/revision/gestos.gif',P.gif(gif,{delay:1000/fps,scale:3}));
console.log(sheet.w,sheet.h,gif.length,'gif frames');
