import { CELL, CLIPS, frameIndex } from './rig.js';
import { bake, highPreview } from './sprites.js';

const $=id=>document.getElementById(id);
let clip='carrera',angle=.2,index=0,started=null,animation=null;
let atlas;
function paint(i){
  index=i;$('frame').value=i;$('counter').value=String(i+1)+' / '+CLIPS[clip].frames;
  const context=$('pixel').getContext('2d');context.clearRect(0,0,CELL.width,CELL.height);
  context.drawImage(atlas,i*CELL.width,0,CELL.width,CELL.height,0,0,CELL.width,CELL.height);
  highPreview($('model'),clip,i,angle);
}
function paused(){
  if(animation!==null)cancelAnimationFrame(animation);
  animation=null;started=null;
  $('play').setAttribute('aria-pressed','false');$('play').textContent='Reproducir';
}
function refresh(){
  paused();clip=$('clip').value;angle=Number($('angle').value);
  atlas=bake(clip,angle);$('atlas').width=atlas.width;$('atlas').getContext('2d').drawImage(atlas,0,0);
  $('frame').max=CLIPS[clip].frames-1;paint(0);
}
function tick(now){
  if(started===null)started=now;
  const next=frameIndex(clip,(now-started)/1000);
  if(next!==index)paint(next);
  if(!CLIPS[clip].loop&&next===CLIPS[clip].frames-1){paused();return;}
  animation=requestAnimationFrame(tick);
}
$('clip').onchange=refresh;$('angle').onchange=refresh;
$('frame').oninput=()=>{paused();paint(Number($('frame').value));};
$('next').onclick=()=>{paused();paint((index+1)%CLIPS[clip].frames);};
$('prev').onclick=()=>{paused();paint((index-1+CLIPS[clip].frames)%CLIPS[clip].frames);};
$('play').onclick=()=>{
  if(animation!==null){paused();return;}
  paint(0);$('play').setAttribute('aria-pressed','true');$('play').textContent='Pausar';
  animation=requestAnimationFrame(tick);
};
$('download').onclick=()=>{
  const a=document.createElement('a');a.download='yai-'+clip+'-'+$('angle').selectedOptions[0].textContent.toLowerCase().replaceAll(' ','-')+'.png';
  a.href=atlas.toDataURL('image/png');a.click();
};
refresh();
