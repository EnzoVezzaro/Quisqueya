import {coastalKeys,windKeys} from './coastalReplay.js';
import {historicalKeys} from './siglosReplay.js';
// The editor may run these normal button traces with ?area=1&replay.
// No teleporting, health overrides or direct progress changes.
import {gardenDetour,runKeys} from './recorrido.js';
export function browserReplay(route) {
  let old,keys,last=new Set();
  return g=>{
    if(old!==g) {
      old=g;last=new Set();
      const museum=route==='museum';
      if(g.zone===0&&museum)keys=gardenDetour(g);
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
