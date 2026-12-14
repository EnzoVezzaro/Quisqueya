// Chapter XVII · El Jefe (1930–1961). The timeline proposes protecting
// people and correspondence (HISTORICAL_TIMELINE.md). Played: street lamps
// sweep the sidewalk. The light only reaches street level, so the player
// can wait, crouch in the doorway under each lamp, or go over on a ledge.
// Teach (one slow beam), test (a faster beam), twist (two crossing beams).
export const watched=zone=>zone===21;
export const SWEEP=110,REACH=26;

export function lampPlan(span){
  return [
    {j:1,speed:.85,twin:false},
    {j:3,speed:1.25,twin:false},
    {j:4,speed:1.05,twin:true}
  ].map(l=>({...l,col:12+l.j*span+18}));
}
export function beams(l,t){
  const s=Math.sin(t*l.speed+l.col);
  return l.twin?[l.x+SWEEP*s,l.x-SWEEP*s]:[l.x+SWEEP*s];
}
// The doorway is the lamp's own post: crouching there keeps you in shadow.
export const inDoor=(l,x)=>Math.abs(x-l.x)<20;

export function vigilStep(g,dt,k,emit,harm){
  const lamps=g.area.lamps;
  if(!lamps)return;
  const p=g.p,x=p.x+9,feet=p.y+40;
  const seen=g.seen??=lamps.map(()=>0);
  g.hidden=false;
  if(!g.lampTold&&lamps.some(l=>Math.abs(x-l.x)<300)){g.lampTold=true;emit('lamp');}
  lamps.forEach((l,i)=>{
    seen[i]=Math.max(0,seen[i]-dt);
    const hide=inDoor(l,x)&&k.has('down')&&p.onGround;
    if(hide)g.hidden=true;
    if(feet<296||hide||p.dash)return;
    for(const b of beams(l,g.clock)){
      if(Math.abs(x-b)>=REACH)continue;
      if(!p.inv){seen[i]=.7;emit('seen');}
      if(g.link?.kind==='letter')g.link.clean=false;
      harm(b);
    }
  });
}
