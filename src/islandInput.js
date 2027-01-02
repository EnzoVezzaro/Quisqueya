import {heldBy,pressed,press,release,bindTouchPad,isTouch} from './input.js';
const map=['jump','throw','dash','next','prev','strike',null,null,'pause','start',null,null,'up','down','left','right'];
let last=new Set(),blocked=false;
export function setup(canvas,tap) {
  bindTouchPad(document.getElementById('pad'));
  document.body.classList.toggle('touch',isTouch);
  document.getElementById('pause-btn').onpointerdown=()=>pressed.add('pause');
  canvas.onpointerdown=e=>{
    const r=canvas.getBoundingClientRect();
    e.preventDefault();
    tap((e.clientX-r.left)*640/r.width,(e.clientY-r.top)*384/r.height);
  };
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||e.defaultPrevented||document.querySelector('dialog[open]'))return;
    if(!e.repeat && (e.code==='KeyL'||e.key?.toLowerCase()==='l')) pressed.add('language');
    if(!e.repeat && (e.code==='KeyI'||e.key?.toLowerCase()==='i')) pressed.add('next');
    if(!e.repeat && (e.code==='KeyO'||e.key?.toLowerCase()==='o')) pressed.add('options');
    if(!e.repeat && (e.code==='KeyG'||e.key?.toLowerCase()==='g')) pressed.add('faces');
    if(!e.repeat && (e.code==='KeyF'||e.key?.toLowerCase()==='f')) fullscreen();
  });
}
// F toggles fullscreen where the page or its host allows it.
function fullscreen(){
  try{
    if(document.fullscreenElement)document.exitFullscreen();
    else document.documentElement.requestFullscreen?.()?.catch?.(()=>{});
  }catch{/* Embedded without fullscreen permission. */}
}
export function pollPad() {
  let p;
  if(!blocked&&!document.hidden&&document.hasFocus()) {
    try {p=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected);}
    catch {blocked=true;} // The embedding page may disallow gamepads.
  }
  const now=new Set();
  if(p) {
    map.forEach((key,i)=>{if(key&&p.buttons[i]?.pressed)now.add(key);});
    for(const [i,a,b] of [[0,'left','right'],[1,'up','down']]) {
      if(p.axes[i]<-.42) now.add(a);
      if(p.axes[i]>.42) now.add(b);
    }
  }
  for(const key of last) if(!now.has(key))release(key,'gamepad:'+key);
  for(const key of now) if(!heldBy(key,'gamepad:'+key))press(key,'gamepad:'+key);
  last=now;
}
