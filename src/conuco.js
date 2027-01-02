import {companionId} from './museo.js';
import {courier} from './carta.js';
import {watched,vigilStep} from './vigilancia.js';
import {burning,quemaStep} from './quema.js';
import {assignCast,patrol} from './pasos.js';
import {chooseRoute,landing,tributeStep} from './costa.js';
import {stormStep,refuge,groundY} from './temporal.js';
import {finds} from './legado.js';
import {pack,earn,maxHP,echoes,targetY} from './forja.js';
import {strike,absorb} from './armas.js';
import {enemyAttack,flyBolt,snatch} from './ataques.js';
import {armorPoints,perkOf} from './equipo.js';
import {SOW,REACH} from './siembra.js';
import {REACH_HAND} from './gestos.js';
import {interact,activeGoal,assembly,beginLink,linkTick} from './siglos.js';
import {setWorld} from './world.js';
import {guardianStep,guarded,arenaStart} from './guardian.js';
import {traveller,travel,surface,surfaceBelow} from './travesia.js';

export const missions=[
 ['Siembra yuca','Plant cassava','En tierra suelta, mantén X para sembrar.','Hold X near loose soil to plant a cutting.'],
 ['Juego de pelota','Ball game','Toca la pelota en el aire. Pulsa Z al rebotar para subir más.','Touch the ball in midair. Tap Z on the rebound to go higher.'],
 ['Pesca en el río','River fishing','Baja para bucear. Usa X cerca de los peces.','Dive with DOWN. Use X close to the fish.'],
 ['Ecos de la cueva','Cave echoes','Trepa con arriba y hacia la pared. Carga X.','Hold up against a wall to climb. Charge X.'],
 ['Guía las canoas','Guide the canoes','Cruza las marcas con impulso C sobre el agua.','Dash with C across the markers on the water.'],
 ['Rescate en la costa','Coastal rescue','Llega a los refugios. Pulsa X para avisar.','Reach the shelters. Press X to warn families.']
];
export const voices=[
 ['Ayer perdimos la cosecha del río. Yaí, ¿me ayudas a plantar la próxima?', 'Yesterday we lost the riverside crop. Yaí, help me plant the next one.'],
 ['Jugamos hasta que baje el sol. Si alcanzas las seis pelotas, te enseño el paso al río.', 'We play until sundown. Reach all six balls and I’ll show you the river path.'],
 ['El agua está turbia. Pesquemos solo lo que hace falta para la cena.', 'The water is cloudy. Let’s catch just enough for supper.'],
 ['Cuando llueve, el agua tapa el sendero. Busca los ecos de las piedras que lo marcan.', 'Rain covers the path. Listen for the echoes of the stones that mark it.'],
 ['La marea está cambiando. Abre paso entre las raíces para las familias que vienen detrás.', 'The tide is turning. Lead the families through the roots.'],
 ['¡El río está creciendo! Avisa a las familias de las lomas antes de volver a la playa.', 'The river is rising! Warn the families on the hills before you return to the beach.']
];
export const saveKey='quisqueya.origen.v1';
// Each stretch of water has its own boat. A checkpoint never strands the player.
function moorings(area){
  const boats=[];
  let previous=Infinity;
  for(let x=16;x<area.cols*32;x+=32){
    const y=surface(area,x);
    // Moor a hull's half-length out from the bank, so it floats clear of land.
    if(Number.isFinite(y)&&y!==previous){
      const out=surface(area,x+56)===y?x+56:x;
      boats.push({x:out,y,home:out,face:1});
    }
    previous=y;
  }
  return boats;
}
function closestBoat(boats,x){
  return boats.reduce((best,b)=>!best||Math.abs(b.x-x)<Math.abs(best.x-x)?b:best,null);
}
export function canBoard({p,canoe}){
  return !!canoe&&!p.riding&&!p.hurt&&Math.abs(p.x+9-canoe.x)<76&&Math.abs(p.y+40-canoe.y)<46;
}
export function readSave(storage) {
  try {
    const s=JSON.parse(storage.getItem(saveKey));
    if(!s || s.version!==1 || !Number.isInteger(s.zone)||s.zone<0||s.zone>29) return null;
    if(s.done && s.zone===5)return {version:1,zone:6,gallery:0,archive:s.archive&63,fruit:s.fruit|0,gear:pack(s.gear,6)};
    const link=s.link&&['escort','relay','letter','verify'].includes(s.link.kind)?
      {kind:s.link.kind,clean:!!s.link.clean,seconds:Math.max(0,Math.min(7,+s.link.seconds||0)),exposure:Math.max(0,+s.link.exposure||0)}:null;
    return {version:1,wards:guarded(s.zone)&&s.goals===63?Math.min(3,Math.max(0,s.wards|0)):0,route:['boat','ridge'].includes(s.route)?s.route:null,seals:s.zone===6&&s.goals===63?Math.min(3,Math.max(0,s.seals|0)):0,link,arena:s.zone===5&&s.goals===63&&!!s.arena,round:Math.max(0,Math.min(4,s.round|0)),arrival:s.zone===5&&!!s.arrival,gear:pack(s.gear,s.zone),cleared:s.cleared&1023,crops:s.crops&63,focus:Math.max(0,Math.min(100,s.focus??100)),buzz:s.buzz&63,zone:s.zone,checkpoint:!!s.checkpoint,goals:s.goals&63,gallery:s.gallery&0x1ffffff,archive:s.archive&0x3fffffff,done:s.zone===29&&!!s.done,fruit:Math.min(999,Math.max(0,s.fruit|0)),picked:s.picked&1023};
  } catch { return null; }
}
export function create(area,zone=0,data={}) {
  setWorld(area);
  const cp=area.points.find(q=>q.type==='checkpoint');
  const arena=zone===5&&data.goals===63&&data.arena;
  const start=zone===6&&data.goals===63?landing(area.cols*32):guarded(zone)&&data.goals===63?arenaStart(area.cols*32):arena?refuge(area.cols*32):data.checkpoint?{x:cp.x-9,y:cp.y-40}:area.spawn;
  const points=area.points.map(q=>({...q}));
  const goals=points.filter(q=>q.type==='goal');
  goals.forEach((q,i)=>q.bit=1<<i);
  points.filter(q=>q.type==='fruit').forEach((q,i)=>q.bit=1<<i);
  const gear=pack(data.gear,zone);
  const boats=zone===4||zone===6?moorings(area):[];
  const threats=points.filter(q=>q.type==='danger');
  if(zone>=6)assignCast(threats,zone);
  threats.forEach((q,i)=>{
    q.aquatic=zone<6&&surface(area,q.x)===q.y;
    q.bit=1<<i;q.dead=!!(data.cleared&q.bit);q.offset=0;q.stun=0;
    q.hp=zone<6?1:Math.floor(zone/6)+(q.elite?4:1);q.maxHp=q.hp;
  });
  return {armor:armorPoints(gear,zone),armCool:0,swing:null,blasts:[],wards:data.wards||0,guardian:null,stop:0,quake:0,route:data.route||null,seals:data.seals||0,scales:null,link:data.link?{...data.link}:null,gear,threats,shots:[],power:0,cast:null,cleared:data.cleared||0,crops:data.crops||0,
    focus:data.focus??100,buzz:data.buzz||0,area,zone,start,p:traveller(start),points,goals,clock:0,health:maxHP({gear,zone}),gallery:data.gallery||0,archive:data.archive||0,
    bits:data.goals||0,fruit:data.fruit||0,picked:data.picked||0,checkpoint:!!data.checkpoint,
    arrival:!!data.arrival,action:0,notice:0,banner:2.1,flash:0,respawn:0,wave:null,storm:0,round:arena?data.round||0:0,boss:null,particles:[],boats,canoe:closestBoat(boats,start.x+9)};
}
// A thrower winds up for .7 s with the bundle overhead, then lobs it in a
// one-second arc to where the player stood. A marker shows the landing spot,
// so stepping away is the answer; standing still or jumping in place is not.
// It lands on the first plank or ground under the mark: a ledge catches it,
// and over a gap it drops out of sight without a blast.
export function lob(g,q,dt,x,feet,dx,emit,harm,stunned=false){
  if(q.toss){
    const a=q.toss;a.t+=dt;
    const u=Math.min(1,a.t/a.dur),land=a.y1===undefined?q.floor:a.y1??420;
    a.x=a.x0+(a.x1-a.x0)*u;
    a.y=a.y0+(land-a.y0)*u-150*4*u*(1-u);
    if(u>=1){
      if(a.y1===null)q.toss=null;
      else{
        if(Math.abs(x-a.x1)<26&&feet>land-34&&feet<=land+2)harm(a.x1);
        q.toss=null;q.landed={x:a.x1,y:land,at:g.clock};emit('blast');
      }
    }
  }
  if(dx>320||q.toss||stunned){q.aiming=false;return;}
  const period=[3.8,3.1,2.5][g.difficulty??1];
  q.wind=(q.wind??1.6)-dt;
  q.aiming=q.wind<.7;
  if(q.wind<.7&&q.wind+dt>=.7)emit('aim');
  if(q.wind<=0){
    q.wind=period;
    const reach=Math.max(q.x-250,Math.min(q.x+250,x));
    q.toss={x0:q.x,y0:q.floor-62,x1:reach,y1:surfaceBelow(g.area,reach,q.floor-150),x:q.x,y:q.floor-62,t:0,dur:[1.15,1,.9][g.difficulty??1]};
    q.aiming=false;
  }
}
export function serialize(g,done=false) {
  return {version:1,wards:g.wards,route:g.route,seals:g.seals,arena:!!(g.boss||g.round),round:g.round,link:g.link?{...g.link}:null,arrival:!!g.arrival,gear:pack(g.gear,g.zone),cleared:g.cleared,crops:g.crops,buzz:g.buzz,focus:g.focus,zone:g.zone,checkpoint:g.checkpoint,goals:g.bits,gallery:g.gallery,archive:g.archive,fruit:g.fruit,picked:g.picked,done};
}
export function nearest(g) {
  const x=g.p.x+9;
  if(g.zone>=6)return activeGoal(g);
  let best=null;
  for(const q of g.goals) if(!(g.bits&q.bit)&&(!best||Math.abs(x-q.x)<Math.abs(x-best.x)))best=q;
  return best;
}
export function scatter(g,x,y,color,n=12) {
  for(let i=0;i<n;i++) {
    const a=i*2.4,r=30+i*6;
    g.particles.push({x,y,glint:i%4===0,vx:Math.cos(a)*r,vy:Math.sin(a)*r-60,color,t:.38});
  }
}
// Recent poses while sprinting, newest first, for the afterimage trail.
function trail(g,p){
  const list=g.afterimages||(g.afterimages=[]);
  if(p.wake>.3&&!p.dash&&!p.hurt){
    const key=p.wall?'climb':!p.onGround?p.vy>25?'fall':'jump':Math.abs(p.vx)>20?'run':'idle';
    list.unshift({wx:p.x+9,feet:Math.round(p.y+40),face:p.face,key,phase:key==='run'?p.runStep/(16*12):g.clock,level:p.wake});
    if(list.length>13)list.length=13;
  }else list.pop();
}
export function update(g,dt,k,e,emit) {
  const p=g.p,z=g.zone;
  g.quake=Math.max(0,(g.quake||0)-dt);
  // A brief hit-stop sells heavy impacts without delaying input afterwards.
  if(g.stop>0){g.stop=Math.max(0,g.stop-dt);return;}
  for(const key of ['notice','banner','flash','action']) g[key]=Math.max(0,g[key]-dt);
  g.clock+=dt;
  g.particles=g.particles.filter(d=>{d.x+=dt*d.vx;d.y+=dt*d.vy;d.vy+=300*dt;return (d.t-=dt)>0;});
  if(g.respawn>0) {
    g.respawn=Math.max(0,g.respawn-dt);
    if(g.respawn<=0) {
      g.echoEnds=[];
      g.p=traveller(g.start);g.safe=null;if(g.blaze)g.blaze.embers=[];g.trail=[];g.friend=null;g.council=null;g.power=0;g.cast=null;g.swing=null;g.blasts=[];g.shots=[];g.afterimages=[];g.health=maxHP(g);g.armor=armorPoints(g.gear,g.zone);g.wave=null;g.boss=null;g.storm=0;g.scales=null;g.guardian=null;
      for(const boat of g.boats){boat.x=boat.home;boat.face=1;}
      g.canoe=closestBoat(g.boats,g.start.x+9);
    }
    return;
  }
  function sound(event) {
    const step=event==='footfall'||event==='sprint'||event==='launch';
    if((step||event==='land'||(event==='dash'&&p.onGround))&&
      (g.boss||(g.scales&&g.scales.state!=='free'))&&p.y+40>=groundY(g,p.x+9)-2){
      const landing=event==='land';
      for(let i=0;i<(landing?12:5);i++){
        const dir=landing?(i%2?1:-1):-p.face;
        const lift=26+(i*17)%30+(landing?14:0);
        g.particles.push({x:p.x+9+dir*6,y:p.y+35,vx:dir*(20+i*5),vy:-lift,
          t:2*lift/300,color:i%2?'#96ffdb':'#fffafa'});
      }
      if(event!=='footfall')emit(event);
      return;
    }
    if(step){
      const count=event==='launch'?10:event==='sprint'?7:p.sprint?3:2;
      for(let i=0;i<count;i++){
        const life=.16+.04*(i%3);
        g.particles.push({x:p.x+9-p.face*(7+i*2),y:p.y+38,t:life,life,
          vx:-p.face*(15+i*12),vy:-12-(i*13)%32,dust:true,lit:p.sprint>.5&&i%2});
      }
      if(event==='footfall')return;
    }
    if(event==='land'||event==='launch'||(event==='dash'&&p.onGround))
      g.particles.push({x:p.x+9,y:p.y+23,row:8,t:.38,vx:0,vy:-50});
    if(event==='second'){
      scatter(g,p.x+9,p.y+24,'#66ffdf');
      if(z===0&&p.x>170&&p.x<552&&!g.gear.wind){
        p.dash=0;p.vy=-695;p.boost=.52;
        g.lift=1;
      }
    }
    if(event==='doubleJump'){
      scatter(g,p.x+9,p.y+34,'#8ff0ff',8);
      emit('jump');
      return;
    }
    emit(event);
  }
  const wet=p.swim||p.boat;
  const boarding=e.has('throw')&&!k.has('down')&&canBoard(g);
  if(boarding){
    p.riding=true;
    p.x=g.canoe.x-9;p.y=g.canoe.y-40;
    p.vx=p.vy=p.buffer=0;
    p.boardPress=true;
  }
  if(!k.has('throw')&&!boarding)p.boardPress=false;
  // A fresh press after impact extends the bounce once, without spending a charm.
  const rebound=z===1&&g.struck&&!g.struck.extra&&g.clock-g.struck.t0<=.18&&
    e.has('jump')&&!p.onGround&&!p.hurt&&!p.dash&&p.vy<0;
  if(rebound){
    g.struck.extra=true;p.vy=-610;p.boost=.28;p.buffer=0;
    scatter(g,p.x+9,p.y+38,'#ffc443',8);emit('jump');
  }
  travel(p,dt,k,rebound?new Set([...e].filter(key=>key!=='jump')):e,g.area,z,sound,g.gear.current,g.gear.charm===9,perkOf(g.gear,z));
  if(g.boats.length){
    const cx=p.x+9;
    if(p.boat&&surface(g.area,cx)===g.canoe.y){
      g.canoe.x=cx;g.canoe.face=p.face;
    }else{
      p.riding=p.boat=false;
      g.canoe=closestBoat(g.boats,cx);
    }
  }
  trail(g,p);
  if(z===6)chooseRoute(g,emit);
  if(g.lift){
    g.lift=Math.max(0,g.lift-dt);
    if(Math.abs(p.x+9-401)<48&&p.y+40<143){
      g.lift=0;g.gear.wind=true;
      scatter(g,401,103,'#ffe084',22);emit('wind');
    }
  }
  if(!!wet!==!!(p.swim||p.boat))
    g.particles.push({x:p.x+9,y:p.y+27,row:9,t:.38,vx:0,vy:-55});
  const x=p.x+9, feet=p.y+40, max=g.area.cols*32;
  const casting=!p.boardPress&&(k.has('throw')||e.has('throw'));
  if(casting)g.action=.19;
  echoes(g,dt,casting,emit,k);
  // The guamo is raised once X is let go and the eco release is over.
  if(g.blow&&(g.cast||k.has('throw'))&&g.clock-g.blow.t0<.1)g.blow.t0=g.clock;
  strike(g,dt,k,e,emit);
  if(z>=26 && Math.abs(p.vx)<16 && !k.has('throw'))g.focus=Math.min(100,g.focus+dt*17);
  linkTick(g,k,dt);
  function harm(from) {
    if(p.inv || p.dash || g.respawn>0) return;
    p.inv=[2.65,1.75,1.42][g.difficulty??1]+(perkOf(g.gear,g.zone).inv||0);p.hurt=.19;p.vx=x<from?-185:185;p.vy=-254;
    if(g.link?.kind==='escort')g.link.clean=false;
    if(absorb(g,emit)){/* The armour took it. */}
    else if(g.gear.food>0){g.gear.food--;emit('eat');}else g.health=Math.max(0,g.health-1);
    g.flash=.17;sound('hit');
    scatter(g,x,feet-20,'#ff7954');
  }

  function advanceOrb(q,interval){
    if(!q.orb)return;
    q.orb.life=(q.orb.life??interval)-dt;
    q.orb.x+=dt*205*q.orb.dir;
    const distance=Math.hypot(x-q.orb.x,feet-19-q.orb.y);
    if(q.orb.life<=0||q.orb.x<0||q.orb.x>max)q.orb=null;
    else if(g.gear.undertow&&p.dash&&distance<35){
      const dir=q.x+q.offset>x?1:-1;
      g.shots.push({x,y:q.orb.y,vx:dir*480,vy:0,id:0,full:true,
        life:.85,radius:16,damage:5+g.gear.rank[g.gear.weapon],hits:new Set()});
      q.orb=null;scatter(g,x,feet-19,'#82fce3');emit('reflect');
    }else if(distance<21)harm(q.orb.x);
  }

  // Planting yuca (chapter I): which mound Yaí is working and how far along.
  g.sow=null;g.paint=null;
  for(const q of g.points) {
    const dx=Math.abs(x-q.x),dy=Math.abs(feet-q.y);
    if(q.type==='buzz' && !(g.buzz&q.bit) && dx<28 && dy<42 && e.has('throw')) {
      if(g.link?.kind==='verify')g.link.clean=false;
      g.buzz|=q.bit;g.cost=finds(g)>=22?20:40;g.focus=Math.max(0,g.focus-g.cost);earn(g,2,3);emit('buzz');
    }
    if(q.type==='danger') {
      if(q.dead||z===5&&(g.storm||g.round))continue;
      if(z>=6 && !q.elite && p.dash && Math.abs(x-q.x-q.offset)<25 && dy<32 && finds(g)>=8) {
        q.dead=true;q.toss=null;q.attack=null;q.bolt=null;q.defeatedAt=g.clock;g.cleared|=q.bit;earn(g,1);if(q.loot){earn(g,2,q.loot+1);q.loot=0;emit('recover');}scatter(g,x,feet-20,'#9cfff9');emit('loot');continue;
      }
      q.stun=Math.max(0,q.stun-dt);
      if(z>=6)flyBolt(g,q,dt,x,p,harm);
      // A hit during the wind-up breaks the attack.
      if(q.stun>0){if(q.attack)q.returning=true;q.attack=null;q.aiming=false;if(q.toss)lob(g,q,dt,x,feet,dx,emit,harm,true);if(q.orb)advanceOrb(q,[3.4,2.8,2.1][g.difficulty??1]);continue;}
      // Whirlpools drift with the current; the guasábara stays rooted.
      if(z<6)q.offset=q.aquatic?24*Math.sin(g.clock*2+q.x):0;
      else if(!enemyAttack(g,q,dt,x,feet,emit,harm))patrol(q,g.clock,z,x,dt,g);
      if(z>=6 && q.elite){
        const interval=[3.4,2.8,2.1][g.difficulty??1];
        if(dx<280){
          q.pulse=(q.pulse??1.22)-dt;
          if(q.pulse<.6&&q.pulse+dt>=.6)emit('warning');
          if(q.pulse<=0){q.fired=true;q.pulse=interval;q.orb={x:q.x+q.offset,y:q.y-17,dir:x<q.x?-1:1,life:interval};}
        }
        // Once emitted, the orb continues in world space even if the player
        // leaves the firing range. A retreat must not freeze an airborne hit.
        advanceOrb(q,interval);
      }
      if(z>=6&&q.pattern===3)lob(g,q,dt,x,feet,dx,emit,harm);
      const gap=Math.abs(x-q.x-q.offset);
      // The horizontal swimming pose is centered 12 px above the feet.
      const contact=q.aquatic
        ? p.swim && gap<26 && Math.abs(feet-12-targetY(q))<18
        // The guasábara of chapter I grows low: clearing it with a hop is safe.
        : !p.swim && gap<17 && Math.abs(feet-q.y)<(z<6?15:21);
      if(contact&&!snatch(g,q,emit))harm(q.x+q.offset);
      continue;
    }
    if(q.type==='goal') {

      if(g.bits&q.bit)continue;
      const dist=Math.hypot(x-q.x,feet-q.y);
      const action=g.action>0;
      const near=dist< (z===3?86:z===2?51:39);
      const valid=z>=6?interact(g,q,k,dt,near):[near&&action&&p.onGround,near&&!p.onGround,near&&action&&p.swim,near&&action,near&&p.dash>0&&p.boat,near&&action][z];
      if(z<6){
        // Holding only X, Yaí crouches and plants (siembra.js); on the move
        // or ducking she drops the cutting in passing, as before.
        const still=z===0&&!['left','right','up','down','jump'].some(key=>k.has(key));
        q.duration=still?SOW:[.43,0,.18,.6,0,0][z];
        q.charge=valid?(q.charge||0)+dt:0;
      }
      if(z===0&&valid&&q.duration===SOW){
        // She faces the mound and settles so her hand is over it.
        p.face=q.x>=x?1:-1;
        const to=q.x-p.face*REACH-x;
        p.x+=Math.max(-dt*90,Math.min(dt*90,to));
        g.sow={x:q.x,k:Math.min(1,q.charge/q.duration)};
      }
      if(z===3&&valid){
        // The charcoal figure goes where her raised hand reaches the wall
        // (gestos.js); holding X alone she stands reaching up while it grows.
        q.mark??={x:x+p.face*REACH_HAND[0]-5,y:feet+REACH_HAND[1]-9};
        if(!['left','right','up','down','jump'].some(key=>k.has(key)))g.paint={q,k:Math.min(1,q.charge/q.duration)};
      }
      if(valid && q.charge>=q.duration) {
        if(z===0&&q.duration===SOW)g.sown={x:q.x,until:g.clock+.3};
        if(z===0 && k.has('up') && g.gear.food<9){
          g.crops|=q.bit;g.gear.food++;g.drop={material:3,count:1,time:1.5};
        }else earn(g,z===0?0:(g.goals.indexOf(q)+z)%3,z===0?2:1);
        g.bits|=q.bit;scatter(g,q.x,q.y-18,'#ffe57a',18);
        if(z>=6){
          if(courier(z))g.exchange={q,start:g.clock,pickup:!g.link,clean:g.link?.clean??true};
          if(g.goals.indexOf(q)%2===0)beginLink(g);
          else {
            if(g.link?.clean){earn(g,2,2);emit('bonus');}
            g.link=null;
          }
        }
        if(z===1){
          p.vy=-510;p.boost=.25;p.air=true;
          g.struck={x:q.x,t0:g.clock,face:p.face,hipX:x-p.face*10,hipY:feet-10};
        }
        if(z===5)g.blow={t0:g.clock};
        if(z===3)g.echo=1;
        if(z>=6 && g.goals.indexOf(q)%2 && finds(g)>=15)g.health=Math.min(maxHP(g),g.health+1);
        if(!nearest(g)) {g.health=maxHP(g);emit('opened');} else emit('goal');
      }
      continue;
    }
    if(q.type==='checkpoint' && !g.checkpoint && x>=q.x) {
      g.checkpoint=true;g.start={x:q.x-9,y:q.y-40};g.health=maxHP(g);g.armor=armorPoints(g.gear,g.zone);
      scatter(g,q.x,q.y-30,'#8cffe7');emit('checkpoint');
    }
    const pull=q.type==='fruit'&&finds(g)>=3?88:29;
    if(dx>pull||dy>Math.max(38,pull))continue;
    if(q.type==='npc' && !q.fled && (!q.met || e.has('throw'))) {
      q.met=true;emit('npc');
    }
    if(q.type==='archive' && !(g.archive&(1<<z))) {
      g.archive|=1<<z;
      g.discovery={id:z,start:g.clock};
      scatter(g,x,feet-30,'#90ffff');emit('archive');
    }
    if(q.type==='exhibit'){
      const id=companionId(z),flag=1<<(id-30);
      if(!(g.gallery&flag)){
        g.gallery|=flag;
        g.discovery={id,start:g.clock};
        scatter(g,x,feet-30,'#ffcf59');emit('exhibit');
      }
    }
    if(q.type==='fruit' && !(g.picked&q.bit)) {
      g.picked|=q.bit;g.fruit++;earn(g,(z+Math.log2(q.bit)+1)%3,2);g.health=Math.min(maxHP(g),g.health+1);emit('fruit');
      scatter(g,x,feet-16,'#ffc357',6);
    }
  }
  if(g.echo)g.echo=Math.max(0,g.echo-dt);
  if(z===5&&!nearest(g)&&(g.boss||x>max-565&&g.round<4)){
    stormStep(g,dt,e,emit,harm);
  }
  if(z===6&&!nearest(g)&&x>max-620&&(g.seals<3||g.scales?.state==='break'))tributeStep(g,dt,emit,harm);
  if(z===29&&!nearest(g))assembly(g,dt,k,emit,harm);
  if(burning(z))quemaStep(g,dt,emit,harm,g.visit);
  if(watched(z))vigilStep(g,dt,k,emit,harm);
  if(guarded(z)&&!nearest(g)&&(g.guardian?g.guardian.state!=='free':x>max-600&&g.wards<3))guardianStep(g,dt,emit,harm,k);
  // Remember solid footing two tiles clear of any drop.
  if(g.area.pits&&p.onGround&&feet>=319){
    const row=g.area.tiles[10],c=Math.floor(x/32);
    // Never on top of a patrol's walk, so the return to the edge is fair.
    const crowded=g.threats?.some(q=>!q.dead&&q.floor&&Math.abs(q.x+(q.offset||0)-x)<96);
    if(row[c-1]==='#'&&row[c]==='#'&&row[c+1]==='#'&&!crowded)g.safe={x:p.x,y:p.y};
  }
  // Each fall costs half a heart, even during hit protection or with food.
  if(p.y>386&&g.area.pits&&g.health>0){
    g.health-=.5;
    if(g.link?.kind==='escort')g.link.clean=false;
    const edge=g.safe??g.start;
    g.afterimages=[];Object.assign(p,{x:edge.x,y:edge.y,vx:0,vy:0,dash:0,runHold:0,sprint:0,wake:0,prime:false,charging:false,inv:1.5,hurt:0});
    g.trail=[];g.friend=null;g.flash=.17;
    emit('pit');
    if(g.health>0)return;
  }
  if(p.y>386||g.health<=0) {g.respawn=.82;emit('fall');return;}
  if(x>max-39 && !nearest(g) && (z!==6||g.seals===3) && (z!==5||g.round===4&&!g.boss) && (z!==29||g.council?.finished) && (!guarded(z)||g.wards>=3&&(!g.guardian||g.guardian.state==='free')))emit('end');
}
