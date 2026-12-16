import {duckFrame,drop} from './agacharse.js';
import {tune} from './tuning.js';
import {packArms,perkOf} from './equipo.js';
// Fictional echoes. Only ordinary supplies enter the workshop.
export const catalog=[
  ['Pulso','Pulse',0,[2,0,0],'Carga un eco que atraviesa obstáculos.','Charge a piercing echo.'],
  ['Marea','Tide',0,[2,0,0],'Dos ondas. Disipa las olas del tributo.','Two waves. Disperses tribute surges.'],
  ['Estrella','Star',3,[4,3,1],'Abanico de tres ecos.','Three echoes in a spread.'],
  ['Repique','Chime',11,[6,4,3],'Anillo que alcanza ambos pisos.','A ring that reaches both floors.'],
  ['Frecuencia','Frequency',19,[9,6,4],'Busca el obstáculo más cercano.','Tracks the nearest obstacle.'],
  ['Relámpago','Lightning',26,[12,9,6],'Cruza la pantalla y encadena golpes.','Crosses the screen and chains hits.'],
  ['Tejido','Weave',0,[2,0,0],'Un corazón más por nivel.','One extra heart per rank.'],
  ['Brisa','Breeze',2,[3,2,0],'Recupera el impulso antes.','Shorter dash cooldown.'],
  ['Destello','Glimmer',6,[5,4,2],'Carga el pulso más rápido.','Charge your pulse faster.'],
  ['Salto doble','Double jump',8,[5,3,2],'Un segundo salto en el aire.','A second jump in midair.']
];
export const colors=['#7bfbe0','#65c9ff','#ffcf59','#ff9687','#b19dff','#fff4b7','#ff7665','#9bec87','#ffc051','#8ff0ff'];
export const chapter=z=>Math.max(1,z-4);
const clamp=(v,max)=>Math.min(max,Math.max(0,v|0));
export function pack(raw,zone) {
  const rank=catalog.map((_,i)=>clamp(raw?.rank?.[i],3));
  rank[0] ||= 1;
  const weapon=raw?.weapon|0,charm=raw?.charm|0;
  return {undertow:zone>=6||!!raw?.undertow,current:zone>6||!!raw?.current,wind:!!raw?.wind,rank,stock:[0,1,2].map(i=>clamp(raw?.stock?.[i],999)),
    weapon:weapon>=0&&weapon<6&&rank[weapon]&&zone>=catalog[weapon][2]?weapon:0,
    charm:charm>=6&&rank[charm]&&zone>=catalog[charm][2]?charm:-1,food:clamp(raw?.food,9),...packArms(raw,zone)};
}
export const price=(gear,i)=>catalog[i][3].map(n=>n*(1+gear.rank[i])+gear.rank[i]);
export const maxHP=g=>5+(g.gear.charm===6?g.gear.rank[6]:0)+(perkOf(g.gear,g.zone).hp||0);
export function craft(g,i,upgrade=false) {
  const b=g.gear,slot=i<6?'weapon':'charm',before=b.rank[i];
  if(g.zone<catalog[i][2])return 'locked';
  if(!b.rank[i]||upgrade){
    if(b.rank[i]>=3)return 'max';
    const needs=price(b,i);
    if(needs.some((n,j)=>n>b.stock[j]))return 'short';
    needs.forEach((n,j)=>b.stock[j]-=n);
    b.rank[i]++;
  }
  b[slot]=i;
  g.health=Math.min(maxHP(g),g.health+(i===6?b.rank[i]-before:0));
  return 'ready';
}
export function earn(g,material,count=1) {
  g.gear.stock[material]=Math.min(999,g.gear.stock[material]+count);
  g.drop={material,count,time:1.5};
}
// Land threats are anchored at their feet, fish at the waterline.
// Keep the two-pixel idle bob cosmetic for reduced motion.
export const targetY=h=>h.y+(h.aquatic?19:-18);

// Trace the lower edge of a descending echo across tile tops. Ledges let
// rising shots through. A horizontal shot can also hit a raised terrace.
export function terrainContact(tiles,a,oldX,oldY){
  const r=a.radius;
  if(a.y>oldY){
    const top=Math.ceil(oldY/32)*32;
    if(a.y+r>=top){
      const u=Math.max(0,(top-r-oldY)/(a.y-oldY));
      const x=oldX+(a.x-oldX)*u;
      const tile=tiles[top/32]?.[Math.floor(x/32)];
      if(tile==='#'||(tile==='='&&!a.currentGuide))return {x,y:top,side:0};
    }
  }
  // Rising shots stop under solid rock; ledges still let them through.
  if(a.y<oldY){
    const row=Math.floor((a.y-r)/32);
    if(tiles[row]?.[Math.floor(a.x/32)]==='#'&&tiles[row+1]?.[Math.floor(a.x/32)]!=='#')
      return {x:a.x,y:(row+1)*32,side:0};
  }
  const dir=Math.sign(a.vx),front=a.x+dir*r;
  const col=Math.floor(front/32),row=Math.floor(a.y/32);
  if(dir&&tiles[row]?.[col]==='#'&&tiles[row]?.[col-dir]!=='#')
    return {x:(dir>0?col:col+1)*32,y:a.y,side:dir};
}

// Arrow keys aim the release in eight directions. With none held the echo
// follows the runner's facing, and Down alone on the ground stays a low,
// level crouch shot.
export function aimOf(p,keys){
  const ax=+keys.has('right')-keys.has('left'),ay=+keys.has('down')-keys.has('up');
  if(!ax&&!ay)return [p.face,0];
  if(!ax&&ay>0&&p.onGround&&!p.swim)return [p.face,0];
  const n=Math.hypot(ax,ay);
  return [ax/n,ay/n];
}
// One hit on a land or water threat, from an echo or a weapon. A defeated
// threat drops and fades (classic action defeat, no blood) and pays out.
export function strikeThreat(g,h,damage,heavy,emit){
  h.stun=heavy?.85:.6;h.hp-=damage;
  h.impact=g.clock;h.heavy=heavy;h.knock=Math.sign(h.x+(h.offset||0)-g.p.x-9)||1;
  if(heavy)g.stop=Math.max(g.stop||0,.05);
  emit(heavy?'critical':'impact');
  if(h.hp>0)return;
  h.dead=true;h.toss=null;h.attack=null;h.bolt=null;h.aiming=false;h.defeatedAt=g.clock;g.cleared|=h.bit;
  // A caught thief drops what he took, and a little more.
  if(h.loot){earn(g,2,h.loot+1);h.loot=0;emit('recover');}
  if(h.elite){
    for(let i=0;i<3;i++)earn(g,i,3);
    emit('rare');
  }else {earn(g,(h.x/32|0)%3);emit('loot');}
}
export function echoes(g,dt,held,emit,keys=new Set()) {
  const p=g.p,b=g.gear,id=b.weapon,r=b.rank[id];
  // Residual light never participates in damage or deflections.
  g.echoEnds=(g.echoEnds||[]).filter(e=>(e.age+=dt)<.28);
  if(g.cast){
    g.cast.age+=dt;
    if(held||g.cast.age>=g.cast.duration)g.cast=null;
  }
  if(g.drop)g.drop.time-=dt;
  if(b.charm===7)p.cool=Math.max(0,p.cool-dt*.3*b.rank[7]);
  if(held){
    const before=g.power;
    g.power=Math.min(1,g.power+dt*(1/tune.charge+.15*(r-1)+(b.wind ? .3 : 0)+(b.charm===8 ? .55*b.rank[8]:0)+(perkOf(b,g.zone).charge||0)));
    if(before<.5&&g.power>=.5)emit('chargeHalf');
    if(before<1&&g.power===1)emit('charge');
  }else if(g.power>0){
    const full=g.power>=1,half=g.power>=.5;
    const [ux,uy]=aimOf(p,keys);
    g.cast={age:0,duration:full ? .36 : .28,face:p.face,power:g.power,id,aim:[ux,uy]};
    // Shots clear the leading palm immediately. Repique expands from the body.
    const speed=id===5?700:half?395:330,base=p.y+(p.swim?28:16+drop[duckFrame(p)]);
    const spawn=(vx,vy)=>{
      const n=Math.hypot(vx,vy)||1;
      // Aimed releases leave from the raised or lowered hands.
      const lift=uy?p.face*6:0,reach=uy<0?20:14;
      g.shots.push({id,x:p.x+9+(id===3?0:lift+vx/n*14),y:base+(id===3?0:vy/n*reach),life:full?1.2:.8,
        vx,vy,radius:(full?14:half?9:5)+r,damage:r+Math.floor(id/2)+(full?3:half?1:0),full,half,hits:new Set()});
    };
    spawn(ux*speed,uy*speed);
    if(id===1)spawn(-ux*speed,-uy*speed);
    // Estrella fans out across the aim: the side shots lean 150 px/s apart.
    if(id===2)for(const side of [1,-1])spawn(ux*speed-uy*150*side,uy*speed+ux*150*side);
    g.power=0;emit(full?'chargedShot':'quickShot');
  }
  g.shots=g.shots.filter(a=>{
    if(a.arm!=null)return true; // Weapon missiles move in armas.js.
    if(a.life<=0)return false;
    if(a.id===3){a.radius+=dt*260;a.life=Math.min(a.life,.55);}
    else {
      if(a.id>=4){
        let near=450;
        for(const h of g.threats){
          if(h.dead||a.hits.has(h))continue;
          const dx=h.x+(h.offset||0)-a.x,dy=targetY(h)-a.y,d=Math.hypot(dx,dy);
          if(d>=near||d<1)continue;
          near=d;
          a.vx=dx/d*(a.id===5?700:360);a.vy=dy/d*(a.id===5?700:360);
        }
      }
      const oldX=a.x,oldY=a.y;
      a.x+=a.vx*dt;a.y+=a.vy*dt;
      const contact=terrainContact(g.area.tiles,a,oldX,oldY);
      if(contact){
        g.echoEnds.push({...contact,id:a.id,radius:a.radius,age:0});
        emit('thud');
        return false;
      }
      // Low, charged shots skim the floor instead of clipping through it.
      const floor=Math.ceil(a.y/32)*32;
      const tile=g.area.tiles[floor/32]?.[Math.floor(a.x/32)];
      a.skim=!a.vy&&a.y+a.radius>=floor&&(tile==='#'||tile==='=');
      if(a.skim)a.y=floor-a.radius;
    }
    for(const h of g.threats){
      if(h.dead||a.hits.has(h)||Math.hypot(h.x+(h.offset||0)-a.x,targetY(h)-a.y)>a.radius+17)continue;
      a.hits.add(h);strikeThreat(g,h,a.damage,a.full,emit);
      if(!a.full&&a.id!==3&&a.id!==5)return false;
    }
    a.life-=dt;
    if(a.life>0)return true;
    g.echoEnds.push({id:a.id,x:a.x,y:a.y,vx:a.vx,vy:a.vy,radius:a.radius,age:0});
    return false;
  });
}
