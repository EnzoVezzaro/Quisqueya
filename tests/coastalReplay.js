import {canBoard} from '../src/conuco.js';
// Normal movement and shot inputs. No teleports, edits to saves or damage overrides.
// Adds X whenever the canoe is within reach, so both routes replay as a player
// would: board the canoe before rowing.
export function* coastalKeys(g,route='boat'){
  for(const held of coastalBody(g,route)){
    const keys=new Set(held);
    if(canBoard(g)&&g.canoe.x>=g.p.x+9&&!keys.has('down')&&!keys.has('jump')&&g.p.vy>=0)keys.add('throw');
    yield keys;
  }
}
function* coastalBody(g,route='boat'){
  const p=g.p,keys=(...args)=>new Set(args.filter(Boolean));
  const x=()=>p.x+9,feet=()=>p.y+40;
  function* to(col,row) {
    const target=col*32+16;
    for(let i=0;i<440;i++){
      const dx=target-x(),dir=Math.abs(dx)>6?(dx>0?'right':'left'):null;
      if(!dir&&Math.abs(feet()-row*32)<3&&(p.onGround||p.boat))break;
      if(!dir&&p.onGround&&feet()<row*32){
        yield keys('jump','down');yield keys();continue;
      }
      const jump=feet()>row*32+2&&(p.onGround||p.boat||p.swim||p.wall)||p.vy<0;
      yield keys(dir,jump&&'jump',jump&&p.wall&&'up');
    }
    yield keys();
  }
  function* task(i){
    const q=g.goals[i];
    if(g.bits&q.bit)return;
    yield* to((q.x-16)/32,q.y/32);
    for(let j=0;j<50&&!(g.bits&q.bit);j++)yield keys('throw',q.kind==='u'&&'up');
    yield keys();
  }
  if(!(g.bits&8)){
    yield* task(0);
    yield* task(1);
    if(!(g.bits&4)){yield* to(45,8);yield* task(2);}
    // The crossing is behind the saved checkpoint.
    if(!g.checkpoint||!g.route){
      if(route==='ridge'){
        yield* to(67,8);yield* to(69,8);yield* to(72,6);yield* to(76,6);yield* to(79,4);
      }else yield* to(80,10);
    }
    yield* task(3);
  }
  if(!g.scales&&g.bits!==63){
    if(!(g.archive&64)){
      yield* to(115,8);yield* to(123,6);yield* to(119,4);
    }
    yield* task(4);
    if(!(g.bits&32)){yield* to(170,8);yield* task(5);}
  }
  const end=g.area.cols*32;
  while(x()<end-615)yield keys('right');
  if(g.seals===2)yield* to(200,8);
  while(g.seals<3) {
    const b=g.scales;
    const step=g.seals===2&&feet()>258?1:g.seals;
    const target=[203,201,204][step]*32+16;
    const dir=Math.abs(x()-target)>10?(x()<target?'right':'left'):null;
    const jump=feet()>320-step*64+2||p.vy<0||
      b?.wave!=null&&b.wave-x()<92&&b.wave>x();
    if(!dir&&p.face<0)yield keys('right','throw');
    else yield keys(dir,jump&&'jump',!(b?.state==='open'&&g.power>=1&&p.onGround)&&'throw');
  }
  while(true)yield keys('right');
}

// Leave the start, leap before the first plot and use both air dashes.
export function* windKeys(){
  for(let i=0;i<155;i++){
    const held=new Set();
    if(i<84)held.add('right');
    if(i>=60)held.add('jump');
    if(i===69||i===81)held.add('dash');
    yield held;
  }
}
