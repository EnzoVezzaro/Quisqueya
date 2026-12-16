import test from 'node:test';
import assert from 'node:assert/strict';
import {areas} from '../src/isla.js';
import {create,update} from '../src/conuco.js';
import {runKeys} from './recorrido.js';

test('Batey · otro salto al rebotar da altura una sola vez',()=>{
  const g=create(areas[1],1);
  let previous=new Set();
  const tick=keys=>{
    update(g,1/60,keys,new Set([...keys].filter(key=>!previous.has(key))),()=>{});
    previous=keys;
  };
  for(const keys of runKeys(1,g)){
    tick(keys);
    if(g.struck)break;
  }
  assert.ok(g.struck);
  const score=g.bits;
  assert.equal(g.p.vy,-510);
  tick(new Set());
  tick(new Set(['jump']));
  assert.ok(g.p.vy < -510);
  const impulse=g.p.vy;
  tick(new Set());
  tick(new Set(['jump']));
  assert.ok(g.p.vy>impulse);
  assert.equal(g.bits,score);
});
