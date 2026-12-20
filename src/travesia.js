import {tune} from './tuning.js';
import {moveBody,pointSolid,onOneWay,hitsSolid} from './world.js';

export function traveller({x,y}) {
  return {x,y,w:18,h:40,vx:0,vy:0,face:1,ground:false,onGround:false,
    duckTime:0,ducking:false,stride:0,runStep:0,runHold:0,sprint:0,wake:0,prime:false,charging:false,
    swim:false,boat:false,riding:false,boardPress:false,wall:0,grace:0,buffer:0,dashBuffer:0,stick:0,dash:0,cool:0,air:true,inv:1,hurt:0,doubled:false};
}
const approach=(x,y,d)=>x<y?Math.min(x+d,y):Math.max(x-d,y);
export function surface(area,x) {
  const col=Math.floor(x/32);
  const row=area.tiles.findIndex(line=>line[col]==='~');
  return row===-1?Infinity:row*32;
}
// The first plank or ground in a column at or below a height, where a falling
// thing comes to rest; null over a gap, where it falls on out of sight.
export function surfaceBelow(area,x,from=-Infinity){
  const col=Math.floor(x/32);
  for(let row=0;row<area.tiles.length;row++)
    if(row*32>=from&&'#='.includes(area.tiles[row][col]))return row*32;
  return null;
}
// Forgiveness at corners: a rising jump that clips a ceiling edge by a few
// pixels slides around it, and a dash that clips a ledge top pops onto it.
const clear=(p,dx,dy)=>!hitsSolid({x:p.x+dx,y:p.y+dy,w:p.w,h:p.h});
function ceilingNudge(p,dy){
  if(clear(p,0,dy))return;
  for(let k=1;k<=5;k++)for(const s of [k,-k])
    if(clear(p,s,0)&&clear(p,s,dy)){p.x+=s;return;}
}
function ledgePop(p,dx){
  if(clear(p,dx,0))return;
  for(let k=1;k<=8;k++)if(clear(p,0,-k)&&clear(p,dx,-k)){p.y-=k;return;}
}
export function travel(p,dt,keys,edge,area,zone,sound,current=false,double=false,perk={}) {
  const lift=tune.jump*(perk.jump||1);
  for(const k of ['buffer','dashBuffer','grace','stick','dash','cool','inv','hurt']) p[k]=Math.max(0,p[k]-dt);
  const dir=+keys.has('right')-keys.has('left');
  const down=keys.has('down'),up=keys.has('up');
  const sea=surface(area,p.x+9);
  const water=p.y+40>=sea-2 && p.vy>=-150;
  // The canoe only carries whoever boarded it; in the water without it you
  // swim. Down disembarks and leaves the canoe at the surface.
  p.boat=water&&(zone===4||zone===6)&&!!p.riding&&!down;
  p.swim=water&&!p.boat;
  if(edge.has('jump')) p.buffer=.13;
  const side=p.x+(dir>0?19:-1);
  p.wall=dir && side>0 && side<area.cols*32 && !water && !p.onGround && !p.stick &&
    (pointSolid(side,p.y+10)||pointSolid(side,p.y+32))?dir:0;
  if(p.onGround||water) {p.grace=.11;p.air=true;p.second=current;p.doubled=false;}
  if(dir && !p.stick && !p.dash) p.face=dir;
  if(p.buffer && !p.hurt) {
    if(down && p.onGround && onOneWay(p)) {
      p.dropThrough=true;p.y+=2;p.buffer=p.grace=0;
    } else if(p.wall || p.grace) {
      if(p.wall) { p.vx=-p.wall*222;p.face=-p.wall;p.stick=.16;p.air=true; }
      // The swimming pose settles 19 px under the surface. Give a full
      // kick enough lift to reach the ledges three tiles above the river.
      p.vy=p.swim?-650:-lift;p.buffer=p.grace=p.dash=0;p.onGround=false;p.wall=0;
      p.swim=p.boat=false;
      sound('jump');
    } else if(double && !p.doubled) {
      // The charm spends its one midair jump and comes back on landing.
      p.doubled=true;p.buffer=0;p.vy=-lift*.9;
      sound('doubleJump');
    }
  }
  // Carry a tap across the last five ticks of cooldown or a landing.
  // Standing still, a press waits a moment: a quick tap still dashes, but
  // holding it charges the sprint in place until a direction lets it loose.
  if(edge.has('dash')){
    if(!dir&&p.onGround&&Math.abs(p.vx)<20&&!water&&!down&&!p.hurt){p.prime=true;p.runHold=0;}
    else p.dashBuffer=.09;
  }
  if(p.prime&&(!keys.has('dash')||dir||!p.onGround||down||water||p.hurt)){
    p.prime=false;
    if(p.runHold<.16&&!down&&!p.hurt)p.dashBuffer=.09;
  }
  // A charge held in place bursts out at once when a direction is pressed.
  const steady=keys.has('dash')&&p.onGround&&!down&&!water&&!p.hurt&&!p.dash&&!p.dashBuffer;
  const launch=p.charging&&steady&&!!dir;
  if(p.dashBuffer && !p.cool && !p.hurt && (p.air||p.onGround||p.second)) {
    const extra=!p.air&&!p.onGround;
    p.dashBuffer=0;p.dash=.155;p.cool=(current&&p.air&&!p.onGround) ? .19 : .36;
    if(extra){
      p.second=false;
      sound('second');
    }
    if(!p.onGround)p.air=false;
    sound('dash');
  }
  // A tap still spends exactly one dash. Holding it builds the sprint, in
  // place or on the move; only a direction moves the runner on the ground,
  // and a held sprint keeps its momentum through a jump.
  const previous=p.sprint;
  if(!keys.has('dash')||down||water||p.hurt||p.stick||p.wall||(!launch&&dir*p.vx<0))p.runHold=0;
  else if(p.onGround||p.dash)p.runHold=Math.min(1,p.runHold+dt);
  p.sprint=Math.max(0,(p.runHold-.2)/.8);
  const drive=dir||(p.sprint&&!p.onGround?p.face:0);
  const speed=p.boat?224:p.swim?133:tune.run*(perk.run||1)*(1+.55*p.sprint);
  if(launch){
    p.vx=dir*speed;
    sound('launch');
  }else if(!p.hurt && !p.stick) p.vx=approach(p.vx,drive*speed,dt*(p.boat?790:2550));
  if(p.dash) {
    p.vx=tune.dash*p.face;p.vy=0;
  } else if(p.boat) {
    // Pull back to the surface without shooting out of the water.
    p.vy=Math.max(-150,Math.min(150,(sea-40-p.y)*12));
  } else if(p.swim && !p.hurt) {
    p.vy=down?116:up?-138:Math.max(-90,Math.min(70,(sea-21-p.y)*7));
  } else {
    p.boost=Math.max(0,(p.boost||0)-dt);
    if(!keys.has('jump') && !p.hurt && !p.boost) p.vy=Math.max(p.vy,-235);
    p.vy=p.wall&&up?-113:Math.min(p.wall?tune.slide:700,p.vy+1500*dt);
  }
  const before=p.onGround,startX=p.x;
  if(p.dash)ledgePop(p,p.vx*dt);
  if(p.vy<0)ceilingNudge(p,p.vy*dt);
  if(moveBody(p,p.vx*dt,0).hitX) p.vx=p.dash=0;
  moveBody(p,0,p.vy*dt);
  if(p.vy>120||p.onGround) p.dropThrough=false;
  const canDuck=p.onGround&&!p.swim&&!p.boat&&!p.dash&&!p.hurt;
  p.ducking=canDuck&&down;
  p.duckTime=!canDuck?0:p.ducking?Math.min(.15,p.duckTime+dt):Math.max(0,p.duckTime-dt);
  if(p.duckTime<1e-6)p.duckTime=0;
  p.stride=p.duckTime?(p.stride+Math.abs(p.vx)*dt)%48:0;
  if(!before && p.onGround) sound('land');
  p.x=Math.max(0,Math.min(area.cols*32-p.w-.1,p.x));
  // Pushing into a wall spends the charge; standing still keeps it.
  if(dir&&p.x===startX&&!p.dash)p.runHold=p.sprint=0;
  const moving=Math.abs(p.vx)>20;
  p.charging=steady&&!dir&&!moving&&p.runHold>=.16;
  p.wake=water||p.hurt||p.vx*p.face<0?0:Math.max(moving?p.sprint:0,p.wake-6*dt);
  if(p.sprint===1&&previous<1)sound('sprint');
  if(p.onGround&&!p.duckTime&&!water&&!p.hurt&&Math.abs(p.vx)>20){
    const next=p.runStep+Math.abs(p.x-startX);
    if(Math.floor(next/32)!==Math.floor(p.runStep/32))sound('footfall');
    p.runStep=next%64;
  }else p.runStep=0;
  if(p.y<0) {p.y=0;p.vy=Math.max(0,p.vy);}
  if(Number.isFinite(sea) && p.y>338) {p.y=338;p.vy=0;}
}
