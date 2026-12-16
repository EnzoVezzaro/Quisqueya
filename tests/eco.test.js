import test from 'node:test';
import assert from 'node:assert/strict';
import {areas} from '../src/isla.js';
import {create,update} from '../src/conuco.js';
import {pose} from '../src/eco.js';
import {echoes} from '../src/forja.js';

function play(){
  const g=create(areas[0]),events=[];
  let last=new Set();
  const hold=(frames,...actions)=>{
    const keys=new Set(actions);
    for(let i=0;i<frames;i++){
      const edge=new Set([...keys].filter(k=>!last.has(k)));
      update(g,1/60,keys,edge,event=>events.push(event));
      last=keys;
    }
  };
  hold(2);
  return {g,events,hold};
}

test('El eco agotado se apaga sin seguir haciendo daño',()=>{
  const {g,hold}=play();
  hold(1,'throw');hold(49);
  assert.equal(g.shots.length,0);
  const [glow]=g.echoEnds;
  assert.ok(glow&&glow.side===undefined);
  const target={x:glow.x,y:glow.y+18,hp:3};
  g.threats=[target];
  hold(18);
  assert.equal(target.hp,3);
  assert.equal(g.echoEnds.length,0);
});

test('Estrella solo pierde el eco que toca el suelo o la cornisa desde arriba',()=>{
  for(const [x,y,floor] of [[71,280,320],[380,216,256]]){
    const g=create(areas[0]),events=[];
    Object.assign(g.p,{x,y});
    g.gear.weapon=2;g.gear.rank[2]=1;
    for(let i=0;i<14;i++)echoes(g,1/60,i===0,e=>events.push(e));
    assert.deepEqual(g.shots.map(a=>a.vy),[0,-150]);
    assert.equal(g.echoEnds.length,1);
    assert.equal(g.echoEnds[0].y,floor);
    assert.equal(events.filter(e=>e==='thud').length,1);
  }
});

test('El suelo bloquea el guiado aunque el objetivo esté debajo',()=>{
  const g=create(areas[0]);
  g.gear.weapon=4;g.gear.rank[4]=1;
  g.threats=[{x:190,y:379,hp:3}];
  for(let i=0;i<16;i++)echoes(g,1/60,i===0,()=>{});
  assert.equal(g.shots.length,0);
  assert.equal(g.echoEnds[0].y,320);
  assert.equal(g.threats[0].hp,3);
});

test('X breve muestra la extensión de brazos y luego vuelve al reposo',()=>{
  const {g,events,hold}=play();
  hold(1,'throw');
  assert.equal(pose(g),0);
  hold(1);
  assert.equal(pose(g),4);
  assert.equal(g.shots.length,1);
  assert.equal(g.shots[0].full,false);
  hold(5);
  assert.equal(pose(g),5);
  hold(9);
  assert.equal(pose(g),6);
  hold(8);
  assert.equal(pose(g),-1);
  assert.equal(events.filter(e=>e==='quickShot').length,1);
});

test('La carga completa conserva la dirección al soltar y se puede interrumpir con otra carga',()=>{
  const {g,events,hold}=play();
  hold(8,'left','throw');
  hold(75,'throw');
  assert.equal(g.power,1);
  assert.ok([2,3].includes(pose(g)));
  assert.equal(g.shots.length,0);
  hold(1);
  assert.equal(g.cast.face,-1);
  assert.ok(g.shots[0].x<g.p.x && g.shots[0].vx<0);
  hold(3,'right');
  assert.equal(g.cast.face,-1);
  hold(1,'throw');
  assert.equal(g.cast,null);
  assert.ok(g.power>0 && g.power<1);
  assert.equal(events.filter(e=>e==='charge').length,1);
  assert.equal(events.filter(e=>e==='chargedShot').length,1);
});

test('La zancada y el salto tienen poses propias sin alterar el recorrido',()=>{
  const {g,hold}=play();
  hold(25,'right','throw');
  assert.ok(pose(g)>=9 && pose(g)<=16);
  hold(3,'right');
  assert.ok(pose(g)>=17 && pose(g)<=24);
  hold(10,'right','jump','throw');
  assert.equal(pose(g),7);
  hold(4,'right','jump');
  assert.equal(pose(g),8);
  const control=play();
  control.hold(28,'right');
  control.hold(14,'right','jump');
  assert.deepEqual([g.p.x,g.p.y],[control.g.p.x,control.g.p.y]);
});

test('El brillo de la siembra progresa con el objetivo mientras sigue cargándose el eco',()=>{
  const {g,hold}=play();
  hold(98,'right');
  hold(12,'throw');
  const q=g.goals[0];
  assert.ok(q.charge>0&&q.charge<q.duration);
  assert.equal(g.bits,0);
  hold(22,'throw'); // holding only X she plants in 0.55 s (siembra.js)
  assert.equal(g.bits,1);
  assert.ok(g.power<1);
  hold(30,'throw');
  assert.equal(g.power,1);
  assert.equal(g.shots.length,0);
});
