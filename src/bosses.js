import { makeShot } from './enemies.js';
import { sfx } from './audio.js';

// Each rival has an opening sequence, followed by a faster second phase.
const patterns=[
  ['ola','salto','abanico'],
  ['peaje','carga','peaje','salto'],
  ['carga','salto','carga','ola'],
  ['abanico','lluvia','salto','abanico'],
  ['lluvia','peaje','carga','salto'],
  ['pulso','carga','lluvia','salto','abanico']
];
export const warnings={ola:'¡SALTA!',salto:'¡APÁRTATE!',abanico:'¡RÁFAGA!',carga:'¡EMBESTIDA!',peaje:'¡COBRO!',lluvia:'¡LLUVIA!',pulso:'¡DOBLE ONDA!'};
export function newFight(index,left) {
  const max=12+index*3;
  return {index,left,x:left+480,y:222,w:58,h:98,active:true,alive:true,
    facing:-1,phase:1,round:0,hp:max,max,flash:0,state:'ready',timer:1.2,
    attack:'',armor:index===1 || index===4,stunCd:0,time:0};
}
export function hitRival(b,s) {
  if(b.flash>0 || !b.hp) return '';
  const charged=s.tier===2;
  const weak=b.index>0 && s.slot===b.index;
  b.flash=.18;
  if(b.armor && !weak && !charged) return 'BLOQUEO';
  const broken=b.armor;
  b.armor=false;
  b.hp=Math.max(0,b.hp-Math.min(7,s.dmg+(weak?(charged?3:2):0)));
  if(b.hp && b.phase===1 && b.hp<=b.max/2) {
    b.phase=2; b.state='recover'; b.timer=.8; b.y=222;
    return 'FASE 2';
  }
  if(!b.stunCd && (broken || (weak && charged) || (charged && b.attack==='carga'))) {
    b.stunCd=2.6; b.state='stun'; b.timer=.83; b.y=222;
    return broken?'¡SIN ESCUDO!':'¡ATURDIDO!';
  }
  return weak?'¡DÉBIL!':'';
}
function volley(b,shots) {
  const x=b.x+b.w/2, dir=b.facing, speed=205+15*b.index+30*(b.phase-1);
  const wave=v=>shots.push(makeShot('wave',x,309,dir*v,0));
  switch(b.attack) {
    case 'ola': case 'pulso':
      wave(speed);
      if(b.phase===2 || b.attack==='pulso') wave(speed*.58);
      break;
    case 'abanico':
      for(const vy of (b.phase===1?[-100,-42,12]:[-145,-94,-48,-6,36]))
        shots.push(makeShot('bubble',x,279,dir*speed,vy));
      break;
    case 'peaje':
      for(const d of [-65,65]) shots.push(makeShot('dollar',x,247,(b.target+d-x)/.91,-275,730));
      if(b.phase===2) wave(speed);
      break;
    case 'lluvia':
      for(let k=-2;k<=2;k++) shots.push(makeShot('dollar',b.target+k*96,50,0,120+12*k,175));
      break;
  }
}
export function updateFight(b,dt,p,shots) {
  b.time+=dt;
  b.flash=Math.max(0,b.flash-dt);
  b.stunCd=Math.max(0,b.stunCd-dt);
  b.timer-=dt;
  if(b.state==='move') {
    const f=Math.min(1,1-b.timer/b.duration);
    b.x=b.from+(b.to-b.from)*f;
    if(b.attack==='salto') b.y=222-151*Math.sin(f*Math.PI);
    if(b.timer>0) return;
    b.y=222;
    if(b.attack==='salto') {
      for(const dir of [-1,1]) shots.push(makeShot('wave',b.x+29,308,dir*200,0));
      sfx.slam();
    }
    b.state='recover'; b.timer=.52;
    return;
  }
  if(b.timer>0) return;
  if(b.state==='warn') {
    if(b.attack==='salto' || b.attack==='carga') {
      b.from=b.x;
      b.to=b.x>b.left+290?b.left+56:b.left+514;
      b.state='move'; b.duration=b.timer=b.attack==='salto'?.92:.79-.12*(b.phase-1);
    } else {
      volley(b,shots);
      b.state='recover'; b.timer=b.phase===1?1.03:.65;
    }
    sfx.lob();
    return;
  }
  const sequence=patterns[b.index];
  b.attack=sequence[b.round++%sequence.length];
  b.target=p.x+p.w/2;
  b.facing=b.target>b.x+29?1:-1;
  b.state='warn'; b.timer=b.phase===1?.78:.56;
  sfx.tick();
}
