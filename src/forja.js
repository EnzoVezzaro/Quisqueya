import {tune} from './tuning.js';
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
  ['Destello','Glimmer',6,[5,4,2],'Carga el pulso más rápido.','Charge your pulse faster.']
];
export const colors=['#7bfbe0','#65c9ff','#ffcf59','#ff9687','#b19dff','#fff4b7','#ff7665','#9bec87','#ffc051'];
export const chapter=z=>Math.max(1,z-4);
const clamp=(v,max)=>Math.min(max,Math.max(0,v|0));
export function pack(raw,zone) {
  const rank=catalog.map((_,i)=>clamp(raw?.rank?.[i],3));
  rank[0] ||= 1;
  const weapon=raw?.weapon|0,charm=raw?.charm|0;
  return {undertow:zone>=6||!!raw?.undertow,current:zone>6||!!raw?.current,wind:!!raw?.wind,rank,stock:[0,1,2].map(i=>clamp(raw?.stock?.[i],999)),
    weapon:weapon>=0&&weapon<6&&rank[weapon]&&zone>=catalog[weapon][2]?weapon:0,
    charm:charm>=6&&rank[charm]&&zone>=catalog[charm][2]?charm:-1,food:clamp(raw?.food,9)};
}
export const price=(gear,i)=>catalog[i][3].map(n=>n*(1+gear.rank[i])+gear.rank[i]);
export const maxHP=g=>5+(g.gear.charm===6?g.gear.rank[6]:0);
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
export function echoes(g,dt,held,emit) {
  const p=g.p,b=g.gear,id=b.weapon,r=b.rank[id];
  if(g.cast){
    g.cast.age+=dt;
    if(held||g.cast.age>=g.cast.duration)g.cast=null;
  }
  if(g.drop)g.drop.time-=dt;
  if(b.charm===7)p.cool=Math.max(0,p.cool-dt*.3*b.rank[7]);
  if(held){
    const before=g.power;
    g.power=Math.min(1,g.power+dt*(1/tune.charge+.15*(r-1)+(b.wind ? .3 : 0)+(b.charm===8 ? .55*b.rank[8]:0)));
    if(before<.5&&g.power>=.5)emit('chargeHalf');
    if(before<1&&g.power===1)emit('charge');
  }else if(g.power>0){
    const full=g.power>=1,half=g.power>=.5;
    g.cast={age:0,duration:full ? .36 : .28,face:p.face,power:g.power,id};
    // Shots clear the leading palm immediately. Repique expands from the body.
    const spawn=(dir,dy=0)=>g.shots.push({id,x:p.x+9+(id===3?0:dir*14),y:p.y+(p.swim?28:16),life:full?1.2:.8,
      vx:dir*(id===5?700:half?395:330),vy:dy,radius:(full?14:half?9:5)+r,damage:r+Math.floor(id/2)+(full?3:half?1:0),full,half,hits:new Set()});
    spawn(p.face);
    if(id===1)spawn(-p.face);
    if(id===2){spawn(p.face,150);spawn(p.face,-150);}
    g.power=0;emit(full?'chargedShot':'quickShot');
  }
  g.shots=g.shots.filter(a=>{
    if(a.id===3){a.radius+=dt*260;a.life=Math.min(a.life,.55);}
    else {
      if(a.id>=4){
        let near=450;
        for(const h of g.threats){
          if(h.dead||a.hits.has(h))continue;
          const dx=h.x+(h.offset||0)-a.x,dy=h.y-18-a.y,d=Math.hypot(dx,dy);
          if(d>=near||d<1)continue;
          near=d;
          a.vx=dx/d*(a.id===5?700:360);a.vy=dy/d*(a.id===5?700:360);
        }
      }
      a.x+=a.vx*dt;a.y+=a.vy*dt;
    }
    for(const h of g.threats){
      if(h.dead||a.hits.has(h)||Math.hypot(h.x+(h.offset||0)-a.x,h.y-18-a.y)>a.radius+17)continue;
      a.hits.add(h);h.stun=a.full?.85:.6;h.hp-=a.damage;
      h.impact=g.clock;h.heavy=a.full;
      if(a.full)g.stop=Math.max(g.stop||0,.05);
      emit(a.full?'critical':'impact');
      if(h.hp<=0){
        h.dead=true;h.toss=null;h.defeatedAt=g.clock;g.cleared|=h.bit;
        if(h.elite){
          for(let i=0;i<3;i++)earn(g,i,3);
          emit('rare');
        }else {earn(g,(h.x/32|0)%3);emit('loot');}
      }
      if(!a.full&&a.id!==3&&a.id!==5)return false;
    }
    return (a.life-=dt)>0;
  });
}
