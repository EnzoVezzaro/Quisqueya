// Each clip reads the first sentence of the corresponding bilingual card.
// Load only on demand. Playback can be interrupted by a fight or a menu.
let playing;
export const speakingPiece=()=>playing?.started?playing.id:undefined;
export function stopGuide(){
  const last=playing;
  playing=null;
  if(last)last.clip.pause();
}
export function readPiece(item,s){
  if(!s.sfxLevel)return;
  stopGuide();
  const clip=new Audio('./guia/'+(s.lang?'en':'es')+item.id+'.mp3');
  const entry={clip,id:item.id,started:false};
  playing=entry;
  clip.volume=s.sfxLevel;
  clip.onplaying=()=>{entry.started=true;};
  const finish=()=>{if(playing===entry)playing=null;};
  clip.onended=clip.onerror=finish;
  clip.play().catch(finish);
}
