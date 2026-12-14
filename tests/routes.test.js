import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS,parseLevel } from '../src/levels.js';
import { moveBody,touchesWater,hitsSolid,setWorld,GRAVITY,MAX_FALL } from '../src/world.js';

// Search landing positions with sampled runs and full jumps. Excludes combat.
function reachesArena(level,spawn) {
  const start={...spawn,w:18,h:40};
  assert(!hitsSolid(start) && !touchesWater(start));
  const queue=[start], seen=new Set();
  for(const p of queue) {
    if(p.x>=level.arenaStart+72) return true;
    for(const jump of [0,-570]) for(const speed of [95,150,195]) for(const run of [9,18,30,60]) {
      const b={...p,vy:jump};
      for(let k=0;k<66;k++) {
        b.vy=Math.min(MAX_FALL,b.vy+GRAVITY/60);
        moveBody(b,k<run?speed/60:0,0);
        moveBody(b,0,b.vy/60);
        if(touchesWater(b)) break;
        if(b.onGround) {
          const key=Math.floor(b.x/8)+'/'+b.y;
          if(!seen.has(key)) { queue.push(b); seen.add(key); }
          break;
        }
      }
    }
  }
  return false;
}
for(const def of LEVELS) test(def.name+' desde inicio y compadre',()=>{
  const level=parseLevel(def);
  setWorld(level);
  const cp=level.checkpoint;
  assert(reachesArena(level,level.player));
  assert(reachesArena(level,{x:cp.x+52,y:cp.y+cp.h-40}));
});
