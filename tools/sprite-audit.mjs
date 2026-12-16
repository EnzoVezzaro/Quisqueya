// Cast coherence audit with codixel's measures (P.edgeCheck, binary alpha,
// soles, heights, outline darkness, head steadiness). Runs in
// `npm run check:sprites` after tools/sprite-check.py; exits 1 on a failure.
//
//   node tools/sprite-audit.mjs           check
//   node tools/sprite-audit.mjs --report  also print every hero's numbers
import {createRequire} from 'node:module';
import {leanOf,leanRow} from '../src/carrera.js';
const require=createRequire(import.meta.url);
const P=require('./codixel/pixel.js');

const report=process.argv.includes('--report');
const errors=[],notes=[];
const A=p=>p>>>24,R=p=>p&255,G=p=>(p>>8)&255,B=p=>(p>>16)&255;
const lum=p=>.3*R(p)+.59*G(p)+.11*B(p);

function grid(file,cw,ch){
  const img=P.load(file),cols=Math.floor(img.w/cw);
  return i=>P.crop(img,i%cols*cw,Math.floor(i/cols)*ch,cw,ch);
}
function measure(b){
  let top=-1,bot=-1,semi=0,n=0;
  for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
    const a=A(b.px[y*b.w+x]);if(!a)continue;
    n++;if(a<255)semi++;if(top<0)top=y;bot=y;
  }
  const solid=(x,y)=>x>=0&&y>=0&&x<b.w&&y<b.h&&A(b.px[y*b.w+x])>0;
  let edge=0,dark=0,face=0;
  for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
    if(!solid(x,y))continue;
    if(!solid(x+1,y)||!solid(x-1,y)||!solid(x,y+1)||!solid(x,y-1)){edge++;if(lum(b.px[y*b.w+x])<45)dark++;}
    if(y>=top+4&&y<top+10)face=Math.max(face,x);
  }
  return {n,top,bot,h:bot-top+1,semi,dark:edge?dark/edge:1,face};
}
const leaned=(b,s)=>{
  if(!s)return b;
  const o=new P.Buf(b.w,b.h);
  for(let y=0;y<b.h;y++){const d=leanRow(s,y);for(let x=0;x<b.w;x++){const sx=x-d;if(sx>=0&&sx<b.w)o.px[y*b.w+x]=b.px[y*b.w+sx];}}
  return o;
};

// The playable cast: 14 heroes (Yaí, hero 0, has her own atlas).
const hero=grid('public/assets/generaciones.png',64,52);
// The darkest-outlined painted ground cells reach 0.65; the faded airborne ones were 0.41-0.60.
const OUTLINE_MIN=.62,LEAN_MAX=3;
for(let h=1;h<15;h++){
  const ground=[0,1,2,3,4,5,6,7].map(k=>measure(hero(h*8+k)));
  const air=[0,1,2].map(k=>measure(hero(144+(h-1)*3+k)));
  const run=[1,2,3,4].map(k=>measure(leaned(hero(h*8+k),leanOf(h,k))));
  const faces=run.map(m=>m.face),rock=Math.max(...faces)-Math.min(...faces);
  [...ground,...air].forEach((m,k)=>{
    const cell=k<8?h*8+k:144+(h-1)*3+k-8;
    if(!m.n)errors.push(`hero ${h} cell ${cell}: empty`);
    if(m.bot!==49)errors.push(`hero ${h} cell ${cell}: soles on row ${m.bot+1}, not 50`);
    if(m.semi)errors.push(`hero ${h} cell ${cell}: ${m.semi} half-transparent pixels`);
    if(m.dark<OUTLINE_MIN)errors.push(`hero ${h} cell ${cell}: only ${(m.dark*100).toFixed(0)}% of the outline is dark (painted cast: 65%+)`);
  });
  if(ground[0].h<46||ground[0].h>49)errors.push(`hero ${h}: standing height ${ground[0].h} px (cast: 47-48)`);
  if(rock>LEAN_MAX)errors.push(`hero ${h}: head rocks ${rock} px across the run (max ${LEAN_MAX}); rerun tools/coherencia.mjs`);
  if(report)notes.push(`hero ${String(h).padStart(2)}  stand ${ground[0].h}px  run heights ${run.map(m=>m.h).join('/')}  head rock ${rock}px  outline ground ${Math.min(...ground.map(m=>m.dark)).toFixed(2)} air ${Math.min(...air.map(m=>m.dark)).toFixed(2)}`);
}
for(let i=120;i<144;i++){
  const m=measure(hero(i));
  if(m.n&&m.dark<OUTLINE_MIN)errors.push(`townsfolk cell ${i}: only ${(m.dark*100).toFixed(0)}% of the outline is dark`);
  if(m.semi)errors.push(`townsfolk cell ${i}: ${m.semi} half-transparent pixels`);
}

// Walking rivals and the overseer's lash share the 64 × 52 cell and soles on row 50.
const walkers=[['pasos',grid('public/assets/pasos.png',64,52),[0,1,2,3,4,5,6,7].flatMap(r=>[r*4,r*4+1,r*4+2,r*4+3])],
  ['mayoral',grid('public/assets/mayoral.png',64,52),[0,1,2,3,4,5,6,7]]];
for(const [name,cell,cells] of walkers)for(const i of cells){
  const m=measure(cell(i));
  if(m.bot!==49)errors.push(`${name} cell ${i}: soles on row ${m.bot+1}, not 50`);
  if(m.semi)errors.push(`${name} cell ${i}: ${m.semi} half-transparent pixels`);
}

if(report)console.log(notes.join('\n'));
if(errors.length){console.error('SPRITE AUDIT FAILED\n- '+errors.join('\n- '));process.exit(1);}
console.log('sprite audit passed: 14 heroes, 24 townsfolk, 8 rival walks, overseer lash');
