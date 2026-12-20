import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create,update,serialize} from '../src/conuco.js';
import {blazeTarget,surfaceUnder} from '../src/quema.js';

const area=campaign(chapters)[3]; // Chapter V, zone 9
const fresh=data=>{
  const g=create(area,9,data);
  for(const q of g.threats)q.dead=true;
  return g;
};
const run=(g,seconds,keys=[])=>{
  const events=[];
  for(let i=0;i<seconds*60;i++)update(g,1/60,new Set(keys),new Set(),e=>events.push(e));
  return events;
};

test('La quema solo empieza al guiar al primer vecino y nunca alcanza la meta activa',()=>{
  const g=fresh();
  run(g,2);
  assert.equal(g.blaze.lit,0);
  g.bits=1;
  const events=run(g,12);
  assert.ok(events.includes('blaze'));
  const target=blazeTarget(g);
  assert.equal(target,g.goals[0].x-220);
  assert.ok(target<g.goals[1].x-600,'la siguiente familia queda lejos del fuego');
  assert.ok(g.start.x>target+100,'el campamento queda delante del fuego');
});

test('Caminar siempre deja atrás el fuego; quedarse cerca atrae brasas con aviso',()=>{
  const g=fresh({goals:1});
  // In the open, with nothing overhead between the player and the sky.
  let open=blazeTarget(g)+150;
  while(surfaceUnder(g.area,open+9)!==320)open-=8;
  Object.assign(g.p,{x:open,y:280});
  g.blaze=undefined;
  const lingering=run(g,8);
  assert.ok(lingering.includes('ember'));
  assert.ok(g.health<5,'quedarse junto a la quema cuesta');
  // Embers land on the first plank they meet, so a roof shelters.
  const roofed=fresh({goals:1});
  Object.assign(roofed.p,{x:blazeTarget(roofed)+150,y:280});
  assert.equal(surfaceUnder(roofed.area,roofed.p.x+9),192,'a plank overhead');
  run(roofed,8);
  assert.equal(roofed.health,5,'un tablón encima protege de las brasas');
  const walker=fresh({goals:1});
  Object.assign(walker.p,{x:blazeTarget(walker)+150,y:280});
  const seen=[];
  for(let i=0;i<3*60;i++)update(walker,1/60,new Set(['right']),new Set(),e=>seen.push(e));
  assert.ok(walker.p.x-walker.blaze.x>380,'deja la quema fuera de alcance');
  assert.ok(!seen.includes('ember'),'quien sigue caminando no recibe brasas');
});

test('El fuego es un muro: no se cruza hacia atrás',()=>{
  const g=fresh({goals:1});
  run(g,.1);
  Object.assign(g.p,{x:g.blaze.x+60,y:280});
  run(g,2,['left']);
  assert.ok(g.p.x+9>=g.blaze.x,'no atraviesa la quema');
});

test('Una partida guardada vuelve con el fuego en su línea y el jugador delante',()=>{
  const g=fresh({goals:7,checkpoint:false});
  run(g,.1);
  assert.equal(g.blaze.x,blazeTarget(g));
  assert.ok(g.p.x>g.blaze.x+100);
  const copy=fresh(serialize(g));
  run(copy,.1);
  assert.equal(copy.blaze.x,g.blaze.x);
});

test('Al revisitar el capítulo no hay quema',()=>{
  const g=fresh({goals:3});g.visit=true;
  run(g,2);
  assert.equal(g.blaze,undefined);
});
