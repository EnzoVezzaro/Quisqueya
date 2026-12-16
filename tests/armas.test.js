import test from 'node:test';
import assert from 'node:assert/strict';
import {areas} from '../src/isla.js';
import {create,update,readSave,serialize} from '../src/conuco.js';
import {arms,armors,armsFor,armorsFor,starter,fits,forgeArm,weaponOf,armorPoints,packArms} from '../src/equipo.js';
import {strike,absorb} from '../src/armas.js';
import {weaponRects,armorRects} from '../src/armasAtlas.js';
import {outfitRects} from '../src/atuendosAtlas.js';

const quiet=()=>{};
const resume=g=>{
  const data=JSON.stringify(serialize(g));
  return create(g.area,g.zone,readSave({getItem:()=>data}));
};
function target(g,dx,hp=3,bit=1){
  return {type:'danger',x:g.p.x+9+dx,y:g.p.y+40,offset:0,stun:0,hp,bit};
}
function swing(g,frames,keys=new Set(['strike'])){
  for(let n=0;n<frames;n++)strike(g,1/60,keys,n?new Set():keys,quiet);
}

test('Cada época tiene su arma inicial gratis y solo armas de su tiempo',()=>{
  assert.equal(weaponRects.length,arms.length);
  assert.equal(armorRects.length+outfitRects.length,armors.length);
  for(let z=0;z<30;z++){
    assert.ok(fits(arms,starter(z),z),'starter zone '+z);
    assert.deepEqual(arms[starter(z)][4],[0,0,0]);
    assert.ok(armsFor(z).includes(15)&&armsFor(z).includes(16),'fantasy in every era');
  }
  assert.deepEqual(armsFor(0).filter(i=>i<15),[0,1,2]);
  assert.ok(armsFor(23).includes(13)&&!armsFor(26).includes(13),'bazooka in 1963–78 only');
  assert.ok(armsFor(12).includes(7)&&!armsFor(5).includes(7));
  assert.ok(!armsFor(20).includes(14)&&armsFor(27).includes(14));
  assert.deepEqual(armorsFor(6),[0,1,5,6,7,8]);
  assert.deepEqual(armorsFor(7),[0,1,5,6,7,8,9,10,11]);
  assert.deepEqual(armorsFor(27),[4]);
});

test('Forjar cuesta una vez, equipar es gratis y la armadura se quita',()=>{
  const g=create(areas[0],12);
  g.gear.stock=[3,3,3];
  assert.equal(forgeArm(g,arms,7),'short');
  g.gear.stock=[20,20,20];
  assert.equal(forgeArm(g,arms,7),'ready');
  assert.deepEqual(g.gear.stock,[14,16,18]);
  assert.equal(forgeArm(g,arms,6),'ready');
  assert.equal(forgeArm(g,arms,7),'ready');
  assert.deepEqual(g.gear.stock,[14,16,18]);
  assert.equal(forgeArm(g,arms,13),'locked');
  assert.equal(forgeArm(g,armors,2),'ready');
  assert.equal(g.armor,3,'the leather coat takes three hits');
  assert.equal(forgeArm(g,armors,2),'off');
  assert.equal(g.gear.armor,-1);
  assert.equal(forgeArm(g,armors,2),'ready');
  const copy=resume(g);
  assert.equal(copy.gear.arm,7);
  assert.equal(copy.gear.armor,2);
  assert.equal(copy.armor,3);
});

test('Un arma de otra época vuelve al arma inicial; las partidas viejas reciben la suya',()=>{
  const old=packArms({},14);
  assert.equal(old.arm,6);
  assert.equal(old.armor,-1);
  const g=create(areas[0],16);
  g.gear.stock=[50,50,50];
  forgeArm(g,arms,7);
  const next=create(areas[0],17,serialize(g));
  assert.equal(next.gear.arm,6);
  assert.ok(next.gear.arms&(1<<7),'keeps the musket it owns');
  // A revisit carrying later gear still fights with the era's weapon.
  assert.equal(weaponOf({arms:1<<11|1,arm:11},2),0);
});

test('V golpea cuerpo a cuerpo, respeta la cadencia y derriba',()=>{
  const g=create(areas[0],8);
  g.p.y=210;
  const h=target(g,20,4);
  g.threats=[h];
  swing(g,1);
  assert.ok(g.swing);
  assert.equal(h.hp,2);
  swing(g,6);
  assert.equal(h.hp,2,'one hit per swing');
  swing(g,30);
  assert.ok(h.dead);
  assert.ok(h.defeatedAt!==undefined);
  assert.equal(g.cleared&1,1);
});

test('Las armas de fuego disparan; el trabuco lanza una granada; la bazuca estalla en área',()=>{
  const g=create(areas[0],18);
  g.p.y=280; // standing on the ground row at y 320
  g.gear.arms|=1<<9;g.gear.arm=9;
  // It is lobbed over the first few tiles and bursts where it lands.
  const near=target(g,160,4,1),beside=target(g,190,4,2);
  g.threats=[near,beside];
  const heard=[];
  for(let n=0;n<120;n++)strike(g,1/60,n?new Set():new Set(['strike']),n?new Set():new Set(['strike']),e=>heard.push(e));
  assert.ok(heard.includes('boom'),'the grenade bursts');
  assert.ok(near.dead&&beside.dead,'the burst reaches both');
  // It is lobbed: it rises first, then falls.
  const h=create(areas[0],18);
  h.p.y=210;h.gear.arms|=1<<9;h.gear.arm=9;h.threats=[];
  swing(h,1);
  const bomb=h.shots.find(a=>a.arm===9);
  assert.equal(bomb.kind,'bomb');
  assert.ok(bomb.vy<0);
  const vy=bomb.vy;swing(h,6,new Set());
  assert.ok(bomb.vy>vy,'gravity pulls it down');
  const r=create(areas[0],23);
  r.p.y=210;r.gear.arms|=1<<13;r.gear.arm=13;
  const a=target(r,150,5,1),b=target(r,175,5,2);
  r.threats=[a,b];
  const events=[];
  for(let n=0;n<90;n++)strike(r,1/60,n?new Set():new Set(['strike']),n?new Set():new Set(['strike']),e=>events.push(e));
  assert.ok(events.includes('rocket'));
  assert.ok(events.includes('boom'));
  assert.ok(a.dead&&b.dead,'the blast reaches both');
  assert.ok(r.quake>0);
});

test('La armadura absorbe golpes antes que los corazones y se recarga',()=>{
  const g=create(areas[0],0);
  g.gear.armors=1;g.gear.armor=0;g.armor=armorPoints(g.gear,0);
  assert.equal(g.armor,1);
  const events=[];
  assert.equal(absorb(g,e=>events.push(e)),true);
  assert.equal(g.armor,0);
  assert.equal(absorb(g,quiet),false);
  assert.deepEqual(events,['clang']);
  // In play: the hit lands on the armour, the hearts stay full.
  const h=create(areas[0],0);
  h.gear.armors=1;h.gear.armor=0;h.armor=1;
  const full=h.health;
  const danger=target(h,0,1,1<<9);
  h.points.push(danger);
  for(let n=0;n<120&&h.armor;n++)update(h,1/60,new Set(),new Set(),quiet);
  assert.equal(h.armor,0);
  assert.equal(h.health,full);
});

test('Cuchillos salen juntos y el gesto no cambia la dirección original',async()=>{
  const {fanPose}=await import('../src/cuchillos.js');
  const g=create(areas[0],0);
  g.gear.arm=16;
  g.gear.arms|=1<<16;
  g.threats=[];
  swing(g,1);
  assert.equal(g.shots.length,3);
  assert.equal(new Set(g.shots.map(a=>a.spin)).size,3);
  const s=g.swing;
  assert.ok(fanPose(0,s,5,0,false).angle<0);
  swing(g,7);
  assert.ok(fanPose(0,s,5,0,false).angle>0);
  assert.deepEqual(s.aim,[1,0]);
  swing(g,12);
  assert.equal(g.swing,null);
  assert.ok(g.armCool>0);
});

test('Las tres hojas salen de la palma en las 30 zonas y se reflejan al girar',async()=>{
  const {fanPose}=await import('../src/cuchillos.js');
  const heroes=new Set();
  for(let z=0;z<30;z++){
    const g=create(areas[0],z);
    g.gear.arm=16;
    g.gear.arms|=1<<16;
    g.threats=[];
    g.p.y=160;
    g.p.face=1;
    swing(g,1);
    const s=g.swing;
    const pose=fanPose(z,s,5,0,false);
    heroes.add(pose.hero);
    assert.deepEqual(g.shots.map(a=>a.lane),[-1,0,1]);
    for(const a of g.shots){
      assert.equal(a.offsetX+14,pose.hand[0]);
      assert.ok(Math.abs(a.offsetY-24-a.lane*4-pose.hand[1])<1e-9);
    }
    for(const [frame,duck] of [[5,0],[8,0],[18,0],[5,4]]){
      for(const reduced of [true,false])for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        const leftRight=[-1,1].map(face=>fanPose(z,{...s,face,aim:[face*Math.abs(Math.cos(a)),Math.sin(a)]},frame,duck,reduced));
        const [l,r]=leftRight;
        assert.ok(r.hand.every(Number.isFinite));
        assert.equal(l.hand[0],-r.hand[0]);
        assert.equal(l.hand[1],r.hand[1]);
      }
    }
    assert.ok(fanPose(z,{...s,age:.23},5,0,false).tuck);
  }
  assert.equal(heroes.size,15);
});

test('Cada arma de contacto mueve la mano de cada protagonista y se refleja al girar',async()=>{
  const {weaponPose,strokes,swingTime}=await import('../src/cuchillos.js');
  const {kinds}=await import('../src/equipo.js');
  const ids=kinds.flatMap((w,i)=>['melee','thrust'].includes(w.kind)?[i]:[]);
  assert.deepEqual(Object.keys(strokes).map(Number),ids);
  assert.deepEqual(Object.keys(swingTime).map(Number),ids);
  for(let zone=0;zone<30;zone++)for(const id of ids){
    const keys=strokes[id],d=swingTime[id];
    // The contact lands inside the 160 ms hit, and the stroke ends before the next one.
    assert.ok(keys[2][0]*d<.16);
    assert.ok(d<=kinds[id].cool);
    for(const [frame,duck] of [[5,0],[8,0],[18,0],[5,4]]){
      const sample=(u,face,reduced=false,dy=0)=>weaponPose(zone,
        {id,face,aim:[face,dy],duration:d,age:u*d},frame,duck,reduced);
      const start=sample(keys[1][0],1),hit=sample(keys[2][0],1);
      assert.ok(hit.hand[0]>start.hand[0]+2);
      assert.ok(Math.abs(hit.blade-(duck ? Math.min(.19,keys[2][3]) : keys[2][3]))<1e-9);
      for(const dy of [-1,0,1])for(const reduced of [true,false])for(const [u] of keys){
        const a=sample(u,1,reduced,dy),b=sample(u,-1,reduced,dy);
        assert.ok([...a.hand,a.angle,a.blade].every(Number.isFinite));
        assert.deepEqual(b.hand,[-a.hand[0],a.hand[1]]);
        if(reduced)assert.equal(a.reach,0);
      }
    }
  }
});

test('Animaciones a distancia cubren el catálogo, con recuperación y movimiento reducido',async()=>{
  const {ranged,weaponPose}=await import('../src/cuchillos.js');
  const {kinds}=await import('../src/equipo.js');
  const ids=kinds.flatMap((w,i)=>['arrow','bolt','shot','bomb','rocket'].includes(w.kind)?[i]:[]);
  assert.deepEqual(Object.keys(ranged).map(Number),ids);
  for(const id of ids){
    const [duration,peak]=ranged[id];
    assert.ok(duration<=kinds[id].cool);
    for(let z=0;z<30;z++){
      const s={id,duration,age:0,aim:[1,0],face:1};
      const start=weaponPose(z,s,5,0,false);
      s.age=duration*peak;
      const recoil=weaponPose(z,s,5,0,false);
      assert.notDeepEqual(start.hand,recoil.hand);
      for(const [frame,duck] of [[5,0],[8,0],[18,0],[5,4]]){
        const quiet=weaponPose(z,s,frame,duck,true);
        assert.equal(quiet.reach,0);
        assert.equal(quiet.blade,0);
        const mirror=weaponPose(z,{...s,face:-1,aim:[-1,0]},frame,duck,false);
        const right=weaponPose(z,s,frame,duck,false);
        assert.deepEqual(mirror.hand,[-right.hand[0],right.hand[1]]);
      }
      if(!fits(arms,id,z))continue;
      const g=create(areas[0],z);
      g.p.y=160;g.threats=[];g.gear.arm=id;g.gear.arms|=1<<id;
      swing(g,1);
      assert.equal(g.swing.duration,duration);
      assert.equal(g.shots.length,1);
      for(const a of g.shots)assert.ok([a.startX,a.startY,a.age].every(Number.isFinite));
      swing(g,Math.ceil(duration*60)+1,new Set());
      assert.equal(g.swing,null);
    }
  }
});

test('Cada arma tiene su propio movimiento',async()=>{
  const {strokes,ranged,weaponPose}=await import('../src/cuchillos.js');
  // Sample every weapon's pose through its clip; no two may trace the same path.
  const paths=Object.keys({...strokes,...ranged}).map(id=>{
    const d=ranged[id]?.[0]??.26;
    return JSON.stringify([0,.1,.2,.3,.45,.6,.8,1].map(u=>{
      const p=weaponPose(10,{id:+id,face:1,aim:[1,0],duration:d,age:u*d},5,0,false);
      return [Math.round(p.hand[0]),Math.round(p.hand[1]),Math.round(p.blade*10)];
    }));
  });
  assert.equal(new Set(paths).size,paths.length);
});

test('Nadando se puede golpear con armas de filo, pero no disparar',()=>{
  const g=create(areas[4],4,{checkpoint:true,goals:7});
  g.p.swim=true;g.p.boat=false;
  // Zone 4 offers the macana, another blade, the bow and the throwing knives.
  for(const [id,allowed] of [[0,true],[1,true],[2,false],[15,true],[16,false]]){
    g.gear.arm=id;g.gear.arms|=1<<id;g.swing=null;g.shots=[];g.armCool=0;
    swing(g,1);
    assert.equal(!!g.swing,allowed,'weapon '+id);
    assert.equal(g.shots.length>0,allowed,'shots '+id);
  }
});

test('the blast sheet plays its 19 frames once and then ends', async () => {
  const {burstFrame,blastLife}=await import('../src/armas.js');
  assert.equal(burstFrame(0),0);
  assert.equal(burstFrame(.046),1);
  assert.equal(burstFrame(blastLife-.001),18);
  assert.equal(burstFrame(blastLife),-1);
  assert.ok(Math.abs(blastLife-1.131)<1e-9);
});
