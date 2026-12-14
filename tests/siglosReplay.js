import {coastalKeys} from './coastalReplay.js';
import {beams,SWEEP,REACH} from '../src/vigilancia.js';
// A player using the level's signposts. Each yield is exactly one tick of
// real controls. Only the game moves the character or changes the world.
export function* historicalKeys(zone,g,explore=false) {
  guardGame=g;
  if(zone===6)return yield* coastalKeys(g);
  const x=()=>g.p.x+9, feet=()=>g.p.y+40;
  const keys=(...buttons)=>new Set(buttons.filter(Boolean));
  // Pits: read the floor ahead like a player, wait out a swooping bird,
  // then jump; a short hop lands on a two-tile stone.
  const floorRow=g.area.tiles[10];
  const solid=c=>floorRow[c]==='#';
  function* hop(dir){
    const edge=Math.floor((x()+dir*26)/32);
    let gap=0;while(gap<8&&!solid(edge+dir*gap))gap++;
    let land=0;while(land<4&&solid(edge+dir*(gap+land)))land++;
    const bird=g.threats.find(q=>q.pit&&!q.dead&&Math.abs(q.x-(edge+dir*gap/2)*32)<80);
    for(let i=0;bird&&i<200;i++){
      const cycle=g.clock*(2+zone*.02)+bird.x;
      if(Math.sin(cycle)<0&&Math.cos(cycle)<0)break;
      yield keys();
    }
    const hold=land<=2&&gap<=2?7:land<=2?12:30;
    for(let i=0;i<80;i++){
      if(i>2&&g.p.onGround)break;
      yield keys(dir<0?'left':'right',i<hold?'jump':null,gap>=3&&land>2&&i===16?'dash':null);
    }
  }
  // Street lamps: walk only when the beam cannot reach the next shadow
  // (the doorway under the lamp, or past the sweep). Crouch in the doorway.
  const lamps=g.area.lamps||[];
  const edge=SWEEP+REACH+16;
  function clear(l,from,to){
    const v=160,T=Math.abs(to-from)/v;
    for(let s=0;s<=T+.2;s+=.04){
      const px=from+Math.sign(to-from)*Math.min(Math.abs(to-from),v*s);
      if(beams(l,g.clock+s).some(b=>Math.abs(b-px)<REACH+14))return false;
    }
    return true;
  }
  function lampKeys(dir,s){
    if(!dir||feet()<300)return null;
    const l=lamps.find(l=>Math.abs(x()-l.x)<edge);
    if(!l)return null;
    const atDoor=Math.abs(x()-l.x)<12;
    const before=s>0?x()<l.x-12:x()>l.x+12;
    const next=before?l.x:l.x+s*edge;
    if(clear(l,x(),next))return keys(dir);
    // Crossing beams leave no gap: dash through the near one, as a player
    // learns to (a dash is never seen), when its edge is just ahead.
    if(l.twin&&!atDoor&&g.p.onGround&&!g.p.cool){
      const ahead=beams(l,g.clock).map(b=>(b-x())*s).filter(d=>d>0);
      if(ahead.some(d=>d>REACH+4&&d<REACH+26))return keys(dir,'dash');
    }
    return keys(atDoor?'down':null);
  }
  function* approach(target) {
    for(let i=0;i<900;i++){
      const distance=target-x();
      if(Math.abs(distance)<8 && g.p.onGround && !g.p.hurt && !g.p.dash)return;
      const dir=Math.abs(distance)<8?null:distance<0?'left':'right';
      const s=dir==='left'?-1:1;
      if(dir&&g.p.onGround&&feet()>=319&&!solid(Math.floor((x()+s*26)/32))){yield* hop(s);continue;}
      // Duck under a shot coming in at chest height; strike a role that
      // starts winding up close ahead, which breaks its attack.
      const shot=g.threats.find(q=>q.bolt&&Math.abs(q.bolt.x-x())<130&&(x()-q.bolt.x)*q.bolt.vx>0);
      if(shot&&g.p.onGround){yield keys('down');continue;}
      const held=lampKeys(dir,s)??keys(dir);
      if(g.threats.some(q=>!q.dead&&q.attack?.phase==='wind'&&Math.abs(q.x+q.offset-x())<150&&Math.abs(q.floor-feet())<30))held.add('strike');
      // Tap and release an echo when a guard starts closing in ahead.
      if(!g.power&&g.threats.some(q=>!q.dead&&q.alert>0&&
          (q.x+q.offset-x())*g.p.face>0&&Math.abs(q.y-feet())<25))held.add('throw');
      yield held;
    }
  }
  function* jumpTo(target,dash=false) {
    for(let i=0;i<65;i++){
      const distance=target-x();
      if(i>0 && g.p.onGround)break;
      yield keys('jump',Math.abs(distance)<8?null:distance<0?'left':'right',dash&&i===21?'dash':null);
    }
    yield keys();
  }
  function* upperLedge(q,j){
    const step=q.x+((j+zone)%2?120:-120);
    yield* approach(step);
    if(feet()>256)yield* jumpTo(step);
    yield* jumpTo(q.x);
  }
  const archive=g.points.find(q=>q.type==='archive');
  for(const [j,q] of g.goals.entries()){
    const secret=explore&&g.points.find(p=>p.type==='exhibit'&&p.stop===j+1);
    // Take the high fork before a horizontal dash carries us off it.
    if(secret&&q.y===192&&q.kind==='d'){
      yield* upperLedge(q,j);
      yield* approach(secret.from);
      yield* jumpTo(secret.x,true);
      return;
    }
    if(!(g.bits&q.bit)){
      for(let attempt=0;attempt<3 && !(g.bits&q.bit);attempt++){
        if(q.y===192 && feet()>256)yield* upperLedge(q,j);
        yield* approach(q.x);
        if(feet()>q.y)yield* jumpTo(q.x);
        if(feet()<q.y){
          yield keys('jump','down');
          yield* approach(q.x);
        }
        for(let i=0;i<80 && !(g.bits&q.bit);i++){
          if(q.kind==='f'&&g.focus<35)yield keys();
          else if(q.kind==='d')yield keys('right','dash');
          else yield keys('throw',q.kind==='u'?'up':q.kind==='s'?'down':null);
        }
        yield keys();
      }
    }
    if(secret){
      if(q.y===256){
        yield* approach(q.x);
        if(feet()>256)yield* jumpTo(q.x);
        yield* jumpTo(secret.from,true);
      }else if(feet()>192)yield* upperLedge(q,j);
      yield* approach(secret.from);
      yield* jumpTo(secret.x,true);
      yield* approach(secret.x);
      return;
    }
    if(j===2 && !(g.archive&(1<<zone))){
      if(feet()>256)yield* upperLedge(q,j);
      yield* approach(q.x+50);
      if(feet()>256)yield* jumpTo(q.x+50);
      yield* jumpTo(archive.x,true);
      yield* approach(archive.x);
    }
  }
  const end=g.area.cols*32;
  while(true) {
    const b=g.guardian;
    if(b&&b.state!=='free'){yield guardKeys(b);continue;}
    const a=g.council;
    if(!a || a.finished){yield lampKeys('right',1)??keys('right');continue;}
    const distance=end-459+a.desk*168-x();
    yield keys(Math.abs(distance)<16?null:distance<0?'left':'right',
      g.focus>=35?'throw':null,a.phase>2.28?'jump':null);
  }
}

// Reads the same tells a player sees: lanes, approaching shapes and the hat.
// Only buttons come out; the game resolves every hit and movement.
function guardKeys(b){
  const g=guardGame;
  const p=g.p,px=p.x+9,feet=p.y+40,end=g.area.cols*32;
  const onGround=p.onGround&&feet>=319,onLedge=p.onGround&&feet<300;
  const ledge=end-304,home=end-384;
  const all=b.hazards.concat(b.state==='warn'?b.pending:[]);
  const k=new Set();
  const charging=!(b.state==='open'&&g.power>=1&&p.face===1&&onGround);
  if(charging)k.add('throw');
  // Lanes and falling things: pick the closest safe x.
  const unsafe=x=>all.some(h=>(h.kind==='drop'&&h.x!==undefined&&Math.abs(x-h.x)<44)||
    (h.kind==='flutter'&&h.y>-40&&Math.abs(x-h.x0)<62));
  let target=home;
  const sweep=all.some(h=>h.kind==='sweep'||h.kind==='roll'&&h.look==='barrel'&&b.phase>=2);
  if(sweep)target=ledge;
  if(unsafe(target)||unsafe(px)){
    let best=null;
    for(let x=end-590;x<=end-180;x+=6)if(!unsafe(x)&&(best===null||Math.abs(x-px)<Math.abs(best-px)))best=x;
    if(best!==null)target=best;
  }
  const hat=b.hazards.find(h=>h.kind==='hat'&&!h.deflected);
  if(hat&&onGround&&Math.abs(hat.x-px)<105){
    k.add(hat.answer==='jump'?'jump':'down');
    return k;
  }
  const wantLedge=Math.abs(target-ledge)<40&&!unsafe(ledge);
  if(wantLedge&&!onLedge){
    // Climb: approach from the left of the ledge, then jump onto it.
    if(p.onGround&&Math.abs(px-(ledge-60))<30){k.add('jump');k.add('right');return k;}
    if(!p.onGround){if(p.vy<0||feet<300)k.add('jump');k.add(px<ledge?'right':'left');return k;}
    target=ledge-60;
  }
  const dist=target-px;
  if(Math.abs(dist)>6)k.add(dist<0?'left':'right');
  else if(b.state==='open'&&p.face!==1&&!k.has('left'))k.add('right');
  // Ground threats: jump when one closes in, unless it is a high shot.
  for(const h of b.hazards){
    if((h.kind==='roll'||h.kind==='shot'&&!h.high)&&h.x>px&&h.x-px<95&&!onLedge){k.add('jump');break;}
    if(h.kind==='sweep'&&h.x>px&&h.x-px<120&&!onLedge){k.add('jump');break;}
  }
  if(!p.onGround&&p.vy<0)k.add('jump');
  if(b.hazards.some(h=>h.kind==='shot'&&h.high&&h.x>px&&h.x-px<160))k.delete('jump');
  return k;
}
let guardGame;
