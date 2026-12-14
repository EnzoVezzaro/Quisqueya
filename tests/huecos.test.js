import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create,update} from '../src/conuco.js';

const stages=campaign(chapters);
const historical=stages.map((area,i)=>({area,zone:i+6})).filter(s=>s.zone>=7);

test('Cada capítulo III–XXV enseña huecos y los combina sin tocar la salida',()=>{
  for(const {area} of historical){
    const row=area.tiles[10],cols=row.length;
    assert.ok(area.pits.length>=2&&area.pits.length<=5,area.name[0]);
    for(const {from,w,kind} of area.pits){
      assert.ok(from>10&&from+w<cols-26,'lejos del inicio y de la arena');
      assert.ok(w<=6);
      const gap=[...row.slice(from,from+w)].filter(t=>t!=='#').length;
      if(kind==='stone')assert.equal(gap,4,'la piedra deja dos saltos de dos');
      else assert.equal(gap,w);
      assert.equal(row[from-1],'#');assert.equal(row[from+w],'#');
    }
  }
  // Teach, then combine: the first kinds are plain gaps, later chapters add stones and birds.
  assert.deepEqual(historical[0].area.pits.map(p=>p.kind),[2,3]);
  assert.ok(historical.at(-1).area.pits.some(p=>p.kind==='bird'));
});

function walkIntoPit(difficulty){
  const {area,zone}=historical[7];
  const g=create(area,zone);g.difficulty=difficulty;
  const edge=area.pits[0].from*32;
  const events=[];let tick=0;
  while(!events.includes('pit')&&tick++<1200){
    const held=new Set([g.p.x<edge+40?'right':null].filter(Boolean));
    g.p.inv=Math.max(g.p.inv,.5);
    update(g,1/60,held,new Set(),e=>events.push(e));
  }
  return {g,events};
}

test('Caer al vacío devuelve al borde con medio corazón menos en cada dificultad',()=>{
  for(const difficulty of [0,1,2]){
    const {g,events}=walkIntoPit(difficulty);
    assert.ok(events.includes('pit'));
    assert.ok(!events.includes('fall'),'no reinicia el tramo');
    assert.equal(g.health,4.5);
    const col=Math.floor(g.p.x/32);
    assert.equal(g.area.tiles[10][col],'#');
    assert.ok(g.p.inv>=1.4);
    assert.ok(!g.threats.some(q=>!q.dead&&Math.abs(q.x+(q.offset||0)-g.p.x)<96));
  }
});

test('Dos caídas seguidas cuestan un corazón sin consumir comida',()=>{
  const {area,zone}=historical[1];
  const g=create(area,zone),costs=[];
  g.gear.food=2;
  for(let i=0;i<500&&costs.length<2;i++){
    update(g,1/60,new Set(['right']),new Set(),event=>{
      if(event==='pit')costs.push(g.health);
    });
  }
  assert.deepEqual(costs,[4.5,4]);
  assert.equal(g.gear.food,2);
  assert.equal(g.respawn,0);
});

test('Sin borde registrado se descuenta la caída y solo se reinicia al agotar la vida',()=>{
  const {area,zone}=historical[1],g=create(area,zone),events=[];
  g.health=1;
  const tick=()=>update(g,1/60,new Set(),new Set(),event=>events.push(event));
  for(const remaining of [.5,0]){
    g.p.x=area.pits[0].from*32+10;g.p.y=387;
    tick();
    assert.equal(g.health,remaining);
    assert.equal(g.p.x,g.start.x);
    assert.equal(g.respawn>0,remaining===0);
  }
  assert.deepEqual(events.filter(e=>e==='pit'||e==='fall'),['pit','pit','fall']);
  for(let i=0;i<55;i++)tick();
  assert.equal(g.health,5);
  assert.equal(g.respawn,0);
});
