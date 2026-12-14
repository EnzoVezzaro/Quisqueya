// The game's single voice channel. Narration, dialogue, cinematics and the
// Museum guide all speak through it, one clip at a time.
//  · Context changes clear old scenes. Within a scene new lines wait.
//  · Pausing the game pauses the clip; it resumes where it stopped.
//  · Changing the language or selecting a Museum piece replaces the clip.
// Clips are generated offline by tools/voces.mjs (Kokoro-82M, Apache-2.0).
import {duckMusic} from './audio.js';
import {lengths} from './vozDuracion.js';

export const clipId=id=>id;
export const pieceClip=id=>'museo-'+id;
const code=lang=>lang?'en':'es';
export const clipLength=(id,lang)=>lengths[code(lang)]?.[id];

let clip=null,level=1,dialogue=1,held=false;
const volume=entry=>entry.dialogue?dialogue:level;
function mix(){
  if(clip)clip.audio.volume=volume(clip);
  duckMusic(!!clip&&clip.started&&!held&&volume(clip)>0);
}
export function setVoiceLevel(v,characters=v){
  level=v;dialogue=characters;mix();
}
export function voiceNow(){
  return clip&&{id:clip.id,lang:clip.lang,time:clip.audio.currentTime||0,started:clip.started};
}
export const voiceBusy=()=>!!clip;
// A stalled media request must not occupy the director indefinitely.
function watchdog(entry){
  clearTimeout(entry.timeout);
  if(!held)entry.timeout=setTimeout(()=>{
    if(clip===entry&&!held)stopVoice();
  },5000);
}
function play(entry){
  watchdog(entry);
  const attempt=++entry.attempt;
  entry.audio.play().catch(()=>{
    if(clip===entry&&!held&&attempt===entry.attempt)stopVoice();
  });
}
export function speak(id,lang,{from=0,force=false,who='memoria'}={}){
  const entry={id,lang,dialogue:who!=='memoria',started:false,attempt:0};
  if(!volume(entry)||!clipLength(id,lang)||typeof Audio==='undefined')return false;
  if(clip&&!force)return false;
  stopVoice();
  const cached=preload?.id===id&&preload.lang===lang;
  const audio=entry.audio=cached?preload.audio:new Audio('./voz/'+code(lang)+'/'+id+'.mp3');
  if(cached)preload=null;
  clip=entry;
  audio.volume=volume(entry);
  if(from>0)audio.currentTime=from;
  audio.onplaying=()=>{if(clip===entry){entry.started=true;watchdog(entry);mix();}};
  audio.ontimeupdate=()=>{if(clip===entry)watchdog(entry);};
  audio.onended=audio.onerror=()=>{if(clip===entry)stopVoice();};
  if(!held)play(entry);
  return true;
}
export function stopVoice(){
  const last=clip;clip=null;
  if(last){
    clearTimeout(last.timeout);
    last.audio.ontimeupdate=last.audio.onplaying=last.audio.onended=last.audio.onerror=null;
    last.audio.pause();
    mix();
  }
}
export function holdVoice(on){
  if(held===on)return;
  held=on;
  if(!clip)return;
  if(on){clearTimeout(clip.timeout);clip.audio.pause();}
  else play(clip);
  mix();
}

// One attempt per spoken line, even when several captions share a recording.
// An ended or missing MP3 leaves the reading time intact without retrying.
const attempted=new WeakMap();
// Fetch at most the next spoken line of a reel. Reuse its element when
// playback starts. A muted channel never initiates a new download.
let preload=null;
function prepareNext(r,time,lang){
  const next=r.cues.find(c=>c.lineStart>time);
  if(!next||next.lineStart-time>1.5||!clipLength(next.id,lang)||typeof Audio==='undefined')return;
  if(!volume({dialogue:next.line.who!=='memoria'}))return;
  if(preload?.id===next.id&&preload.lang===lang)return;
  const audio=new Audio('./voz/'+code(lang)+'/'+next.id+'.mp3');
  audio.preload='auto';
  preload={id:next.id,lang,audio};
}
export function followReel(r,time,lang){
  const now=voiceNow();
  if(now&&!r.cues.some(c=>c.id===now.id))return true;
  const cue=r.cues.find(c=>time>=c.lineStart&&time<c.lineEnd);
  if(!cue){
    prepareNext(r,time,lang);
    if(now)stopVoice();
    return false;
  }
  const offset=time-cue.lineStart;
  if(now&&now.id===cue.id&&now.lang===lang){
    if(now.started&&Math.abs(now.time-offset)>.6)clip.audio.currentTime=offset;
    return false;
  }
  if(attempted.get(r)===cue)return false;
  attempted.set(r,cue);
  stopVoice();
  speak(cue.id,lang,{from:offset,who:cue.line.who});
  return false;
}
