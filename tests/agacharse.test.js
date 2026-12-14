import test from 'node:test';
import assert from 'node:assert/strict';
import {areas} from '../src/isla.js';
import {campaign} from '../src/siglos.js';
import {chapters} from '../src/libro.js';
import {generations} from '../src/generaciones.js';
import {create,update} from '../src/conuco.js';
import {duckFrame} from '../src/agacharse.js';

const levels=areas.concat(campaign(chapters));
function play(zone=0){
  const g=create(levels[zone],zone);
  let last=new Set();
  function hold(n,...actions){
    const held=new Set(actions),frames=new Set();
    for(let i=0;i<n;i++){
      const edge=new Set([...held].filter(k=>!last.has(k)));
      update(g,1/60,held,edge,()=>{});
      last=held;
      frames.add(duckFrame(g.p));
    }
    return [...frames];
  }
  hold(30);
  return {g,hold};
}

test('Cada protagonista baja y se levanta sin desplazar los pies',()=>{
  for(const hero of new Set(generations)){
    const {g,hold}=play(generations.indexOf(hero));
    const {x,y}=g.p;
    assert.deepEqual(hold(15,'down'),[1,2,3,4]);
    assert.deepEqual(hold(30,'down'),[4]);
    assert.deepEqual(hold(12),[3,2,1,0]);
    assert.deepEqual([g.p.x,g.p.y],[x,y]);
  }
});

test('Los pasos bajos alternan y el salto o impulso interrumpe la postura',()=>{
  for(const action of ['jump','dash']){
    const {hold}=play();
    hold(12,'down');
    assert.deepEqual(hold(24,'down','right'),[4,5,6]);
    assert.deepEqual(hold(1,action),[0]);
  }
});

test('Al agacharse el eco sale más bajo y la opción de movimiento reducido omite la transición',()=>{
  const {g,hold}=play();
  hold(1,'down','throw');
  assert.equal(duckFrame(g.p,true),4);
  hold(12,'down','throw');
  hold(1,'down');
  assert.equal(g.shots[0].y,g.p.y+29);
  hold(1);
  assert.equal(duckFrame(g.p,true),0);
  assert.equal(duckFrame(g.p),3);
});

test('Bajo el agua, abajo sigue siendo bucear',()=>{
  const {g,hold}=play(2);
  hold(150,'right');
  const y=g.p.y;
  assert.deepEqual(hold(20,'down'),[0]);
  assert.ok(g.p.swim&&g.p.y>y);
});
