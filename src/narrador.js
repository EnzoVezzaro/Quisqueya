// Narrative Director. The one place that decides which line plays, when, and
// for how long. Game code only reports events and the state of play; it never
// shows narration itself. No DOM, no audio: tests drive it with plain objects.
//
// Rules, in order:
//  · One primary line at a time. Lines are split into subtitle cues of at
//    most two short rows. A voiced line lasts as long as its clip and its
//    cues follow the clip's clock; nothing cuts a line once it has started.
//  · No new line starts while the voice channel is still busy (w.busy).
//  · Combat and boss fights delay new optional lines. Active lines continue.
//  · New optional lines never start mid-jump, and wait for a rest between
//    them so the narrator does not chatter.
//  · A line plays once per campaign. Optional lines expire when the player
//    leaves the place or after a while; story and dialogue lines wait.
//  · Density decides the lowest priority that may speak. Lines left out stay
//    readable in the Archive transcript.
import {script,P,words} from './guion.js';
import {lengths} from './vozDuracion.js';

export const DENSITY=[P.ambient,P.environment,P.character];
export const densityNames=[['Historia','History'],['Equilibrada','Balanced'],['Juego','Gameplay']];
const GAP=1.2,CHATTER=8,TTL=16;

// Sentences joined while they fit, long ones broken at a pause, then a word.
export function split(text,max=84){
  const sentences=(text.match(/[^.!?…]+(?:[.!?…]+[»”"]?|$)/g)||[text]).map(t=>t.trim()).filter(Boolean);
  const out=[];
  for(const s of sentences){
    const last=out.length-1;
    if(last>=0&&out[last].length+1+s.length<=max)out[last]+=' '+s;
    else out.push(...breakLong(s,max));
  }
  return out;
}
// Even pieces: aim at equal lengths, cut at a pause when one falls in reach,
// otherwise at the nearest word.
function breakLong(s,max){
  const parts=[];
  while(s.length>max){
    const n=Math.ceil(s.length/max),target=s.length/n,lo=s.length-max*(n-1);
    const nearest=re=>{
      let cut=-1,best=Infinity;
      for(const m of s.matchAll(re)){
        const i=m.index+(m[0].length>1?1:0);
        if(i>=lo&&i<=max&&Math.abs(i-target)<best){best=Math.abs(i-target);cut=i;}
      }
      return cut;
    };
    let cut=nearest(/[,:;] /g);
    if(cut<0||Math.abs(cut-target)>target*.45)cut=nearest(/ /g);
    if(cut<=0)break;
    parts.push(s.slice(0,cut).trim());s=s.slice(cut).trim();
  }
  parts.push(s);
  return parts;
}
// Reading time: about fifteen characters a second, never a flash.
export const cueTime=text=>Math.min(7,Math.max(1.8,text.length/15+.6));
// Seconds for each cue of a line: its clip shared by length, or reading time.
export function timings(id,texts,lang,table=lengths){
  const clip=table[lang?'en':'es']?.[id];
  if(!clip)return texts.map(cueTime);
  const total=texts.reduce((n,t)=>n+t.length,0)||1;
  return texts.map((t,i)=>clip*t.length/total+(i===texts.length-1?.25:0));
}
const lineTimes=(d,a)=>{
  let t=0;
  a.ends=timings(a.line.id,a.cues,a.lang,d.lengths).map(x=>t+=x);
};

export function createDirector({lines=script,heard=[],density=1,table=lengths}={}){
  return {lines,lengths:table,heard:new Set(heard),skipped:new Set(),density,queue:[],active:null,
    rest:0,chatter:0,dirty:false,replayStory:false,log:[]};
}
const matches=(l,event,ctx)=>l.on===event&&(l.role?l.role===ctx.role:l.zone===undefined||l.zone===ctx.zone);

export function emit(d,event,ctx={}){
  let added=0;
  for(const l of d.lines)if(matches(l,event,ctx)&&enqueue(d,l,ctx))added++;
  return added;
}
function enqueue(d,l,ctx){
  if(d.active?.line===l||d.queue.some(p=>p.line===l))return false;
  const again=ctx.replay||d.replayStory&&l.priority>=P.character;
  if(d.heard.has(l.id)&&!again)return false;
  if(l.priority<DENSITY[d.density]){d.skipped.add(l.id);return false;}
  d.queue.push({line:l,wait:0,zone:ctx.zone??l.zone,place:ctx.place||null});
  return true;
}
// w = {mode, zone, x (px), combat, boss, airborne, lang,
//      busy (voice channel in use), clip ({id, time} of the playing clip)}
export function update(d,dt,w){
  if(w.mode!=='play')return;
  const tile=w.x/32;
  for(const l of d.lines)
    if(l.on==='LOCATION_DISCOVERED'&&l.zone===w.zone&&tile>=l.at[0]&&tile<=l.at[1])enqueue(d,l,{zone:w.zone,place:l.at});
  d.queue=d.queue.filter(p=>{
    p.wait+=dt;
    if(p.zone!==w.zone||p.line.priority<DENSITY[d.density])return false;
    if(p.line.boss&&!w.boss)return false;
    if(p.place&&(tile<p.place[0]-4||tile>p.place[1]+14))return false;
    if(p.line.priority>=P.character)return true;
    return p.wait<(p.line.ttl??TTL);
  });
  d.chatter=Math.max(0,d.chatter-dt);
  const a=d.active;
  if(a){
    if(a.zone!==w.zone){d.active=null;return;}
    if(a.lang!==w.lang){
      a.cues=split(words(a.line,w.lang));a.lang=w.lang;a.elapsed=0;lineTimes(d,a);
    }
    a.elapsed=w.clip?.id===a.line.id?Math.max(a.elapsed,w.clip.time):a.elapsed+dt;
    const i=a.ends.findIndex(e=>a.elapsed<e);
    if(i<0&&!(w.clip?.id===a.line.id))return finish(d,true);
    a.index=i<0?a.cues.length-1:i;
    a.t=a.elapsed-(a.index?a.ends[a.index-1]:0);
    return;
  }
  d.rest-=dt;
  if(d.rest>0||w.busy)return;
  const ready=d.queue.filter(p=>eligible(d,p.line,w)).sort((x,y)=>y.line.priority-x.line.priority||y.wait-x.wait);
  if(!ready.length)return;
  const next=ready[0];
  d.queue.splice(d.queue.indexOf(next),1);
  d.active={line:next.line,zone:next.zone,lang:w.lang,cues:split(words(next.line,w.lang)),index:0,t:0,elapsed:0};
  lineTimes(d,d.active);
}
function eligible(d,l,w){
  if(w.respawn)return false;
  if(w.boss)return !!l.boss&&!w.intense;
  if(w.combat||w.precision)return false;
  if(w.airborne&&l.priority<P.character)return false;
  return l.priority>=P.discovery||d.chatter<=0;
}
// Interrupted lines still count as heard: the Archive keeps the full text.
function finish(d,complete){
  const l=d.active.line;
  d.heard.add(l.id);d.dirty=true;d.log.push({id:l.id,complete});
  d.rest=GAP;
  if(l.priority<P.discovery)d.chatter=CHATTER;
  d.active=null;
}
// The cue on screen, or null while nothing speaks.
export function current(d){
  const a=d.active;
  if(!a)return null;
  const text=a.cues[a.index];
  return {line:a.line,text,index:a.index,count:a.cues.length,t:a.t,length:a.ends[a.index]-(a.index?a.ends[a.index-1]:0)};
}
// Cinematics show their own cues; they only record what was seen.
export function mark(d,id){
  if(!d.heard.has(id)){d.heard.add(id);d.dirty=true;}
}
// A new campaign forgets everything. New Game Plus forgets the story beats
// (priority 80 and up) but keeps optional commentary heard.
export function reset(d,keepOptional=false){
  d.heard=new Set(keepOptional?[...d.heard].filter(id=>d.lines.find(l=>l.id===id)?.priority<P.character):[]);
  d.queue=[];d.active=null;d.rest=0;d.chatter=0;d.dirty=true;
}
export function hush(d){d.queue=[];d.active=null;d.rest=GAP;}
export const heardList=d=>[...d.heard];
