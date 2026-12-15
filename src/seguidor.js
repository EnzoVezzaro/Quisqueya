// The escorted neighbor. While the player moves, it retraces the player's
// path (jumps and ledge drops included) from a few steps behind. When the
// player stops, it never stays where the path left it in mid-air or stacked
// above the player: it walks to a spot behind the player and falls onto the
// ground there, like any body.
import {GRAVITY,MAX_FALL,hitsSolid,standableAt,solidAt} from './world.js';

const TILE=32,GAP=34,CATCH_UP=420,STROLL=150;
const approach=(a,b,d)=>a<b?Math.min(a+d,b):Math.max(a-d,b);
const box=(x,feet)=>({x:x-9,y:feet-40,w:18,h:40});

// Top of the first floor (solid block or one-way platform) at or below feet.
export function groundBelow(x,feet){
  const col=Math.floor(x/TILE);
  for(let row=Math.max(0,Math.floor((feet-1)/TILE));row<64;row++)
    if(standableAt(col,row)&&!solidAt(col,row-1))return row*TILE;
  return Infinity;
}

// here: the player's feet {x,y,face,jump,water}; trail: crumbs, oldest first.
export function follow(friend,here,trail,dt){
  const f=friend??{x:here.x-here.face*GAP,y:here.y,vy:0,face:here.face,jump:false,water:here.water};
  const crumb=trail[0]??here;
  f.still=!trail.moving;
  if(crumb.water){
    Object.assign(f,{x:crumb.x,y:crumb.y,vy:0,face:crumb.face,jump:false,water:true});
    return f;
  }
  f.water=false;
  if(trail.moving){
    f.x=approach(f.x,crumb.x,CATCH_UP*dt);
    f.y=approach(f.y,crumb.y,CATCH_UP*1.5*dt);
    f.vy=0;f.face=crumb.face;f.jump=crumb.jump;
    return f;
  }
  // Settle behind the player, never on top of them.
  let target=Math.abs(crumb.x-here.x)<GAP-4?here.x-here.face*GAP:crumb.x;
  if(groundBelow(target,here.y-40)===Infinity)target=f.x;
  const step=approach(f.x,target,STROLL*dt);
  const blocked=hitsSolid(box(step,f.y));
  if(!blocked)f.x=step;
  const walking=!blocked&&Math.abs(target-f.x)>1;
  f.face=walking?Math.sign(target-f.x):here.face;
  f.still=!walking;
  const floor=groundBelow(f.x,f.y);
  if(f.y<floor){
    f.vy=Math.min(f.vy+GRAVITY*dt,MAX_FALL);
    f.y=Math.min(floor,f.y+f.vy*dt);
    f.jump=f.y<floor;
  }else{
    f.vy=0;f.jump=false;
    if(Number.isFinite(floor))f.y=floor;
  }
  return f;
}
