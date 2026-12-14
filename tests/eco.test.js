import test from 'node:test';
import assert from 'node:assert/strict';
import {areas} from '../src/isla.js';
import {create,update} from '../src/conuco.js';
import {pose} from '../src/eco.js';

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
  hold(18,'throw');
  assert.equal(g.bits,1);
  assert.ok(g.power<1);
  hold(30,'throw');
  assert.equal(g.power,1);
  assert.equal(g.shots.length,0);
});
