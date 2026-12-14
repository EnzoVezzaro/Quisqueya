import {canBoard} from '../src/conuco.js';
const buttons={R:'right',L:'left',U:'up',D:'down',C:'dash',J:'jump'};
const traces=[
  "RJ50 RJ50 D20 RJ50 RJ50 D20 RJ50 RJ50 RJ50 RJ50 RU30 D20 RJU45 RJ50 RJ50 R10 D20 RJU45 RC25 RJU45 RJ50 RJU45 RJU45 RJ50 RU30 D20 RJU45 RJ50 RJU45 RJU45 RC25 RC25 RJ50 RJ30 J25 RJ30 D20 RJ50 RJ50 R45",
  "RJ50 RJ50 RJ50 RJ50 RJ30 RC25 RJ50 RJU45 RJ50 RJ30 RCU17 RJ50 RJ50 RJU45 RJ50 RJ30 RJ50 RJU45 RJ50 RJU45 RJ50 RJU45 RJ30 RJ50 RJ50 RJ30 RJ50 RJU45 RJ50 RJ50 RJ50 RJ50 RJ30 RJ50 RJU45 RJ50 RJ50 RJ30 R45",
  "RJ50 R45 RJ50 R45 RJ50 RC25 R45 RJ50 RJ50 R45 RC25 RJ50 R20 RC25 RC25 RJ50 R45 RJ50 RC25 R20 RJU45 RJ30 RJ50 RC25 R55 RJ50 RJ50 R45 RJ50 RC25 RJU45 R45 RJ50 RJ50 R45 R45",
  "RJ50 RJ50 RJ50 RJ50 RJ50 RC25 RC25 RJU45 R20 RJU45 RJ50 RC25 RJU45 RJ50 RJU45 RJ50 RJ50 RJU45 RC25 RJU45 RJ50 RJ50 R45 RJ50 RJ50 R45 RJ30 RJ50 RJ50 R5 R10 D20 L10 RJ50 RJ30 RJU45 RJ50 R45 RJU45 RC25 RJ50 RJU45 RJ50 RJ50 R45 RJ50 RJ50 R20",
  null, // Mangroves use the position of each boat and marker.
  "RJ50 RJ50 RJ50 RJ50 J25 R20 RC25 RJ50 RJU45 RJ50 RJ50 R20 RJ50 RJU45 RC25 RJ50 RJU45 RJ50 RJU45 RJU45 RC25 RJU45 RJ30 J25 D20 J25 R20 RC25 RJU45 RC25 RJ50 RJ50 RJ50 RJU45 RC25 RJ50 RJ50 R20 RJ50 RJ50 R55 180",
];


// Stop below the archive, jump vertically and return to the same canoe.
function* mangroveKeys(g){
  let jumped=false;
  for(let i=0;i<2200;i++){
    const p=g.p,x=p.x+9,keys=new Set();
    const below=x>905&&x<990&&!(g.archive&16);
    if(below&&!jumped&&p.boat&&Math.abs(p.vx)<5)jumped=true;
    if(jumped&&p.vy<=0&&!(g.archive&16))keys.add('jump');
    else if(canBoard(g)&&p.vy>=0&&(jumped||g.canoe.x>=x))keys.add('throw');
    if(!below&&(!jumped||p.boat))keys.add('right');
    if(jumped&&p.boat&&g.archive&16)jumped=false;
    if(p.boat&&g.goals.some(q=>!(g.bits&q.bit)&&q.x-x<70&&q.x>=x))keys.add('dash');
    yield keys;
    if(x>g.area.cols*32-25)return;
  }
}

export function* runKeys(zone,g) {
  if(zone===4)return yield* mangroveKeys(g);
  for(const token of traces[zone].split(' ')) {
    const [,codes,count]=token.match(/^([RLUDCJ]*)(\d+)$/);
    const held=new Set(['throw',...[...codes].map(key=>buttons[key])]);
    for(let tick=1;tick<=Number(count);tick++) {
      if(tick===Number(count)) {
        held.delete('jump');
        held.delete('dash');
      }
      if(g.boss){
        yield* battleKeys(g);
        return;
      }
      // Keep the original path on revisits. An extra air dash overshoots the last plot.
      if(tick===1&&g.p.second&&!g.p.air&&!g.p.onGround)held.delete('dash');
      const keys=new Set(held);
      // Release a charged pulse on the approach to a river fish.
      if(zone===2 && g.p.swim && g.power>=1 && g.threats.some(q=>
        q.aquatic && !q.dead && q.x>g.p.x && q.x-g.p.x<140))keys.delete('throw');
      yield keys;
    }
  }
}

// Run the encounter with the same controls as the player. Recenter between
// attacks, then either release the echo or jump and dash through the canoe.
export function* battleKeys(g,method='echo'){
  const max=g.area.cols*32;
  for(let i=0;i<3600;i++){
    const h=new Set(),b=g.boss,x=g.p.x+9;
    if(!b){
      h.add('right');
      yield h;
      if(x>max-39)return;
      continue;
    }
    const move=target=>{if(Math.abs(x-target)>6)h.add(x<target?'right':'left');};
    if(b.state==='open'){
      const dest=method==='echo'?b.x:b.canoe;
      const dist=Math.abs(x-dest);
      if(method==='echo'){
        if(g.p.face!==Math.sign(dest-x))move(dest);
        if(b.age<1)h.add('throw');
      }else{
        move(dest);
        if(dist<150&&g.p.onGround&&g.p.y>160||!g.p.onGround&&g.p.vy<0)h.add('jump');
        if(dist<75&&Math.abs(g.p.y-184)<26)h.add('dash');
      }
    }else if(b.state==='bolt'){
      if(b.age>.42&&b.age<1.41)move(b.targets[0]-93);
    }else if(b.state==='fan'){
      if(b.age<1.08)move(max-348);
      if(b.age>1.08&&b.age<1.24)h.add('dash');
    }else if(b.state==='wave'){
      move(g.wave.safeX);
      if(Math.abs(x-g.wave.safeX)<60&&g.p.y>=133&&Math.abs(x-g.wave.x)<68)h.add('throw');
    }else if(b.state==='sweep'||b.state==='intro'||b.state==='break'){
      move(max-337);
      if(g.p.onGround&&g.p.y>160||!g.p.onGround&&g.p.vy<0)h.add('jump');
    }
    yield h;
  }
}

// At the high bed, stop and jump vertically instead of jumping past it.
export function* gardenDetour(g){
  const q=g.points.find(p=>p.type==='exhibit');
  for(const held of runKeys(0,g)){
    if(g.p.x+9>=q.x&&g.p.onGround)break;
    yield held;
  }
  yield new Set();
  for(let i=0;i<55;i++)yield new Set(['jump']);
}
