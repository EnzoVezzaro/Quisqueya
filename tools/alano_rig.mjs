// The Spanish war dog (alano), drawn from a photo with codixel (steps 2-4).
//
// Reference: "Spanishalanored1.jpg" by Canarian, Wikimedia Commons, CC BY-SA 4.0
// https://commons.wikimedia.org/wiki/File:Spanishalanored1.jpg
// The cutout comes from tools/alano_recorte.py. The sprite is CC BY-SA 4.0.
//
//   node tools/alano_rig.mjs <cutout.png> preview   → .ohmygame/local/revision/alano.png + .gif
//   node tools/alano_rig.mjs <cutout.png> build     → row 19 of public/assets/pasos.png
//
// Bones are posed on the full-size cutout and every frame is reduced to
// pixels afterwards, with one palette for all four, so the legs can swing
// far without breaking. Frames follow leap() in src/estampas.js: crouch,
// spring, stretch, land. Facing right, soles on row 50 of the 64 × 52 cell.
import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const P=require('./codixel/pixel.js');

const [cutout,mode='preview']=process.argv.slice(2);
const photo=P.load(cutout);
// Fur grain in the photo becomes blotches at 1/9 scale: soften the colours
// first (two box passes of radius 4, alpha-weighted), keep the silhouette.
function soften(b,r){
  let cur=b;
  for(let pass=0;pass<2;pass++){
    const o=new P.Buf(b.w,b.h);
    for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
      const p=cur.px[y*b.w+x];if(!(p>>>24))continue;
      let R=0,G=0,B=0,n=0;
      for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
        const X=x+i,Y=y+j;if(X<0||Y<0||X>=b.w||Y>=b.h)continue;
        const q=cur.px[Y*b.w+X];if(!(q>>>24))continue;
        R+=q&255;G+=(q>>8)&255;B+=(q>>16)&255;n++;
      }
      o.px[y*b.w+x]=P.rgb(R/n|0,G/n|0,B/n|0);
    }
    cur=o;
  }
  return cur;
}
const src=soften(photo,4);
const K=52/src.w;                        // 52 px long: legs stay 3 px thick
const INK=P.rgb(0x1a,0x0f,0x1c);

const rig=new P.Rig(src)
  .bone('body',null,200,120,340,60,0)
  .bone('head','body',345,58,455,100,3)
  .bone('tail','body',62,100,12,205,-1)
  .bone('fore','body',292,150,285,215,1)
  .bone('foreLow','fore',285,215,300,285,1)
  .bone('hind','body',112,140,62,232,1)
  .bone('hindLow','hind',62,232,80,288,1)
  .bind({joint:8,paint:{
    body:[[30,0],[342,0],[346,168],[300,164],[250,168],[176,170],[60,166],[46,112]],
    head:[[346,0],[464,0],[464,200],[350,175]],
    tail:[[0,118],[30,98],[46,104],[42,132],[28,182],[14,218],[0,218]],
    fore:[[252,168],[338,168],[332,218],[262,218]],
    foreLow:[[262,218],[332,218],[350,297],[250,297]],
    hind:[[28,168],[172,170],[146,208],[100,238],[34,238]],
    hindLow:[[34,238],[100,238],[114,297],[36,297]]
  }});

// Radians; + turns clockwise (a hanging leg swings its paw back, the head
// dips its nose). dy lowers the body in source pixels.
const POSES=[
  // Crouch: weight back and low, head level and forward, ready to spring.
  {body:{a:.04,dy:14},head:.06,tail:.15,fore:-.35,foreLow:.65,hind:.3,hindLow:-.5},
  // Spring: the hind legs drive back, the forelegs tuck up, chest rises.
  {body:{a:-.28,dy:0},head:.05,tail:.6,fore:-1.1,foreLow:1.6,hind:.9,hindLow:.5},
  // Stretch: fully extended, forelegs reaching, tail streaming back.
  {body:{a:-.05,dy:-10},head:-.15,tail:1.0,fore:-1.25,foreLow:.15,hind:1.05,hindLow:.45},
  // Land: nose down, forelegs braced forward, hind legs tucked under.
  {body:{a:.2,dy:6},head:0,tail:.4,fore:-.5,foreLow:-.05,hind:-.45,hindLow:1.0}
];
// The iron collar sits on the neck just behind the head (source pixels):
// from the nape to the throat, spikes out along the nape side.
const COLLAR=[[338,36],[350,146]];

function frame(pose){
  const big=new P.Buf(800,520);big.ox=-160;big.oy=-140;
  rig.draw(big,0,0,pose);
  return {big,T:rig.pose(pose)};
}
// The coat is repainted on a hue-shifted ramp, like the cast: shade toward
// plum, light toward ochre. Each pixel keeps its photo value, stretched to
// the ramp's full range (same stretch for every frame), with dither only
// where two bands meet. The open mouth keeps its red.
const RAMP=P.hueRamp(7,{hue:24,sat:.5,shift:32,satDrop:.3,light:[.12,.64]});
const MOUTH=P.rgb(0xa8,0x2c,0x34),TOOTH=P.rgb(0xee,0xe6,0xd2);
const lum=p=>(.3*(p&255)+.59*((p>>8)&255)+.11*((p>>16)&255))/255;
const vals=[];for(const p of src.px)if(p>>>24)vals.push(lum(p));vals.sort((a,b)=>a-b);
const LO=vals[Math.floor(vals.length*.02)],HI=vals[Math.floor(vals.length*.985)];
// Only the dog's main piece: stray joint slivers fall away.
function largest(b){
  const seen=new Int32Array(b.w*b.h).fill(-1);let best=-1,bestN=0,id=0;
  for(let i=0;i<b.px.length;i++){
    if(!(b.px[i]>>>24)||seen[i]>=0)continue;
    const stack=[i];seen[i]=id;let n=0;
    while(stack.length){const k=stack.pop();n++;const x=k%b.w,y=k/b.w|0;
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=b.w||Y>=b.h)continue;
        const q=Y*b.w+X;if(b.px[q]>>>24&&seen[q]<0){seen[q]=id;stack.push(q);}}}
    if(n>bestN){bestN=n;best=id;}id++;
  }
  const o=new P.Buf(b.w,b.h);
  for(let i=0;i<b.px.length;i++)if(seen[i]===best)o.px[i]=b.px[i];
  return o;
}
function shade(b){
  const o=new P.Buf(b.w,b.h);
  // Form: in each column the back catches the light and the belly turns
  // away from it, so tones follow the body, not the photo's blotches.
  const top=[],bot=[];
  for(let x=0;x<b.w;x++){top[x]=-1;for(let y=0;y<b.h;y++)if(b.px[y*b.w+x]>>>24){if(top[x]<0)top[x]=y;bot[x]=y;}}
  for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
    const p=b.px[y*b.w+x];if(!(p>>>24))continue;
    const r=p&255,g=(p>>8)&255,bl=(p>>16)&255;
    if(r>g+50&&r>130&&bl>70){o.pset(x,y,r>200&&g>150?TOOTH:MOUTH);continue;}
    const photoV=Math.max(0,Math.min(1,(lum(p)-LO)/(HI-LO)));
    const span=Math.max(1,bot[x]-top[x]),form=1-Math.min(1,(y-top[x])/Math.min(span,12));
    const v=.5*photoV+.5*(.15+.75*form);
    o.pset(x,y,RAMP[P.band(v,7,x,y)]);
  }
  return P.cleanup(o,{tol:20});
}

function pixels(pose){
  const {big,T}=frame(pose);
  const b=P.bounds(big);
  const crop=P.crop(big,b.x,b.y,b.w,b.h);
  let s=P.resize(crop,Math.max(1,Math.round(b.w*K)),Math.max(1,Math.round(b.h*K)));
  s=largest(shade(s));
  // The collar, mapped through the head-side of the body bone into frame pixels.
  const at=([x,y])=>{const [X,Y]=P.Rig.apply(T[0],x,y);return [(X-big.ox-b.x)*K,(Y-big.oy-b.y)*K];};
  const [a,c]=COLLAR.map(at);
  const n=Math.max(2,Math.round(Math.hypot(c[0]-a[0],c[1]-a[1])));
  const LEATHER=P.rgb(0x4a,0x26,0x20),IRON=P.rgb(0x9a,0x98,0x94),HI=P.rgb(0xd8,0xd6,0xcc);
  for(let i=0;i<=n;i++){
    const x=Math.round(a[0]+(c[0]-a[0])*i/n),y=Math.round(a[1]+(c[1]-a[1])*i/n);
    if(s.get(x,y)>>>24){s.pset(x,y,LEATHER);s.pset(x+1,y,IRON);}
    // Spikes every third pixel, out from the nape and the front.
    if(i%3===1&&i<n-1){s.pset(x-1,y,HI);if(!(s.get(x-2,y)>>>24))s.pset(x-2,y,IRON);}
  }
  // Open jaws on the spring and the stretch: a red gape with one fang.
  if(pose===POSES[1]||pose===POSES[2]){
    for(const [sx,sy,col] of [[420,76,P.rgb(0xa8,0x2c,0x34)],[434,78,P.rgb(0xa8,0x2c,0x34)],[446,80,P.rgb(0xee,0xe6,0xd2)]]){
      const [X,Y]=P.Rig.apply(T[1],sx,sy);const mx=Math.round((X-big.ox-b.x)*K),my=Math.round((Y-big.oy-b.y)*K);
      if(s.get(mx,my)>>>24)s.pset(mx,my,col);
    }
  }
  // The eye: amber with a dark pupil, where the photo's eye is.
  const EYE=[430,37];
  {const [X,Y]=P.Rig.apply(T[1],...EYE);const ex=Math.round((X-big.ox-b.x)*K),ey=Math.round((Y-big.oy-b.y)*K);
   if(s.get(ex,ey)>>>24){s.pset(ex,ey,P.rgb(0xf2,0xc8,0x5a));s.pset(ex-1,ey,INK);}}
  s=P.outline(s,INK);
  return s;
}

const frames=POSES.map(pixels);
// Into 64 × 52 cells: centred on x 32, soles on row 49 (last opaque row).
const cells=frames.map(f=>{
  const c=new P.Buf(64,52),b=P.bounds(f);
  c.sprite(P.crop(f,b.x,b.y,b.w,b.h),Math.round(32-b.w/2),50-b.h);
  return c;
});

if(mode==='preview'){
  const names=['0 agacha','1 impulso','2 estira','3 cae'];
  const PLAIN=P.rgb(58,64,52);
  const flat=b=>{const o=new P.Buf(b.w,b.h);o.clear(PLAIN);o.sprite(b,0,0);return o;};
  const own=P.ruler(rig.ownerMap(),1,{step:40});
  rig.drawBones(own,0,0,{},{scale:1});
  const ref=P.resize(src,Math.round(src.w*K));
  const strip=new P.Buf(64*6,52);strip.clear(PLAIN);
  const old=P.load('public/assets/pasos.png');
  strip.sprite(P.crop(old,0,19*52,64,52),0,0);strip.sprite(P.crop(old,128,18*52,64,52),64,0);
  cells.forEach((c,i)=>strip.sprite(c,128+i*64,0));
  const top=P.sheet([{buf:own,label:'HUESOS SOBRE LA REFERENCIA',scale:1},{buf:flat(ref),label:'1X FOTO',scale:4}],{gap:10});
  const mid=P.sheet(cells.map((c,i)=>({buf:flat(c),label:names[i],scale:5})),{cols:4,gap:10});
  const low=P.sheet([{buf:strip,label:'1X: ALANO VIEJO - RATERO - NUEVO 0 1 2 3',scale:2}],{gap:10});
  const W=Math.max(top.w,mid.w,low.w),sheet=new P.Buf(W,top.h+mid.h+low.h);sheet.clear([22,22,26]);
  sheet.sprite(top,0,0);sheet.sprite(mid,0,top.h);sheet.sprite(low,0,top.h+mid.h);
  P.save(sheet,'.ohmygame/local/revision/alano.png');
  const loop=[0,0,1,2,2,3,3].map(i=>flat(cells[i]));
  writeFileSync('.ohmygame/local/revision/alano.gif',P.gif(loop,{delay:110,scale:4}));
  frames.forEach((f,i)=>{const m=P.edgeCheck(f),cc=P.colorCount(f);
    console.log(i,'size',f.w+'x'+f.h,'colours',cc.length,'top',(cc[0].share*100).toFixed(0)+'%','nubs',m.nubs.length,'strips',m.strips.length,'holes',m.holes.length);});
}else if(mode==='debug'){
  const {big}=frame(POSES[0]);const b=P.bounds(big);const crop=P.crop(big,b.x,b.y,b.w,b.h);
  P.save(P.sheet(POSES.map(p=>{const {big}=frame(p);const b=P.bounds(big);return {buf:P.crop(big,b.x,b.y,b.w,b.h)};}),{cols:2,gap:10}),'.ohmygame/local/revision/_rigdbg.png');
}else if(mode==='build'){
  const sheet=P.load('public/assets/pasos.png');
  for(let i=0;i<4;i++){
    for(let y=0;y<52;y++)for(let x=0;x<64;x++)sheet.px[(19*52+y)*sheet.w+i*64+x]=cells[i].px[y*64+x];
  }
  P.save(sheet,'public/assets/pasos.png');
  console.log('row 19 of pasos.png written');
}
