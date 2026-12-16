// Preview of Yaí planting yuca (src/siembra.js) with her real atlas frames.
//   node tools/siembra.mjs   → .ohmygame/local/revision/siembra.png + .gif
import {createRequire} from 'node:module';
import {writeFileSync,mkdirSync} from 'node:fs';
import {SOW,REACH,sowPose,mound,cutting,entry,clods,planted} from '../src/siembra.js';
const require=createRequire(import.meta.url);
const P=require('./codixel/pixel.js');

const img=P.load('public/assets/yai.png');
const key=P.crop(img,0,0,img.w,img.h);
for(let i=0;i<key.px.length;i++){const p=key.px[i];if(Math.min(p&255,(p>>16)&255)-((p>>8)&255)>85)key.px[i]=0;}
// Crop, anchor and height multiplier from src/ancestralArt.js.
const art=([x,y,w,h,a=.5,s=1])=>{const dh=Math.round(48*s);return {buf:P.resize(P.crop(key,x,y,w,h),Math.round(dh*w/h),dh),a};};
const idle=art([67,26,155,275,.61]),crouch=art([989,703,219,225,.48,.84]);

// A canvas-like context over a codixel buffer, for fillRect drawing.
function ctx(buf){
  return {fillStyle:'#000',fillRect(x,y,w,h){
    const s=this.fillStyle,a=s.length>7?parseInt(s.slice(7,9),16)/255:1;
    const c=[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
      if(i<0||j<0||i>=buf.w||j>=buf.h)continue;
      const o=buf.px[j*buf.w+i],m=a<1?P.mix(o,P.rgb(...c),a):P.rgb(...c);
      buf.px[j*buf.w+i]=m;
    }}};
}
const W=96,H=64,FEET=56,SOIL=P.rgb(84,96,58),SKY=P.rgb(58,64,52);
function frame(k,tail){
  const b=new P.Buf(W,H);b.clear(SKY);b.rect(0,FEET,W,H,SOIL);
  const c=ctx(b),mx=60,yx=mx-REACH;
  if(tail!=null){
    planted(c,mx,FEET);
    const f=tail<.5?crouch:idle;
    b.sprite(f.buf,Math.round(yx-f.buf.w*f.a),FEET-f.buf.h);
    return b;
  }
  const {depth,dip}=sowPose(k);
  if(k<0){mound(c,mx,FEET);b.sprite(idle.buf,Math.round(yx-idle.buf.w*idle.a),FEET-idle.buf.h);return b;}
  cutting(c,mx,FEET,depth);mound(c,mx,FEET);if(depth)entry(c,mx,FEET);
  const f=crouch.buf,x0=Math.round(yx-f.w*crouch.a),y0=FEET-f.h;
  // The dip lowers everything above her knees by one pixel.
  if(dip){const top=P.crop(f,0,0,f.w,30),low=P.crop(f,0,30,f.w,f.h-30);b.sprite(low,x0,y0+30);b.sprite(top,x0,y0+1);}
  else b.sprite(f,x0,y0);
  clods(c,mx,FEET,k);
  return b;
}
const fps=12,steps=Math.round(SOW*fps);
const seq=[{k:-1,l:'antes'},...Array.from({length:steps+1},(_,i)=>({k:i/steps,l:`k ${(i/steps).toFixed(2)}`})),
  {tail:.2,l:'suelta'},{tail:.8,l:'de pie'}];
const frames=seq.map(s=>frame(s.k??0,s.tail));
mkdirSync('.ohmygame/local/revision',{recursive:true});
const items=frames.map((f,i)=>({buf:f,label:`${i} ${seq[i].l}`,scale:4}));
const strip=new P.Buf(W*frames.length,H);frames.forEach((f,i)=>strip.sprite(f,i*W,0));
const top=P.sheet(items,{cols:5,gap:10}),low=P.sheet([{buf:strip,label:'1X',scale:1}],{gap:10});
const sheet=new P.Buf(Math.max(top.w,low.w),top.h+low.h);sheet.clear([22,22,26]);sheet.sprite(top,0,0);sheet.sprite(low,0,top.h);
P.save(sheet,'.ohmygame/local/revision/siembra.png');
writeFileSync('.ohmygame/local/revision/siembra.gif',P.gif(frames,{delay:seq.map(s=>s.k===-1?600:s.tail===.8?700:1000/fps),scale:4}));
console.log(frames.length,'frames');
