import {runLean,WAIST,HEAD_ROW} from './carreraAtlas.js';
// Even run lean (tools/coherencia.mjs): the hips of every run frame sit on
// x 32, but some heroes' shoulders lean further on one step than the next,
// so the head rocked 4-8 px. Each row above the waist moves sideways by a
// share of the frame's head shift: all of it from HEAD_ROW up, none at the
// waist, so the legs, the soles and the outfit seams keep their pixels.
export const leanRow=(shift,y)=>y>=WAIST?0:Math.round(shift*Math.min(1,(WAIST-y)/(WAIST-HEAD_ROW)));
export const leanOf=(hero,frame)=>runLean[hero]?.[frame-1]??0;

// Redraw the leaning rows of one hero's run cells (frames 1-4) from `src`,
// an untouched sheet laid out like generaciones.png, into the 2D context `k`.
// Each row stays inside its 64 px cell.
export function evenLean(k,src,hero){
  for(let frame=1;frame<=4;frame++){
    const shift=leanOf(hero,frame);
    if(!shift)continue;
    const i=hero*8+frame,x0=i%8*64,y0=Math.floor(i/8)*52;
    k.clearRect(x0,y0,64,WAIST);
    for(let y=0;y<WAIST;y++){
      const d=leanRow(shift,y),w=64-Math.abs(d);
      k.drawImage(src,x0+Math.max(0,-d),y0+y,w,1,x0+Math.max(0,d),y0+y,w,1);
    }
  }
}
// A copy of the cast sheet with every hero's run lean evened out.
export function leanedSheet(src){
  const sheet=document.createElement('canvas');
  sheet.width=src.width;sheet.height=src.height;
  const k=sheet.getContext('2d');
  k.drawImage(src,0,0);
  for(const hero of Object.keys(runLean))evenLean(k,src,+hero);
  return sheet;
}
