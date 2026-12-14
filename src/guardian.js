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
  {id:'vigilancia',from:18,to:23,attacks:['beam','pulse','letters']},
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

function sequence(f,phase){
  const [a,b,c]=f.attacks;
  return [[a],[b,a],[c,b,a]][phase];
}

// Hazards are planned during the warning so the arena can show them first.
function plan(name,b,g,end){
  const phase=b.phase,px=g.p.x+9,speed=1+(g.zone-b.family.from)*.04+[-.12,0,.1][g.difficulty??1];
  const left=end-604,right=end-170,clamp=x=>Math.max(left+24,Math.min(right-10,x));
  const list=[];
  const roll=(delay,look,h=34,r=20,v=250)=>list.push({kind:'roll',look,delay,x:b.x-20,y:floor,vx:-(v+28*phase)*speed,h,r,answer:'jump'});
  const shot=(delay,high,look)=>list.push({kind:'shot',look,delay,high,x:b.x-24,y:high?262:302,vx:-(300+24*phase)*speed,answer:high?'stay':'jump'});
  const drop=(delay,x,look)=>list.push({kind:'drop',look,delay,x:clamp(x),y:-30,vy:390*speed,answer:'move'});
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
    // A night search with a hand lamp: hide low, or climb above the beam.
    case 'beam':list.push({kind:'beam',look:'beam',delay:0,from:b.x-30,to:left,time:0,span:2.1/speed,answer:'duck'});break;
    // Radio calls carry along the ground.
    case 'pulse':for(let i=0;i<=phase;i++)roll(i*.7,'ring',26,22,280);break;
    // Confiscated letters thrown back down.
    case 'letters':[px,px+120,px-120].slice(0,1+phase).forEach((x,i)=>drop(i*.22,x,'letter'));break;
    // Leaflets flutter down; the spacing always leaves a gap.
    case 'flyers':{
      const n=2+phase,gap=(right-left)/n;
      for(let i=0;i<n;i++)list.push({kind:'flutter',look:'flyer',delay:i*.35,x0:left+gap*(i+.5),x:left+gap*(i+.5),y:-20,vy:125*speed,t:0,answer:'move'});
      break;
    }
    case 'megaphone':[[0],[0,1],[1,0,0]][phase].forEach((high,i)=>shot(i*.62,!!high,'wave'));break;
    // A motorcycle caravan rides through the plaza.
    case 'caravan':sweep('caravan');break;
  }
  return list;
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
  else if(b.state==='intro'||b.state==='rest'||b.state==='warn'||b.state==='attack'){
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
      b.attack=sequence(b.family,b.phase)[b.index];
      b.pending=plan(b.attack,b,g,end);
      emit('warning');
    }
    if(state==='open'){b.hits=0;emit('guardOpen');}
  }
  if(b.state==='intro'&&b.age>1.8)enter('warn');
  if(b.state==='warn'&&b.age>telegraph[difficulty]){
    b.state='attack';b.age=0;emit('thunder');
  }
  if(b.state==='attack'){
    for(const h of b.pending.filter(h=>h.delay<=b.age)){
      if(h.aim)h.x=Math.max(end-580,Math.min(end-180,px));
      if(h.kind==='roll'||h.kind==='shot')h.x=b.x-20;
      if(h.look==='rush')h.x=b.x;
      b.hazards.push(h);
    }
    b.pending=b.pending.filter(h=>h.delay>b.age);
    if(!b.pending.length&&!b.hazards.length){
      b.index++;
      if(b.index<sequence(b.family,b.phase).length)enter('warn');
      else enter('open');
    }
  }
  // Hazards update in every state so a volley always finishes cleanly.
  const grounded=p.onGround&&feet>=floor-1;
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
    if(h.kind==='drop'){
      h.y+=h.vy*dt;
      if(Math.abs(px-h.x)<22&&Math.abs(h.y-py)<28)harm(h.x);
      return h.y<floor+10;
    }
    if(h.kind==='flutter'){
      h.t+=dt;h.y+=h.vy*dt;h.x=h.x0+30*Math.sin(h.t*2.6);
      if(Math.hypot(px-h.x,py-h.y)<22)harm(h.x);
      return h.y<floor+10;
    }
    if(h.kind==='beam'){
      h.time+=dt;
      h.x=h.from+(h.to-h.from)*Math.min(1,h.time/h.span);
      const hidden=keys.has('down')&&grounded&&Math.abs(p.vx)<60;
      if(Math.abs(px-h.x)<30&&feet>floor-6&&!hidden)harm(h.x);
      return h.time<h.span;
    }
    return false;
  });
  if(rushing&&!b.hazards.includes(rushing))b.x=end-140;
  // Bumping into the leader hurts, except while staggered.
  if(b.state!=='open'&&b.state!=='down'&&Math.abs(px-b.x)<18&&feet>floor-46)harm(b.x);
  if(b.state==='open'){
    for(const a of g.shots){
      if(a.hits.has(b)||Math.abs(a.x-b.x)>a.radius+16||Math.abs(a.y-b.y)>a.radius+26)continue;
      a.hits.add(b);
      if(!a.full)a.life=0;
      b.hits+=a.full?3:a.half?2:1;b.flash=.16;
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
    move:['Sal de la franja roja','Leave the red lane'],duck:['Abajo para esconderte · o sube','Hold down to hide · or climb'],
    ledge:['¡Sube a una cornisa!','Get on a ledge!']
  };
  if(b.state==='intro')return ['Observa sus señales','Watch for the tells'][lang];
  if(b.state==='open')return ['¡Está aturdido! Dispárale','Stunned! Shoot now'][lang];
  if(b.state==='break')return ['¡Retrocede!','Pushed back!'][lang];
  if(b.state==='down')return ['¡Se rinde!','Defeated!'][lang];
  const h=b.hazards[0]||b.pending[0];
  return h?lines[h.answer][lang]:['Carga X','Charge X'][lang];
}
