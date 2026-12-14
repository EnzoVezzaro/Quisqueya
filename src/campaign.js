import { LEVELS } from './levels.js';
import { image } from './assets.js';
import { drawBackdrop, dim, text, PAL } from './render.js';

import { signals } from './arsenal.js';
const key='radioBarrio.completed.v1';
export const prizes=[
  'Tambora · Carga un 20% más rápida',
  'Mangú extra · Cuatro puntos de salud',
  'Caña brava · El impulso tumba enemigos',
  'Eco del Este · Doble impulso aéreo',
  'Voto doble · Dos disparos al cargar',
  'Radio Barrio · Las seis señales al aire',
];
export function progress() {
  try {
    const n=Number(localStorage.getItem(key));
    if(Number.isInteger(n) && n>=0 && n<=LEVELS.length) return n;
  } catch { /* Storage may be unavailable inside an iframe. */ }
  return 0;
}
export function complete(count) {
  try { localStorage.setItem(key,String(Math.max(progress(),count))); }
  catch { /* The current session still keeps its unlocks. */ }
}
export function stationAt(x,y) {
  for(let i=0;i<6;i++) {
    const dx=x-67-(i%3)*172, dy=y-66-Math.floor(i/3)*116;
    if(dx>=0 && dx<162 && dy>=0 && dy<106) return i;
  }
  return -1;
}
export function drawStations(c,selected,done,touch,record,discs) {
  drawBackdrop(c,LEVELS[selected].backdrop || LEVELS[selected].theme,0);
  dim(c,.74);
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
  const label=(str,x,y,size=10,color=PAL.blanco)=>text(c,str,x,y,{size,color,align:'center'});
  label('HISTORIA DE LA ISLA',320,14,19,PAL.oro);
  label('DE LOS TAÍNOS A 2026    '+done+' / 6',320,43,9);
  LEVELS.forEach((def,i)=>{
    const x=67+i%3*172,y=66+Math.floor(i/3)*116;
    const focus=i===selected;
    box(x-2,y-2,166,110,focus?PAL.oro:i<done?PAL.marClaro:'#263453');
    box(x,y,162,106,focus?'#123977':'#0b1631');
    const img=image(def.backdrop);
    if(img) {
      c.save();c.globalAlpha=i>done?.55:1;
      const width=img.height*162/84;
      if(width<=img.width) c.drawImage(img,(img.width-width)/2,0,width,img.height,x,y,162,84);
      else c.drawImage(img,x,y,162,84);
      c.restore();
      box(x,y+64,162,20,'#071833df');
      label(def.sub,x+81,y+70,8,PAL.oro);
    }
    box(x,y,31,19,focus?PAL.rojo:PAL.azul);
    label('0'+(i+1),x+16,y+6,9);
    if(discs & (1<<i)) label('LP',x+16,y+27,10,PAL.oro);
    if(i>done) label('X',x+146,y+7,9,PAL.oro);
    if(i<done) label('OK',x+146,y+7,9,PAL.marClaro);
    label(def.name,x+81,y+91,9,focus?PAL.oro:PAL.blanco);
  });
  const def=LEVELS[selected];
  label(selected>done?'COMPLETA EL CAPÍTULO ANTERIOR':def.sub+'  /  '+def.bossName,320,303,11,PAL.oro);
  label(prizes[selected]+'  +  '+signals[selected+1][0],320,326,9,PAL.marClaro);
  box(334,342,242,31,PAL.azul);
  label(touch?'TOCA UN CAPÍTULO':'FLECHAS + ENTER · JUGAR',188,353,9);
  label((touch?'':'R · ')+'MARATÓN  '+record+'/6',455,353,10,PAL.oro);
}
