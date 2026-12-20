import {surfaceBelow} from './travesia.js';
// Chapter V · Las devastaciones (1605–1606). Documented: soldiers burned
// bohíos, ranches, churches and fields so the northern towns could not be
// resettled (Clío 196, p. 56). Played: every neighbor you lead out leaves a
// settlement that catches fire behind you. The way back closes, embers fall
// ahead with a ring on the ground, and the camp moves forward with you.
export const burning=zone=>zone===9;

const SPEED=58;          // px/s; a walking player always outruns the front.
const BEHIND=220;        // the front stops this far behind the last neighbor.
const CAMP=49;           // respawn just behind that neighbor, ahead of the fire.

function done(g){
  let n=0;
  for(const q of g.goals)if(g.bits&q.bit)n++;
  return n;
}
export function blazeTarget(g){
  const n=done(g);
  return n?g.goals[n-1].x-BEHIND:-400;
}

// The first plank or ground an ember meets in its column, or null over a gap.
export const surfaceUnder=(area,x)=>surfaceBelow(area,x);
export function quemaStep(g,dt,emit,harm,visit=false){
  if(visit)return;
  const p=g.p,x=p.x+9,feet=p.y+40,target=blazeTarget(g);
  // A save loads straight to the burnt line, without replaying the sweep.
  const b=g.blaze??={x:target,lit:done(g),embers:[],wait:1.4};
  if(done(g)>b.lit){b.lit=done(g);emit('blaze');}
  b.x=Math.min(target,b.x+SPEED*dt);
  if(b.lit){
    const camp=g.goals[b.lit-1].x-CAMP;
    if(g.start.x<b.x+100)g.start={x:camp,y:280};
    if(x<b.x+100&&p.x<b.x)Object.assign(p,{x:camp,y:280,vx:0,vy:0});
  }
  // Neighbors never stand in the flames: they have already left.
  for(const q of g.points)if(q.type==='npc'&&q.x<b.x+60)q.fled=true;
  // The fire is a wall: it burns and turns the player back toward the road.
  if(b.lit&&x<b.x+14){
    p.x=Math.max(p.x,b.x+5-9);
    harm(b.x-40);
  }
  // Embers only reach a player who lingers near the flames.
  const near=b.lit&&x-b.x<380;
  b.wait-=dt;
  if(near&&b.wait<=0){
    b.wait=[3.4,2.6,2.1][g.difficulty??1];
    const ex=Math.max(b.x+40,x),land=surfaceUnder(g.area,ex);
    b.embers.push({x:ex,t:0,dur:.95,seed:g.clock,solid:land!=null,land:land??384});
  }
  // An ember breaks into sparks where it meets the ground. Over a gap there
  // is nothing to strike, so it keeps falling out of sight.
  b.sparks=(b.sparks||[]).filter(k=>(k.t+=dt)<.35);
  b.embers=b.embers.filter(e=>{
    e.t+=dt;
    if(e.t<e.dur)return true;
    if(!e.solid)return e.t<e.dur*1.5;
    if(Math.abs(x-e.x)<24&&feet>e.land-24&&feet<=e.land+2)harm(e.x);
    b.sparks.push({x:e.x,y:e.land,t:0});
    emit('ember');
    return false;
  });
}
