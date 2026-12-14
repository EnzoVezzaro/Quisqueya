import test from 'node:test';
import assert from 'node:assert/strict';
import {campaign,linkTick,beginLink,interact} from '../src/siglos.js';
import {create} from '../src/conuco.js';
import {chapters} from '../src/libro.js';

const areas=campaign(chapters);
for(let z=19;z<=25;z++)test('Entrega al paso, miradas y refugio · '+z,()=>{
  const g=create(areas[z-6],z),q=g.threats[0];
  assert.ok(interact(g,g.goals[0],new Set(),1/60,true));
  assert.equal(interact(g,g.goals[1],new Set(),1/60,true),false);
  g.p.x=q.x-90;g.p.y=280;g.p.onGround=true;
  function cross(dir,key){
    beginLink(g);q.facing=dir;
    for(let i=0;i<50;i++)linkTick(g,new Set([key]),1/60);
    return g.link.clean;
  }
  assert.ok(cross(1));
  assert.ok(cross(-1,'down'));
  assert.ok(!cross(-1));
  g.bits=1;
  assert.ok(interact(g,g.goals[1],new Set(),1/60,true));
});
