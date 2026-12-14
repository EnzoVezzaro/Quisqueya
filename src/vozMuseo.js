// The Museum guide reads each piece in full (title and card text) through
// the shared voice channel (voz.js). Automatic discoveries wait their turn;
// only the player's own choice of another piece replaces a clip.
import {speak,stopVoice,voiceNow,voiceBusy,pieceClip} from './voz.js';

const pieceOf=now=>now?.started&&now.id.startsWith('museo-')?+now.id.slice(6):undefined;
export const speakingPiece=()=>pieceOf(voiceNow());
export function updateGuide(s,canStart){
  const g=s.g,pending=g.pendingVoice;
  if(pending){
    const age=g.clock-pending.start;
    if(age>8||s.narration===2)g.pendingVoice=null;
    else if(!voiceBusy()&&age>.4&&canStart){
      readPiece(pending,s,false);
      g.pendingVoice=null;
    }
  }
  return voiceNow()?.id.startsWith('museo-')===true;
}
// Stops the guide only when it is the guide that speaks.
export function stopGuide(){
  if(voiceNow()?.id.startsWith('museo-'))stopVoice();
}
export function readPiece(item,s,chosen=true){
  return speak(pieceClip(item.id),s.lang,{force:chosen});
}
