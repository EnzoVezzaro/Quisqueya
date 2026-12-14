import {coastalKeys,windKeys} from './coastalReplay.js';
import {historicalKeys} from './siglosReplay.js';
// The editor may run these normal button traces with ?area=1&replay.
// No teleporting, health overrides or direct progress changes.
import {gardenDetour,runKeys} from './recorrido.js';
export function* sprintKeys(){
  // Step into the open, charge in place, launch, keep sprinting, then let go of C.
  for(let i=0;i<30;i++)yield new Set(['right']);
  for(let i=0;i<20;i++)yield new Set();
  for(let i=0;i<70;i++)yield new Set(['dash']);
  for(let i=0;i<35;i++)yield new Set(['dash','right']);
  for(let i=0;i<20;i++)yield new Set(['right']);
}
// Charged echoes aimed up, up-forward and, mid-jump, straight down.
export function* aimKeys(){
  for(let i=0;i<50;i++)yield new Set();
  for(let i=0;i<40;i++)yield new Set(['throw','up']);
  for(let i=0;i<30;i++)yield new Set(['up']);
  for(let i=0;i<40;i++)yield new Set(['throw','up','right']);
  for(let i=0;i<30;i++)yield new Set(['up','right']);
  for(let i=0;i<40;i++)yield new Set(['throw']);
  yield new Set(['throw','jump']);
  for(let i=0;i<14;i++)yield new Set(['throw','jump']);
  for(let i=0;i<30;i++)yield new Set(['down']);
}
export function browserReplay(route) {
  let old,keys,last=new Set();
  return g=>{
    if(old!==g) {
      old=g;last=new Set();
      const museum=route==='museum';
      if(route==='sprint')keys=sprintKeys();
      else if(route==='aim')keys=aimKeys();
      else if(g.zone===0&&museum)keys=gardenDetour(g);
      else if(g.zone===0&&route==='wind')keys=windKeys();
      else if(g.zone===6)keys=coastalKeys(g,museum?'ridge':route);
      else if(g.zone>6)keys=historicalKeys(g.zone,g,museum);
      else keys=runKeys(g.zone,g);
    }
    const held=keys.next().value||new Set();
    const pressed=new Set([...held].filter(k=>!last.has(k)));
    last=held;
    return [held,pressed];
  };
}
