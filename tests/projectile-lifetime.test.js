import test from 'node:test';
import assert from 'node:assert/strict';
import {campaign} from '../src/siglos.js';
import {chapters} from '../src/libro.js';
import {create,update} from '../src/conuco.js';

test('la esfera de un élite continúa y caduca si el jugador sale del alcance',()=>{
  const g=create(campaign(chapters)[1],7),q=g.threats.find(t=>t.elite);
  assert.ok(Math.abs(g.p.x+9-q.x)>280);
  q.orb={x:q.x,y:q.y-17,dir:-1,life:.12};
  const x=q.orb.x;
  update(g,1/60,new Set(),new Set(),()=>{});
  assert.ok(q.orb.x<x,'projectile must not freeze out of firing range');
  q.stun=.5;
  const after=q.orb.x;
  update(g,1/60,new Set(),new Set(),()=>{});
  assert.ok(q.orb.x<after,'stun does not suspend an already emitted projectile');
  for(let i=0;i<9;i++)update(g,1/60,new Set(),new Set(),()=>{});
  assert.equal(q.orb,null);
});
