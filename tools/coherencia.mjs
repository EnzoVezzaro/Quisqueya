// Make the hero cast read as one set (codixel method: measure, preview, then bake).
//
//   node tools/coherencia.mjs preview   sheet in .ohmygame/local/previews/coherencia.png
//   node tools/coherencia.mjs build     writes generaciones.png and src/carreraAtlas.js
//
// Two fixes, both measured against the heroes' own grounded frames:
//  - Outline: the 1 px silhouette ring of frames that lost the cast's dark
//    outline (some airborne cells, the standing townsfolk) is darkened toward
//    the cast's outline colour, one ramp step lighter on edges facing the
//    top-left light, as codixel's selout does, but inside the silhouette so
//    nothing grows or moves.
//  - Run lean: in the run cycle the hips stay on x 32 but some heroes lean
//    their shoulders 5-8 px differently from step to step, so the head rocks.
//    The table this writes holds, per hero and run frame, how far to move the
//    head so the lean stays within LEAN_SPAN; eraArt shears the rows above the
//    waist by it when the sheet loads (the PNG and the outfit cells keep their
//    painted pixels, so tools/vestuario.py stays valid).
import {createRequire} from 'node:module';
import {writeFileSync,mkdirSync} from 'node:fs';
const require=createRequire(import.meta.url);
const P=require('./codixel/pixel.js');
import {leanRow} from '../src/carrera.js';  // the same row shear eraArt applies at load

const SHEET='public/assets/generaciones.png';
const CW=64,CH=52,WAIST=31,HEAD_ROW=12;
const OUTLINE=[28,10,42];          // median of the grounded heroes' dark outline
const DARK=45,WANT_DARK=0.72;      // grounded heroes: 79% of edge pixels under 45
const LEAN_SPAN=3;                 // heroes 2, 8 and 9 rock 2-3 px and read steady
const AIRBORNE=n=>18*8+(n-1)*3;

const A=p=>p>>>24,R=p=>p&255,G=p=>(p>>8)&255,B=p=>(p>>16)&255;
const rgba=(r,g,b)=>(255<<24|b<<16|g<<8|r)>>>0;
const lum=p=>.3*R(p)+.59*G(p)+.11*B(p);
const cellOf=(img,i)=>P.crop(img,(i%8)*CW,Math.floor(i/8)*CH,CW,CH);
const opaque=(b,x,y)=>x>=0&&y>=0&&x<b.w&&y<b.h&&A(b.px[y*b.w+x])>0;

function edges(b){
  const out=[];
  for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
    if(!opaque(b,x,y))continue;
    const open=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>!opaque(b,x+dx,y+dy));
    if(open.length)out.push({x,y,lit:open.some(([dx,dy])=>dx<0||dy<0)});
  }
  return out;
}
export function darkShare(b){const e=edges(b);return e.filter(({x,y})=>lum(b.px[y*b.w+x])<DARK).length/e.length;}

// Darken light edge pixels toward the outline colour, keeping a hint of
// their own hue; lit edges stay one step lighter.
function outline(b){
  const o=new P.Buf(b.w,b.h);o.px.set(b.px);
  for(const {x,y,lit} of edges(b)){
    const p=b.px[y*b.w+x];if(lum(p)<DARK)continue;
    const keep=lit?.62:.22,k=lit?.28:.7;
    const c=[R(p),G(p),B(p)].map((v,i)=>Math.round(v*keep*(1-k)+OUTLINE[i]*k));
    o.px[y*b.w+x]=rgba(...c);
  }
  return o;
}

// Identity: airborne cells drawn with another hair colour or a lighter skin
// than the hero's grounded frames. Hair areas are read off P.ruler (codixel:
// do not guess, paint the region); inside them the darker hair tones, and
// elsewhere the skin tones, are mapped by brightness rank onto the colours
// of the same part in the hero's own grounded cells, so shading is kept.
const IDENTITY={
  14:{hair:{183:[[17,13],[40,13],[40,22],[38,24],[36,31],[17,31]],
            184:[[20,12],[41,12],[41,23],[37,25],[36,28],[20,28]],
            185:[[11,2],[34,2],[35,10],[32,14],[30,27],[11,27]]},
      skin:true, from:{hair:[112,[20,2,36,22]],skin:[112,[27,6,38,17]]}},
  8:{hair:{165:[[37,18],[50,18],[50,22],[46,24],[44,30],[37,30]],
           166:[[33,15],[46,15],[46,21],[42,23],[40,28],[33,28]],
           167:[[25,8],[38,8],[38,13],[35,15],[33,22],[25,22]]},
     skin:false, from:{hair:[64,[18,0,36,16]]}},
};
function hsv(p){
  const r=R(p)/255,g=G(p)/255,b=B(p)/255,mx=Math.max(r,g,b),d=mx-Math.min(r,g,b);
  let h=!d?0:mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360;
  return [h,mx?d/mx:0,mx];
}
const warmDark=p=>{const [h,s,v]=hsv(p);return (h>=290||h<=40)&&s>.2&&v<.56;};
const coolDark=p=>{const [h,s,v]=hsv(p);return h>=200&&h<300&&v<.6;};
const skinTone=p=>{const [h,s,v]=hsv(p);return h>8&&h<40&&s>.3&&v>=.5;};
function inside(poly,x,y){
  let c=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [xi,yi]=poly[i],[xj,yj]=poly[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;
  }
  return c;
}
function sample(img,[cell,[x0,y0,x1,y1]],test){
  const b=cellOf(img,cell),out=[];
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const p=b.px[y*CW+x];if(A(p)&&test(p))out.push(p);}
  return out.sort((a,b)=>lum(a)-lum(b));
}
function rankMap(b,where,ramp){
  const idx=[];for(let k=0;k<b.px.length;k++)if(A(b.px[k])&&where(k))idx.push(k);
  idx.sort((a,c)=>lum(b.px[a])-lum(b.px[c]));
  idx.forEach((k,n)=>{b.px[k]=ramp[Math.round(n/Math.max(1,idx.length-1)*(ramp.length-1))];});
  return idx.length;
}
function identity(img,i){
  for(const [hero,spec] of Object.entries(IDENTITY)){
    const poly=spec.hair[i];if(!poly)continue;
    const b=cellOf(img,i),o=new P.Buf(CW,CH);o.px.set(b.px);
    const hairAt=k=>inside(poly,k%CW+.5,Math.floor(k/CW)+.5)&&warmDark(b.px[k]);
    const hair=rankMap(o,hairAt,sample(img,spec.from.hair,coolDark));
    const skin=spec.skin?rankMap(o,k=>!hairAt(k)&&skinTone(b.px[k]),sample(img,spec.from.skin,skinTone)):0;
    return {buf:o,hero:+hero,hair,skin};
  }
  return null;
}

// Front of the face: rightmost opaque pixel a few rows under the crown.
function faceFront(b){
  let top=-1;for(let y=0;y<b.h&&top<0;y++)for(let x=0;x<b.w;x++)if(opaque(b,x,y)){top=y;break;}
  let f=0;for(let y=top+4;y<top+10;y++)for(let x=0;x<b.w;x++)if(opaque(b,x,y))f=Math.max(f,x);
  return f;
}
export function leanShifts(img,hero){
  const f=[1,2,3,4].map(k=>faceFront(cellOf(img,hero*8+k)));
  // The band [lo, lo+LEAN_SPAN] that moves the fewest pixels in total.
  const fit=lo=>f.map(v=>v>lo+LEAN_SPAN?lo+LEAN_SPAN-v:v<lo?lo-v:0);
  let best=null;
  for(let lo=Math.min(...f)-LEAN_SPAN;lo<=Math.max(...f);lo++){
    const s=fit(lo),cost=s.reduce((n,v)=>n+Math.abs(v),0);
    if(!best||cost<best.cost)best={s,cost};
  }
  return best.s;
}
function shear(b,s){
  const o=new P.Buf(b.w,b.h);
  for(let y=0;y<b.h;y++){const d=leanRow(s,y);for(let x=0;x<b.w;x++){const sx=x-d;if(sx>=0&&sx<b.w)o.px[y*b.w+x]=b.px[y*b.w+sx];}}
  return o;
}

function plan(img){
  const outlined=[];
  for(let h=1;h<15;h++)for(let k=0;k<3;k++)outlined.push(AIRBORNE(h)+k);
  for(let i=120;i<144;i++)outlined.push(i);
  const ids=Object.values(IDENTITY).flatMap(v=>Object.keys(v.hair).map(Number));
  const fix=[...new Set([...ids,...outlined.filter(i=>darkShare(cellOf(img,i))<WANT_DARK)])];
  const lean={};for(let h=1;h<15;h++){const s=leanShifts(img,h);if(s.some(Boolean))lean[h]=s;}
  return {fix,lean};
}

// A cell after both fixes: identity first, then the outline where it is light.
export function fixed(img,i){
  const id=identity(img,i),c=id?id.buf:cellOf(img,i);
  return darkShare(c)<WANT_DARK?outline(c):c;
}

function preview(img,{fix,lean}){
  mkdirSync('.ohmygame/local/previews',{recursive:true});
  const ids=[];
  for(const [hero,spec] of Object.entries(IDENTITY)){
    ids.push({buf:cellOf(img,hero*8),label:'h'+hero+' ground'},{buf:cellOf(img,hero*8+5),label:'jump'});
    for(const i of Object.keys(spec.hair).map(Number))ids.push({buf:cellOf(img,i),label:i+''},{buf:fixed(img,i),label:'> '+i});
  }
  P.save(P.sheet(ids,{cols:8,scale:4,gap:6}),'.ohmygame/local/previews/coherencia-identidad.png');
  const items=[];
  for(const i of fix.filter(i=>i<144?i%3===0:true).slice(0,40)){
    const before=cellOf(img,i),after=fixed(img,i);
    items.push({buf:before,label:i+' '+darkShare(before).toFixed(2)},{buf:after,label:'> '+darkShare(after).toFixed(2)});
  }
  P.save(P.sheet(items,{cols:10,scale:3,gap:4}),'.ohmygame/local/previews/coherencia-contorno.png');
  const runs=[],frames=[];
  for(const [h,s] of Object.entries(lean)){
    const cells=[1,2,3,4].map(k=>cellOf(img,h*8+k));
    cells.forEach((c,k)=>runs.push({buf:c,label:'h'+h+' r'+(k+1)}));
    cells.forEach((c,k)=>runs.push({buf:shear(c,s[k]),label:'> '+(s[k]>0?'+':'')+s[k]}));
  }
  P.save(P.sheet(runs,{cols:8,scale:3,gap:4}),'.ohmygame/local/previews/coherencia-carrera.png');
  // Side-by-side GIF of the worst rockers, original left, fixed right.
  const worst=Object.keys(lean).slice(0,6);
  for(let k=0;k<4;k++){
    const f=new P.Buf(CW*2*worst.length,CH);f.rect(0,0,f.w,f.h,0xff2a2633);
    worst.forEach((h,j)=>{
      f.sprite(cellOf(img,h*8+1+k),j*CW*2,0);
      f.sprite(shear(cellOf(img,h*8+1+k),lean[h][k]),j*CW*2+CW,0);
    });
    frames.push(f);
  }
  writeFileSync('.ohmygame/local/previews/coherencia-carrera.gif',P.gif(frames,{delay:83,scale:4}));
}

function build(img,{fix,lean}){
  const out=new P.Buf(img.w,img.h);out.px.set(img.px);
  for(const i of fix){
    const c=fixed(img,i),x0=(i%8)*CW,y0=Math.floor(i/8)*CH;
    for(let y=0;y<CH;y++)for(let x=0;x<CW;x++)out.px[(y0+y)*img.w+x0+x]=c.px[y*CW+x];
  }
  P.save(out,SHEET);
  const rows=Object.entries(lean).map(([h,s])=>`  ${h}:[${s.join(',')}],`).join('\n');
  writeFileSync('src/carreraAtlas.js',
    '// Written by tools/coherencia.mjs. Per hero, run frames 1-4: how many pixels\n'+
    '// to move the head so the shoulders lean the same on every step. The rows\n'+
    '// above the waist are sheared by it, none at the waist (eraArt.js).\n'+
    `export const WAIST=${WAIST},HEAD_ROW=${HEAD_ROW};\nexport const runLean={\n${rows}\n};\n`);
  console.log(`outlined ${fix.length} cells; lean table for heroes ${Object.keys(lean).join(', ')}`);
}

const mode=import.meta.url.endsWith(process.argv[1]?.split("/").pop()??"")?(process.argv[2]||"preview"):"";
if(mode==='preview'||mode==='build'){
  const img=P.load(SHEET),p=plan(img);
  console.log('cells to fix:',p.fix.join(' '));
  console.log('lean shifts:',JSON.stringify(p.lean));
  (mode==='build'?build:preview)(img,p);
}
