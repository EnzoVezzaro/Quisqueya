// Cinematic timeline. A reel is a list of shots; each shot names its art and
// the script lines spoken over it. Timing is computed from the text of the
// current language, so Spanish and English reels can differ in length without
// any hard-coded seconds. A voiced line lasts exactly as long as its clip
// (src/vozDuracion.js), shared among its subtitles by length.
import {byId,words,opensAct,actOf} from './guion.js';
import {split,timings} from './narrador.js';

const BREATH=.35;
export function reel(shots,lang){
  let t=0;
  const cues=[],out=[];
  for(const shot of shots){
    const start=t;
    t+=shot.lead??.8;
    for(const id of shot.lines||[]){
      const line=byId.get(id);
      if(!line)throw new Error('Unknown line '+id);
      const texts=split(words(line,lang)),lineStart=t,first=cues.length;
      for(const [i,d0] of timings(id,texts,lang).entries()){
        // A title card holds long enough to be read twice.
        const d=shot.title?Math.max(3.8,d0):d0;
        cues.push({id,line,text:texts[i],start:t,end:t+d,shot:out.length,lineStart});
        t+=d;
      }
      for(const c of cues.slice(first))c.lineEnd=t;
      t+=BREATH;
    }
    t=Math.max(t+(shot.tail??.6),start+(shot.min??0));
    out.push({...shot,start,end:t});
  }
  return {shots:out,cues,length:t,lang};
}
export function at(r,time){
  let i=r.shots.findIndex(s=>time<s.end);
  if(i<0)i=r.shots.length-1;
  const shot=r.shots[i];
  return {shot,index:i,t:Math.max(0,Math.min(1,(time-shot.start)/(shot.end-shot.start))),
    cue:r.cues.find(c=>time>=c.start&&time<c.end)||null,done:time>=r.length};
}
// Advancing jumps to the next cue, or to the end when none is left.
export function nextStop(r,time){
  const c=r.cues.find(c=>c.start>time+.05);
  return c?c.start:r.length;
}
// After a language change the reel restarts the same shot in the new timing.
export function relocate(old,fresh,time){
  return fresh.shots[at(old,time).index]?.start??0;
}

// First journey. Five landscapes with no trace of Europe (the dawn panorama
// already shows the caravels, so it belongs to the arrival), then the real first area of the game: the
// last shot opens the letterbox and hands over control with no loading.
export const opening=[
  {art:'falls',lines:['apertura.memoria'],title:true,lead:1.2,tail:1.2},
  {art:'court',lines:['apertura.antes'],label:['ANTES DE 1492','BEFORE 1492']},
  {art:'mangle',lines:['apertura.canoas'],label:['EL MAR','THE SEA']},
  {art:'batey',lines:['apertura.nombres'],label:['LOS NOMBRES DE LA ISLA','THE ISLAND’S NAMES']},
  {art:'cave',lines:['apertura.dudas'],label:['LO QUE NO SABEMOS','WHAT WE DON’T KNOW']},
  {art:'game',lines:['apertura.yai','apertura.yai.voz'],label:['FICCIÓN · YAÍ','FICTION · YAÍ']},
  {art:'game',lines:['apertura.relevo'],label:['FICCIÓN · EL RELEVO','FICTION · THE HANDOFF'],handoff:true,tail:1.4}
];
// Chapter I ends at dawn on the coast; Act II opens with the sails.
export const arrival=[
  {art:'arrival',lines:['c01.cierre.velas'],label:['DICIEMBRE DE 1492','DECEMBER 1492'],lead:1},
  {art:'arrival',lines:['c01.cierre.memoria'],label:['DICIEMBRE DE 1492','DECEMBER 1492']},
  {art:'arrival',lines:['c01.cierre.vasija'],label:['FICCIÓN · YAÍ','FICTION · YAÍ']},
  {art:'act',zone:6,lines:['acto.II'],tail:1.2}
];
// Between chapters: the protagonist closes, the narrator states the
// consequence, and an act title when the next chapter opens one.
export function passage(z){
  const id='c'+String(z-4).padStart(2,'0');
  const shots=[];
  if(byId.has(id+'.relevo'))shots.push({art:'handoff',lines:[id+'.relevo']});
  if(byId.has(id+'.cierre'))shots.push({art:'handoff',lines:[id+'.cierre'],source:true});
  if(opensAct(z+1)&&z+1>6)shots.push({art:'act',zone:z+1,lines:['acto.'+actOf(z+1).n],tail:1.2});
  return shots;
}
export const ending=[
  {art:'ending',label:['FICCIÓN · 2026 · LA ASAMBLEA','FICTION · 2026 · THE ASSEMBLY'],lines:['c25.relevo'],lead:1},
  {art:'ending',label:['FICCIÓN · 2026 · LA ASAMBLEA','FICTION · 2026 · THE ASSEMBLY'],lines:['final.preguntas']},
  {art:'cover',lines:['final.memoria'],title:true,lead:1.2,tail:2.4}
];
