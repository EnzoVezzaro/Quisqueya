import {earn,maxHP} from './forja.js';
import {leadRole} from './pasos.js';

// Chapters III to XXIV close with the leader of the chapter's own cast: a
// fictional composite of a period role (overseer, customs inspector, patrol
// chief, informer, political fixer). Never a real person, and never a whole
// people, nation or religion as the enemy. Every prop is a period object.
// The documented outcome stays in libro.js and the chapter epilogue.
//
// Phase 1 teaches one attack, phase 2 combines it with a second attack and
// phase 3 adds a twist. Every hazard carries the answer the HUD shows:
// jump, duck, stay on the ground, move out of the lane or take a ledge.
export const families=[
  {id:'colonia',from:7,to:11,attacks:['barrels','bales','rush']},
  {id:'montonera',from:12,to:17,attacks:['volley','mortar','rush']},
  {id:'vigilancia',from:18,to:23,attacks:['hat','stomp','letters']},
  {id:'campana',from:24,to:28,attacks:['flyers','megaphone','caravan']}
];
const titles={
  tribute:['El cobrador mayor','The chief collector'],
  overseer:['El mayoral','The overseer'],
  customs:['El inspector de aduana','The customs inspector'],
  rider:['El jefe de la montonera','The militia boss'],
  patrol:['El jefe de patrulla','The patrol chief'],
  agent:['El jefe de los calieses','The chief informer'],
  broker:['El operador político','The political fixer'],
  streamer:['El influencer','The influencer']
};
// One epithet per chapter ties the role to the period's conflict.
const epithets={
  7:['de la encomienda','of the encomienda'],8:['del ingenio','of the sugar works'],
  9:['de las devastaciones','of the removals'],10:['de la frontera','of the border'],
  11:['de las dos colonias','of two colonies'],12:['del viejo orden','of the old order'],
  13:['de los tratados','of treaties'],14:['de la bandera breve','of the brief flag'],
  15:['de las murallas','of the walls'],16:['de los caudillos','of strongmen'],
  17:['de la anexión','of annexation'],18:['de la deuda','of debt'],
  19:['de la ocupación','of occupation'],20:['del ascenso','of the rise'],
  21:['de la Era','of the Trujillo Era'],22:['del miedo','of fear'],
  23:['del toque de queda','of curfew'],24:['de los doce años','of the twelve years'],
  25:['de los favores','of favors'],26:['de las obras','of public works'],
  27:['de la impunidad','of impunity'],28:['de los algoritmos','of algorithms']
};
export const guarded=z=>z>=7&&z<=28;
export const familyOf=z=>families.find(f=>z>=f.from&&z<=f.to);
export const guardianRole=z=>leadRole(z);
export function guardianName(z,lang){
  return titles[leadRole(z)][lang]+' '+epithets[z][lang];
}
export const arenaStart=end=>({x:end-560,y:280});
// Arena ledges, in tiles from the right edge of the map.
export const arenaLedges=[[17,4],[11,3]];
const telegraph=[1.1,.86,.68];
const openTime=[5.4,3.9,2.9];
export const needed=[3,4,6];
const floor=320;
// The leader paces this stretch between attacks.
const post=end=>[end-250,end-140];

// Each leader also has a move of their own role, saved for the last defense.
export const signatures={tribute:'coins',overseer:'whip',customs:'seal',rider:'lances',
  patrol:'baton',agent:'revolver',broker:'cash',streamer:'ring'};
export function sequence(f,phase,role){
  const [a,b,c]=f.attacks;
  return [[a],[b,a],[signatures[role],c,a]][phase];
}

// Hazards are planned during the warning so the arena can show them first.
function plan(name,b,g,end){
  const phase=b.phase,px=g.p.x+9,speed=1+(g.zone-b.family.from)*.04+[-.12,0,.1][g.difficulty??1];
  const left=end-604,right=end-170,clamp=x=>Math.max(left+24,Math.min(right-10,x));
  const list=[];
  const roll=(delay,look,h=34,r=20,v=250)=>list.push({kind:'roll',look,delay,x:b.x-20,y:floor,vx:-(v+28*phase)*speed,h,r,answer:'jump'});
  const shot=(delay,high,look)=>list.push({kind:'shot',look,delay,high,x:b.x-24,y:high?262:302,vx:-(300+24*phase)*speed,answer:high?'stay':'jump'});
  const drop=(delay,x,look)=>list.push({kind:'drop',look,delay,x:settle(g,clamp(x),look),y:-30,vy:390*speed,answer:'move'});
  const sweep=(look,delay=0)=>list.push({kind:'sweep',look,delay,x:look==='caravan'?end+40:b.x,y:floor,
    vx:-(look==='caravan'?380:340)*speed,back:look==='rush',h:48,r:20,answer:'ledge'});
  switch(name){
    // Barrels of molasses, the product of the sugar works, roll down the yard.
    case 'barrels':for(let i=0;i<=phase;i++)roll(i*.62,'barrel');break;
    // Cane bales tossed into marked lanes.
    case 'bales':[px,px-104,px+104,px-208].slice(0,2+phase).forEach((x,i)=>drop(i*.16,x,'bale'));break;
    // The leader charges across the yard and back.
    case 'rush':sweep('rush');break;
    // Musket fire: low shots to jump, high shots to stay under.
    case 'volley':[[0,0],[0,1,0],[1,0,1,0]][phase].forEach((high,i)=>shot(i*.58,!!high,'ball'));break;
    // Cannonballs aimed where the player stands.
    case 'mortar':for(let i=0;i<2+phase;i++)list.push({kind:'drop',look:'ball',delay:i*.55,aim:true,y:-30,vy:420*speed,answer:'move'});break;
    case 'hat':{
      const x=b.x-25,lowCast=phase===2;
      list.push({kind:'hat',look:'hat',delay:0,x,y:lowCast?311:286,from:x,to:left-22,
        time:0,span:1.34/(speed+.09*phase),lowCast,lowCatch:phase===1,answer:lowCast?'jump':'duck'});
      break;
    }
    case 'stomp':
      for(let i=0;i<=phase;i++)roll(i*1.02,'dust',22,15,260);
      break;
    // Confiscated letters thrown back down.
    case 'letters':[px,px+120,px-120].slice(0,1+phase).forEach((x,i)=>drop(.32+i*.22,x,'letter'));break;
    // Leaflets flutter down; the spacing always leaves a gap.
    case 'flyers':{
      const n=2+phase,gap=(right-left)/n;
      for(let i=0;i<n;i++)list.push({kind:'flutter',look:'flyer',delay:i*.35,x0:left+gap*(i+.5),x:left+gap*(i+.5),y:-20,vy:125*speed,t:0,answer:'move'});
      break;
    }
    case 'megaphone':[[0],[0,1],[1,0,0]][phase].forEach((high,i)=>shot(i*.62,!!high,'wave'));break;
    // A motorcycle caravan rides through the plaza.
    case 'caravan':sweep('caravan');break;
    // Signature moves, one per period role.
    // The collector's tribute in gold rains into marked lanes.
    case 'coins':[px,px-96,px+96,px-192].slice(0,3).forEach((x,i)=>drop(i*.2,x,'coin'));break;
    // The overseer's whip cracks low along the yard, twice.
    case 'whip':for(let i=0;i<2;i++)roll(i*.7+.12,'crack',16,14,430);break;
    // The inspector's wax seal stamps down where the player stands.
    case 'seal':for(let i=0;i<2;i++)list.push({kind:'drop',look:'seal',delay:i*.7,aim:true,y:-30,vy:460*speed,answer:'move'});break;
    // The militia boss's riders hurl lances from the hill.
    case 'lances':[px,px+110,px-110].forEach((x,i)=>drop(.1+i*.25,x,'lance'));break;
    // The patrol chief's baton skids across the floor.
    case 'baton':for(let i=0;i<2;i++)roll(i*.55,'baton',20,12,360);break;
    // The informer's revolver: low, high, low.
    case 'revolver':[0,1,0].forEach((high,i)=>shot(i*.42,!!high,'bullet'));break;
    // The fixer showers banknotes; the spacing always leaves a gap.
    case 'cash':{
      const n=3,gap=(right-left)/n;
      for(let i=0;i<n;i++)list.push({kind:'flutter',look:'cash',delay:i*.3,x0:left+gap*(i+.5),x:left+gap*(i+.5),y:-20,vy:140*speed,t:0,answer:'move'});
      break;
    }
    // The influencer's ring light rolls a wave of glare along the plaza.
    case 'ring':for(let i=0;i<2;i++)roll(i*.6,'ring',14,16,380);break;
  }
  return list;
}

// Where a falling prop comes to rest: the planks of an arena ledge under it,
// or the yard. Thin ledges catch what falls on them, so they also shelter.
export function restY(g,x){
  const row=g.area?.tiles?.[8];
  return row&&row[Math.floor(x/32)]==='='?256:floor;
}
// Half the width of each prop, for keeping it whole on a ledge or off it.
const half={bale:17,coin:10,letter:15,ball:11,seal:14,lance:6};
// A prop aimed at a ledge's end would balance on the corner. Move its lane
// just past the end, so it lands wholly on the planks or wholly beside them.
export function settle(g,x,look){
  const row=g.area?.tiles?.[8],w=half[look]??0;
  if(!row||!w)return x;
  const c=Math.floor(x/32);
  for(const edge of [c*32,(c+1)*32]){
    const left=row[edge/32-1]==='=',right=row[edge/32]==='=';
    if(left===right||Math.abs(x-edge)>=w)continue;
    // Keep the side the aim was already on.
    return x<edge?edge-w:edge+w;
  }
  return x;
}
// Distance from each prop's drawing anchor to the point that touches the
// ground (guardianArt.js). The lance's iron tip goes 5 px into the soil.
export const sole={bale:10,coin:6,letter:14,ball:11,seal:13,lance:19,flyer:26,cash:5};
// How long a prop stays where it landed before it is cleared away.
export const linger={bale:.3,coin:.35,letter:.5,ball:.7,seal:.6,lance:.75,flyer:.9,cash:.9};
const thud={bale:'thud',coin:'clink',letter:'paper',ball:'thud',seal:'clink',lance:'clink'};
// Drops accelerate under gravity but keep the old arrival time at the yard,
// so the warning still matches the moment of impact. A cannonball bounces
// once. Nothing hurts after its first contact with the ground.
function fall(h,g,dt,px,py,harm,emit){
  if(h.impact!=null)h.impact+=dt;
  if(h.landed!=null)return (h.landed+=dt)<linger[h.look];
  if(h.gravity==null){
    const distance=floor-sole[h.look]-h.y,time=distance/h.vy;
    h.vy*=.4;h.gravity=2*(distance-h.vy*time)/(time*time);
    h.ground=restY(g,h.x);
  }
  h.vy+=h.gravity*dt;h.y+=h.vy*dt;
  const rest=h.ground-sole[h.look];
  if(h.y>=rest){
    h.y=rest;
    if(!h.spent){h.impact=0;emit(thud[h.look]);g.quake=Math.max(g.quake||0,h.look==='ball'?.12:0);}
    h.spent=true;
    if(h.look==='ball'&&!h.bounced){h.bounced=true;h.vy=-Math.min(150,h.vy*.22);return true;}
    h.vy=0;h.landed=0;
    return true;
  }
  if(!h.spent&&Math.abs(px-h.x)<22&&Math.abs(h.y-py)<28)harm(h.x);
  return true;
}

// A full echo trades the stored charge for an early opening and one free hit.
// The hat only changes height outside the playable strip, with a warning beat.
function flyHat(h,b,g,dt,emit,harm,keys){
  if(h.deflected){
    h.deflected+=dt;
    const u=Math.min(1,h.deflected/h.travelTime);
    h.x=h.contactX+(b.x-h.contactX)*u;
    h.y=h.contactY+(b.y-h.contactY)*u-24*Math.sin(Math.PI*u);
    if(u<1)return true;
    b.countered=true;b.flash=.16;g.stop=.07;emit('bossHit');
    return false;
  }
  h.time+=dt;
  const turn=h.time-h.span,wait=h.lowCast||h.lowCatch ? .62 : .32;
  if(turn>=0&&!h.returning){
    h.returning=true;
    h.answer=h.lowCatch?'jump':'duck';
    emit('hatTurn');
  }
  const u=h.returning?1-Math.max(0,turn-wait)/h.span:h.time/h.span;
  // Ease into the turn and float visibly just outside the player's reach.
  const edge=(1-u)/.15;
  const travel=u>.85?1-.15*edge*edge*(2-edge):u;
  const arc=Math.max(0,Math.min(1,turn/wait));
  h.x=h.from+(h.to-h.from)*travel;
  h.y=286+25*(h.lowCast?1-arc:h.lowCatch?arc:0)-6*Math.sin(Math.PI*arc);
  if(u<=0)return false;
  const counter=g.shots.find(a=>a.full&&a.life>0&&Math.hypot(a.x-h.x,a.y-h.y)<a.radius+10);
  if(counter){
    counter.life=0;
    h.contactX=h.x;h.contactY=h.y;
    h.travelTime=Math.max(.16,(b.x-h.x)/840);
    h.deflected=dt;g.stop=.06;emit('reflect');
    return true;
  }
  const p=g.p,feet=p.y+40,duck=p.onGround&&keys.has('down');
  if(Math.abs(p.x+9-h.x)<21&&feet>h.y-4&&p.y+(duck?13:0)<h.y+5)harm(h.x);
  return true;
}

export function guardianStep(g,dt,emit,harm,keys){
  const end=g.area.cols*32,p=g.p,difficulty=g.difficulty??1;
  if(!g.guardian){
    g.start=arenaStart(end);
    g.guardian={family:familyOf(g.zone),role:leadRole(g.zone),phase:g.wards,state:'intro',age:0,index:0,cycle:0,
      hits:0,flash:0,hazards:[],pending:[],x:end-140,y:floor-24,face:-1,stride:0,dir:-1};
    emit('guardian');
  }
  const b=g.guardian;
  if(b.state==='free')return;
  b.age+=dt;b.flash=Math.max(0,b.flash-dt);
  p.x=Math.max(end-604,Math.min(end-170,p.x));
  const px=p.x+9,py=p.y+20,feet=p.y+40;
  const before=b.x;
  const rushing=b.hazards.find(h=>h.look==='rush');
  if(rushing)b.x=rushing.x;
  else if(b.family.id==='vigilancia'){
    // Retreat to a fixed throwing mark. Both feet plant before the wind-up.
    if(b.state==='intro')b.x=end-140-54*Math.sin(Math.PI*Math.min(1,b.age/1.8));
  }else if(b.state==='intro'||b.state==='rest'||(b.family.id!=='colonia'&&(b.state==='warn'||b.state==='attack'))){
    // Pace the post, always ending each step facing the player.
    const [a,z]=post(end);
    b.x+=b.dir*55*dt;
    if(b.x<a){b.x=a;b.dir=1;}
    if(b.x>z){b.x=z;b.dir=-1;}
  }
  b.stride+=Math.abs(b.x-before);
  b.face=rushing?Math.sign(rushing.vx):-1;
  b.y=floor-24;
  function enter(state){
    b.state=state;b.age=0;
    if(state==='warn'){
      b.countered=false;
      b.windup=telegraph[difficulty];
      b.attack=sequence(b.family,b.phase,b.role)[b.index];
      b.pending=plan(b.attack,b,g,end);
      emit('warning');
    }
    if(state==='open'){b.hits=b.countered?1:0;emit('guardOpen');}
  }
  if(b.state==='intro'&&b.age>1.8)enter('warn');
  if(b.state==='warn'&&b.age>telegraph[difficulty]){
    b.state='attack';b.age=0;
    if(b.attack==='letters')emit('paper');
    else if(b.family.id!=='vigilancia')emit('thunder');
  }
  if(b.state==='attack'){
    for(const h of b.pending.filter(h=>h.delay<=b.age)){
      if(h.look==='dust'){b.stompAt=b.age;emit('guardStomp');}
      if(h.look==='hat')emit('hatCast');
      if(h.look==='crack')emit('lash');
      if(h.look==='letter')emit('paper');
      if(h.aim)h.x=settle(g,Math.max(end-580,Math.min(end-180,px)),h.look);
      if(h.kind==='roll'||h.kind==='shot')h.x=b.x-20;
      if(h.look==='rush')h.x=b.x;
      b.hazards.push(h);
    }
    b.pending=b.pending.filter(h=>h.delay>b.age);
    if(!b.pending.length&&!b.hazards.length){
      b.index++;
      if(b.index<sequence(b.family,b.phase,b.role).length)enter('warn');
      else enter('open');
    }
  }
  // Hazards update in every state so a volley always finishes cleanly.
  b.hazards=b.hazards.filter(h=>{
    if(h.kind==='roll'||h.kind==='sweep'||h.kind==='shot'){
      h.x+=h.vx*dt;
      if(h.kind==='shot'){
        if(Math.abs(px-h.x)<16&&Math.abs(py-h.y)<24)harm(h.x);
      }else if(Math.abs(px-h.x)<h.r+9&&feet>floor-h.h)harm(h.x);
      // A charge turns at the far wall and runs back to its post.
      if(h.back&&h.vx<0&&h.x<end-585)h.vx=-h.vx;
      if(h.back&&h.vx>0)return h.x<end-140;
      return h.x>end-660;
    }
    if(h.kind==='drop')return fall(h,g,dt,px,py,harm,emit);
    if(h.kind==='flutter'){
      if(h.landed!=null)return (h.landed+=dt)<linger[h.look];
      const above=h.y+sole[h.look];
      h.t+=dt;h.y+=h.vy*dt;h.x=h.x0+30*Math.sin(h.t*2.6);
      // A sheet drifting over a ledge settles on it; one already below glides under.
      const ledge=restY(g,h.x);
      h.ground=above<=ledge?ledge:floor;
      if(h.y+sole[h.look]>=h.ground){h.y=h.ground-sole[h.look];h.landed=0;emit('paper');return true;}
      if(Math.hypot(px-h.x,py-h.y)<22)harm(h.x);
      return true;
    }
    if(h.kind==='hat')return flyHat(h,b,g,dt,emit,harm,keys);
    return false;
  });
  if(rushing&&!b.hazards.includes(rushing))b.x=end-140;
  // Bumping into the leader hurts, except while staggered.
  if(b.state!=='open'&&b.state!=='down'&&Math.abs(px-b.x)<18&&feet>floor-46)harm(b.x);
  // Outside the opening, hits glance off with a spark: wait for the stun.
  if(b.state!=='open'&&b.state!=='down'&&b.state!=='break'){
    for(const a of g.shots){
      if(a.hits.has(b)||Math.abs(a.x-b.x)>a.radius+16||Math.abs(a.y-b.y)>a.radius+26)continue;
      a.hits.add(b);
      if(!a.full)a.life=0;
      b.glance={x:a.x,y:a.y,age:0};
      emit('clink');
    }
  }
  if(b.glance&&(b.glance.age+=dt)>.25)b.glance=null;
  b.knock=Math.max(0,(b.knock||0)-dt);
  if(b.state==='open'){
    for(const a of g.shots){
      if(a.hits.has(b)||Math.abs(a.x-b.x)>a.radius+16||Math.abs(a.y-b.y)>a.radius+26)continue;
      a.hits.add(b);
      if(!a.full)a.life=0;
      b.hits+=a.full?3:a.half?2:1;b.flash=.16;b.knock=.18;
      g.stop=a.full?.07:.035;
      emit(a.full?'critical':'bossHit');
      if(b.hits>=needed[difficulty]){
        g.wards++;b.phase++;
        g.stop=.16;g.quake=.3;
        g.health=Math.min(maxHP(g),g.health+1);
        enter(g.wards>=3?'down':'break');
        emit(g.wards>=3?'guardianDown':'ward');
        return;
      }
    }
    if(b.age>openTime[difficulty]){enter('rest');}
  }
  if(b.state==='rest'&&b.age>.7){b.index=0;b.cycle++;enter('warn');}
  if(b.state==='break'&&b.age>1.3){b.index=0;b.cycle=0;b.hazards=[];enter('warn');}
  if(b.state==='down'&&b.age>1.9){
    b.state='free';b.hazards=[];
    for(let i=0;i<3;i++)earn(g,i,3);
    g.health=maxHP(g);
    emit('guardianFree');
  }
}

export function guardianHint(g,lang){
  const b=g.guardian;
  const lines={
    jump:['¡Salta!','Jump!'],stay:['Quédate en el suelo','Stay on the ground'],
    move:['Sal de la franja roja','Leave the red lane'],
    ledge:['¡Sube a una cornisa!','Get on a ledge!']
  };
  if(b.state==='intro')return ['Observa sus señales','Watch for the tells'][lang];
  if(b.state==='open')return b.countered?['¡Desvío! · Sigue atacando','Deflected! · Keep attacking'][lang]:['¡Está aturdido! Dispárale','Stunned! Shoot now'][lang];
  if(b.state==='break')return ['¡Retrocede!','Pushed back!'][lang];
  if(b.state==='down')return ['¡Se rinde!','Defeated!'][lang];
  const h=b.hazards[0]||b.pending[0];
  if(h?.kind==='hat'){
    if(h.deflected)return ['¡Desvío!','Deflected!'][lang];
    if(h.answer==='jump')return h.returning?['¡Vuelve bajo! · Salta','Low return! · Jump'][lang]
      :['¡Rasante! · Salta cuando se acerque','Low throw! · Jump as it nears'][lang];
    if(h.returning&&h.lowCast)return ['¡Vuelve alto! · Agáchate','High return! · Duck'][lang];
    return ['Agáchate o desvía con un eco cargado','Duck or deflect with a charged echo'][lang];
  }
  return h?lines[h.answer][lang]:['Carga X','Charge X'][lang];
}
