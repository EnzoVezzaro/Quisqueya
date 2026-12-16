// Live sprite review with codixel's measures, one sprite at a time.
//
//   node tools/revision.mjs list        every sprite in review order
//   node tools/revision.mjs <id>        sheet + GIF in .ohmygame/local/revision/
//
// The sheet shows the frames numbered at 4x, the same frames at 1x on the
// game's ground colour next to the style anchors (Aroa and Solange standing),
// and the numbers printed below: height, sole row, colours, top colour share,
// dark outline, edge nubs/strips/holes, half-transparent pixels, head bob.
import {createRequire} from 'node:module';
import {writeFileSync,mkdirSync} from 'node:fs';
const require=createRequire(import.meta.url);
const P=require('./codixel/pixel.js');

const OUT='.ohmygame/local/revision';
const A=p=>p>>>24,R=p=>p&255,G=p=>(p>>8)&255,B=p=>(p>>16)&255;
const lum=p=>.3*R(p)+.59*G(p)+.11*B(p);
const cache=new Map();
const page=f=>{if(!cache.has(f))cache.set(f,P.load('public/assets/'+f));return cache.get(f);};
const cells=(f,cw,ch,ids)=>{const img=page(f),cols=Math.floor(img.w/cw);
  return ids.map(i=>P.crop(img,i%cols*cw,Math.floor(i/cols)*ch,cw,ch));};
const range=(a,n)=>Array.from({length:n},(_,i)=>a+i);

// Yaí's painted atlas: magenta keyed out, each crop reduced to its in-game
// height (48 px standing) with binary alpha, as ancestralArt.js does.
const YAI=[[67,26,155,275,1],[378,26,152,275,1],[680,18,195,269,.98],[963,81,268,193,.71],
  [52,353,208,248,.94],[389,353,152,248,.93],[684,349,197,260,.96],[1011,351,171,258,.96],
  [52,662,187,269,.95],[367,646,174,286,1],[675,659,188,195,.74],[989,703,219,225,.84],
  [18,1031,279,126,.46],[338,1031,241,141,.51],[644,1033,278,120,.44],[963,1032,268,123,.45]];
function yai(){
  const img=page('yai.png');
  const key=P.crop(img,0,0,img.w,img.h);
  for(let i=0;i<key.px.length;i++){const p=key.px[i];if(Math.min(R(p),B(p))-G(p)>85)key.px[i]=0;}
  return YAI.map(([x,y,w,h,s])=>{const dh=Math.round(48*s);return P.resize(P.crop(key,x,y,w,h),Math.round(dh*w/h),dh);});
}

const names=['Yaí','Aroa','Inés','Tomás','Catalina','Simón','Solange','Jacinto','Clara','Julián','Ana','Berto','Elena','Luz','Mar'];
const HERO_LABELS=['quieto','carrera 1','carrera 2','carrera 3','carrera 4','salto','lanza 6','lanza 7','impulso','caida','trepa'];
const hero=h=>cells('generaciones.png',64,52,[...range(h*8,8),...range(144+(h-1)*3,3)]);
const PASOS=['tributo (1492)','mayoral','aduana','jinete','patrulla','agente','corredor','streamer','cotorra amiga',
  'barril','periodico','moto','corredora 12','corredora 13','corredora 14','corredora 15','corredor 16','corredor 17','ratero','alano'];

export const catalogue=[
  {id:'yai',title:'Yaí (heroína 0, capítulo I)',frames:yai,labels:['quieto 1','quieto 2','salto','embestida','carrera 1','carrera 2','carrera 3','carrera 4','trepa 1','trepa 2','caida','aterriza','nado 1','nado 2','nado 3','nado 4'],loops:{carrera:[4,5,6,7],nado:[12,13,14,15]}},
  ...range(1,14).map(h=>({id:'heroe'+h,title:`${names[h]} (heroína/héroe ${h})`,frames:()=>hero(h),labels:HERO_LABELS,loops:{carrera:[1,2,3,4]}})),
  {id:'vecinos',title:'Gente del pueblo (24 celdas)',frames:()=>cells('generaciones.png',64,52,range(120,24))},
  ...PASOS.map((t,r)=>({id:'pasos'+r,title:`pasos.png fila ${r}: ${t}`,frames:()=>cells('pasos.png',64,52,range(r*4,4)),loops:{paso:[0,1,2,3]}})),
  {id:'mayoral',title:'Mayoral con látigo',frames:()=>cells('mayoral.png',64,52,range(0,8)),loops:{latigo:range(0,8)}},
];

const PLAIN=P.rgb(58,64,52);
function flat(b){const o=new P.Buf(b.w,b.h);for(let i=0;i<b.px.length;i++)o.px[i]=A(b.px[i])?b.px[i]:PLAIN;return o;}
function measure(b){
  let top=-1,bot=-1,semi=0,n=0,left=b.w,right=-1;
  const solid=(x,y)=>x>=0&&y>=0&&x<b.w&&y<b.h&&A(b.px[y*b.w+x])>0;
  for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){const a=A(b.px[y*b.w+x]);if(!a)continue;
    n++;if(a<255)semi++;if(top<0)top=y;bot=y;left=Math.min(left,x);right=Math.max(right,x);}
  let edge=0,dark=0;
  for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){if(!solid(x,y))continue;
    if(!solid(x+1,y)||!solid(x-1,y)||!solid(x,y+1)||!solid(x,y-1)){edge++;if(lum(b.px[y*b.w+x])<45)dark++;}}
  const cc=P.colorCount(b),e=P.edgeCheck(b);
  return {n,top,bot,h:bot-top+1,w:right-left+1,semi,dark:edge?dark/edge:0,colors:cc.length,topShare:cc[0]?.share||0,
    nubs:e.nubs.length,strips:e.strips.length,holes:e.holes.length};
}

function review(entry){
  mkdirSync(OUT,{recursive:true});
  const frames=entry.frames(),labels=entry.labels||frames.map((_,i)=>String(i));
  const ms=frames.map(measure);
  const anchors=hero(1).slice(0,1).concat(hero(6).slice(0,1));
  const W=Math.max(...frames.map(f=>f.w)),H=Math.max(...frames.map(f=>f.h));
  const strip=new P.Buf((W+4)*frames.length+2*68+8,Math.max(H,52)+4);strip.clear(PLAIN);
  anchors.forEach((a,i)=>strip.sprite(a,2+i*68,strip.h-54));
  frames.forEach((f,i)=>strip.sprite(f,2*68+8+i*(W+4),strip.h-f.h-2));
  const items=frames.map((f,i)=>({buf:f,label:`${i} ${labels[i]||''}`.trim(),scale:4}));
  const top=P.sheet(items,{cols:Math.min(8,frames.length),gap:10});
  const low=P.sheet([{buf:strip,label:'1X Y 2X: AROA - SOLANGE - FRAMES',scale:2}],{gap:10});
  const sheet=new P.Buf(Math.max(top.w,low.w),top.h+low.h);sheet.clear([22,22,26]);
  sheet.sprite(top,0,0);sheet.sprite(low,0,top.h);
  const file=`${OUT}/${entry.id}.png`;P.save(sheet,file);
  for(const [name,ids] of Object.entries(entry.loops||{})){
    const fw=Math.max(...ids.map(i=>frames[i].w)),fh=Math.max(...ids.map(i=>frames[i].h));
    const gf=ids.map(i=>{const b=new P.Buf(fw,fh);b.clear(PLAIN);b.sprite(frames[i],0,fh-frames[i].h);return b;});
    writeFileSync(`${OUT}/${entry.id}-${name}.gif`,P.gif(gf,{delay:name==='nado'?125:90,scale:4}));
  }
  console.log(entry.title);
  console.log('frame            h  w  suela col  top%  oscuro nubs tiras huecos semi');
  ms.forEach((m,i)=>console.log(`${String(i).padStart(2)} ${(labels[i]||'').padEnd(13)} ${String(m.h).padStart(2)} ${String(m.w).padStart(2)}  ${String(m.bot+1).padStart(3)}  ${String(m.colors).padStart(4)} ${(m.topShare*100).toFixed(0).padStart(4)}  ${(m.dark*100).toFixed(0).padStart(4)}%  ${String(m.nubs).padStart(4)} ${String(m.strips).padStart(5)} ${String(m.holes).padStart(6)} ${String(m.semi).padStart(4)}`));
  for(const [name,ids] of Object.entries(entry.loops||{})){
    const tops=ids.map(i=>ms[i].top+(H-frames[i].h)),hs=ids.map(i=>ms[i].h);
    console.log(`${name}: coronilla ${tops.join('/')} (bote ${Math.max(...tops)-Math.min(...tops)} px), alturas ${hs.join('/')}`);
  }
  console.log(file);
}

const arg=process.argv[2];
if(arg==='list')catalogue.forEach((e,i)=>console.log(String(i+1).padStart(2),e.id.padEnd(9),e.title));
else if(arg){const e=catalogue.find(c=>c.id===arg);if(!e){console.error('unknown sprite '+arg);process.exit(1);}review(e);}
