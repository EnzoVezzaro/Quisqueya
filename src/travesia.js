import {tune} from './tuning.js';
import {moveBody,pointSolid,onOneWay,hitsSolid} from './world.js';

export function traveller({x,y}) {
  return {x,y,w:18,h:40,vx:0,vy:0,face:1,ground:false,onGround:false,
    swim:false,boat:false,wall:0,grace:0,buffer:0,dashBuffer:0,stick:0,dash:0,cool:0,air:true,inv:1,hurt:0};
}
const approach=(x,y,d)=>x<y?Math.min(x+d,y):Math.max(x-d,y);
export function surface(area,x) {
  const col=Math.floor(x/32);
  const row=area.tiles.findIndex(line=>line[col]==='~');
  return row===-1?Infinity:row*32;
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
export function travel(p,dt,keys,edge,area,zone,sound,current=false) {
  for(const k of ['buffer','dashBuffer','grace','stick','dash','cool','inv','hurt']) p[k]=Math.max(0,p[k]-dt);
  const dir=+keys.has('right')-keys.has('left');
  const down=keys.has('down'),up=keys.has('up');
  const sea=surface(area,p.x+9);
  const water=p.y+40>=sea-2 && p.vy>=-150;
  p.boat=water && (zone===4||zone===6) && !down;
  p.swim=water&&!p.boat;
  if(edge.has('jump')) p.buffer=.13;
  const side=p.x+(dir>0?19:-1);
  p.wall=dir && side>0 && side<area.cols*32 && !water && !p.onGround && !p.stick &&
    (pointSolid(side,p.y+10)||pointSolid(side,p.y+32))?dir:0;
  if(p.onGround||water) {p.grace=.11;p.air=true;p.second=current;}
  if(dir && !p.stick && !p.dash) p.face=dir;
  if(p.buffer && !p.hurt) {
    if(down && p.onGround && onOneWay(p)) {
      p.dropThrough=true;p.y+=2;p.buffer=p.grace=0;
    } else if(p.wall || p.grace) {
      if(p.wall) { p.vx=-p.wall*222;p.face=-p.wall;p.stick=.16;p.air=true; }
      // The swimming pose settles 19 px under the surface. Give a full
      // kick enough lift to reach the ledges three tiles above the river.
      p.vy=p.swim?-650:-tune.jump;p.buffer=p.grace=p.dash=0;p.onGround=false;p.wall=0;
      p.swim=p.boat=false;
      sound('jump');
    }
  }
  // Carry a tap across the last five ticks of cooldown or a landing.
  if(edge.has('dash'))p.dashBuffer=.09;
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
  if(!p.hurt && !p.stick) p.vx=approach(p.vx,dir*(p.boat?224:p.swim?133:tune.run),dt*(p.boat?790:2550));
  if(p.dash) {
    p.vx=tune.dash*p.face;p.vy=0;
  } else if(p.boat) {
    p.vy=(sea-40-p.y)*12;
  } else if(p.swim && !p.hurt) {
    p.vy=down?116:up?-138:Math.max(-90,Math.min(70,(sea-21-p.y)*7));
  } else {
    p.boost=Math.max(0,(p.boost||0)-dt);
    if(!keys.has('jump') && !p.hurt && !p.boost) p.vy=Math.max(p.vy,-235);
    p.vy=p.wall&&up?-113:Math.min(p.wall?tune.slide:700,p.vy+1500*dt);
  }
  const before=p.onGround;
  if(p.dash)ledgePop(p,p.vx*dt);
  if(p.vy<0)ceilingNudge(p,p.vy*dt);
  if(moveBody(p,p.vx*dt,0).hitX) p.vx=p.dash=0;
  moveBody(p,0,p.vy*dt);
  if(p.vy>120||p.onGround) p.dropThrough=false;
  if(!before && p.onGround) sound('land');
  p.x=Math.max(0,Math.min(area.cols*32-p.w-.1,p.x));
  if(p.y<0) {p.y=0;p.vy=Math.max(0,p.vy);}
  if(Number.isFinite(sea) && p.y>338) {p.y=338;p.vy=0;}
}
