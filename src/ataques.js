import {surfaceBelow} from './travesia.js';
// Each period role fights in its own way. Every attack has the same three
// beats: a readable wind-up (the "!" and the raised weapon), a short active
// window, and a recovery. A hit during the wind-up interrupts it.
// weapon: index in armas.png, or -1 for a prop drawn in code.
export const styles={
  tribute: {kind:'slash',weapon:3,reach:46,wind:.55,cool:2.3},
  overseer:{kind:'whip',weapon:-1,reach:92,wind:.65,cool:2.5},
  customs: {kind:'shoot',weapon:7,wind:.8,cool:3.1,speed:235},
  rider:   {kind:'lunge',weapon:8,reach:118,wind:.6,cool:2.9},
  patrol:  {kind:'shoot',weapon:12,wind:.7,cool:2.7,speed:285},
  agent:   {kind:'shoot',weapon:11,wind:.5,cool:2.4,speed:310},
  broker:  {kind:'toss',weapon:-1,wind:.6,cool:2.9},
  streamer:{kind:'flash',weapon:-1,reach:150,wind:.7,cool:3.1}
};
// What the player should do, shown with the warning marker.
export const answers={slash:'back',whip:'jump',shoot:'duck',lunge:'jump',toss:'move',flash:'jump'};
const active={slash:.16,whip:.18,shoot:.08,lunge:.3,toss:.9,flash:.6};
const pace=[1.25,1,.85];

function inRange(s,ahead){
  const d=Math.abs(ahead);
  switch(s.kind){
    case 'slash':return d<54;
    case 'whip':return d<s.reach+4&&d>16;
    case 'lunge':return d<s.reach+30&&d>36;
    case 'shoot':return d>64&&d<270;
    case 'toss':return d>70&&d<240;
    case 'flash':return d<s.reach-20;
  }
  return false;
}
const groundAt=(g,q,offset)=>g.area.tiles[q.floor/32]?.[Math.floor((q.x+offset)/32)]==='#';

// Returns true while the role is busy attacking, so its patrol waits.
export function enemyAttack(g,q,dt,x,feet,emit,harm){
  const s=styles[q.role];
  if(!s||q.elite||q.pattern===2||q.pattern===3)return false;
  const d=g.difficulty??1,qx=q.x+q.offset;
  q.cool=Math.max(0,(q.cool??1+(q.bit%5)*.3)-dt);
  if(!q.attack){
    const ahead=x-qx;
    // A guard chasing a seen courier keeps chasing; attacks are for patrols.
    if(q.cool>0||q.alert>0||q.returning||Math.abs(feet-q.floor)>40||!inRange(s,ahead))return false;
    q.attack={kind:s.kind,t:0,dir:Math.sign(ahead)||q.facing,phase:'wind',wind:s.wind*pace[d]};
    q.facing=q.attack.dir;q.aiming=true;q.bracing=false;
    emit('aim');
    return true;
  }
  const a=q.attack;
  a.t+=dt;
  q.facing=a.dir;
  if(a.phase==='wind'){
    if(a.t<a.wind)return true;
    a.phase='strike';a.t=0;q.aiming=false;
    start(g,q,a,s,x,emit);
  }
  if(a.phase==='strike'){
    strike(g,q,a,s,dt,x,feet,harm,emit);
    if(a.t>=active[a.kind]){a.phase='recover';a.t=0;}
    return true;
  }
  // The patrol clock kept running during the attack: walk back to it
  // instead of snapping across the street.
  if(a.t>=.32){q.attack=null;q.cool=s.cool*pace[d];q.returning=true;}
  return !!q.attack;
}

function start(g,q,a,s,x,emit){
  const qx=q.x+q.offset;
  if(a.kind==='shoot'){
    q.bolt={x:qx+a.dir*20,y:q.floor-27,vx:a.dir*s.speed,life:1.6};
    emit('gunshot');
  }else if(a.kind==='toss'){
    const land=Math.max(qx-240,Math.min(qx+240,x));
    a.toss={x0:qx,x1:land,y0:q.floor-50,y1:g.area?surfaceBelow(g.area,land,q.floor-120):q.floor};
    emit('lob');
  }else emit(a.kind==='flash'?'flash':'swing');
}

function strike(g,q,a,s,dt,x,feet,harm,emit=()=>{}){
  const qx=q.x+q.offset,ahead=(x-qx)*a.dir,low=feet>q.floor-8&&feet<q.floor+10;
  switch(a.kind){
    case 'slash':
      if(ahead>-6&&ahead<s.reach&&feet>q.floor-52&&feet<q.floor+10)harm(qx);
      break;
    case 'whip':
      // The lash cracks along the ground: jump it. It reaches only as far
      // as the tip has travelled, and snaps once it is fully out.
      if(a.t>=.12&&!a.cracked){a.cracked=true;emit('lash');}
      if(ahead>8&&ahead<s.reach*Math.min(1,Math.max(0,(a.t-.03)/.1))&&feet>q.floor-26&&feet<q.floor+10)harm(qx);
      break;
    case 'lunge':{
      const step=a.dir*s.reach/active.lunge*dt;
      if(groundAt(g,q,q.offset+step+a.dir*10))q.offset+=step;
      if(ahead>-4&&ahead<34&&feet>q.floor-30&&feet<q.floor+10)harm(qx);
      q.stride=(q.stride||0)+Math.abs(step);
      break;
    }
    case 'toss':{
      // The bundle lands on the first plank or ground under the mark; over
      // a gap it drops on through, harmless.
      const u=Math.min(1,a.t/active.toss),y1=a.toss.y1===undefined?q.floor:a.toss.y1,land=y1??420;
      a.toss.x=a.toss.x0+(a.toss.x1-a.toss.x0)*u;
      a.toss.y=a.toss.y0+(land-a.toss.y0)*u-120*4*u*(1-u);
      if(u>=1&&!a.toss.done){
        a.toss.done=true;
        if(y1!==null&&Math.abs(x-a.toss.x1)<24&&feet>land-30&&feet<=land+2)harm(a.toss.x1);
      }
      break;
    }
    case 'flash':{
      const r=s.reach*Math.min(1,a.t/active.flash);
      a.ring=r;
      if(Math.abs(Math.abs(x-qx)-r)<11&&low)harm(qx);
      break;
    }
  }
}

// Shots keep flying after their shooter is stunned. Duck under them or jump.
export function flyBolt(g,q,dt,x,p,harm){
  const b=q.bolt;
  if(!b)return;
  b.x+=b.vx*dt;b.life-=dt;
  const tile=g.area.tiles[Math.floor(b.y/32)]?.[Math.floor(b.x/32)];
  if(b.life<=0||tile==='#'){q.bolt=null;return;}
  const top=p.y+(p.ducking||p.duckTime>.05?19:4);
  if(Math.abs(x-b.x)<9&&b.y>top&&b.y<p.y+40){harm(b.x);q.bolt=null;}
}

// The thief takes amber instead of a heart, and gives it back with interest
// when he is caught.
export function snatch(g,q,emit){
  const p=g.p,stock=g.gear.stock;
  if(q.role!=='ratero'||p.inv||p.dash||stock[2]<=0)return false;
  const n=Math.min(2,stock[2]);
  stock[2]-=n;q.loot=(q.loot|0)+n;
  p.inv=1;p.hurt=.15;p.vx=(p.x+9<q.x+q.offset?-1:1)*170;p.vy=-180;
  emit('stolen');
  return true;
}
