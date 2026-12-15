import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create,update} from '../src/conuco.js';
import {explosive} from '../src/pasos.js';

const stages=campaign(chapters);

test('Desde el capítulo V hay un lanzador por área; antes no',()=>{
  for(const [i,area] of stages.entries()){
    const z=i+6;if(z<7)continue;
    const throwers=area.points.filter(q=>q.type==='danger'&&q.pattern===3);
    assert.equal(throwers.length,i>=3?1:0,area.name[0]);
  }
});

// Put the player beside the thrower and play until the bundle lands.
function duel(step){
  const area=stages[8],g=create(area,14);
  const q=g.threats.find(t=>t.pattern===3);
  g.goals.forEach(goal=>goal.x=-9999);
  for(const t of g.threats)if(t!==q)t.dead=true;
  Object.assign(g.p,{x:q.x-160,y:q.floor-40});
  const events=[];let tick=0,aimAt=null,tossAt=null,target=null;
  while(tick++<600){
    const held=new Set();
    if(q.toss&&target===null)target=q.toss.x1;
    if(step&&q.toss)held.add('left');
    update(g,1/60,held,new Set(),e=>events.push(e));
    if(events.includes('aim')&&aimAt===null)aimAt=tick;
    if(q.toss&&tossAt===null)tossAt=tick;
    if(events.includes('blast'))break;
  }
  return {g,aimAt,tossAt,target,q,events};
}

test('El lanzador avisa antes, marca donde cae y se esquiva caminando',()=>{
  const still=duel(false);
  assert.ok(still.tossAt-still.aimAt>=40,'al menos .66 s de aviso');
  assert.ok(Math.abs(still.target-still.g.p.x-9)<4,'apunta a donde estabas');
  assert.equal(still.g.health,4,'quedarse quieto cuesta un corazón');
  const moved=duel(true);
  assert.ok(moved.events.includes('blast'));
  assert.equal(moved.g.health,5,'apartarse lo evita');
});

test('Solo lanzan personas, nunca barriles ni motos',()=>{
  const people=new Set(['tribute','overseer','customs','rider','patrol','agent','broker','streamer']);
  for(const [i,area] of stages.entries()){
    const z=i+6,g=create(area,z);
    for(const q of g.threats.filter(q=>q.pattern===3))
      assert.ok(people.has(q.role),`${area.name[0]}: lanza un ${q.role}`);
  }
});

test('Lo que se lanza es un explosivo real de su época',()=>{
  // Hand grenades in the colonial forts; dynamite only after its 1867 patent.
  for(let z=6;z<18;z++)assert.equal(explosive(z),'grenade');
  for(let z=18;z<30;z++)assert.equal(explosive(z),'dynamite');
});
