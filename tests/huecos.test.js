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

test('Caer al vacío devuelve al borde con un corazón menos, lejos de una patrulla',()=>{
  for(const [difficulty,cost] of [[0,0],[1,1],[2,1]]){
    const {g,events}=walkIntoPit(difficulty);
    assert.ok(events.includes('pit'));
    assert.ok(!events.includes('fall'),'no reinicia el tramo');
    assert.equal(g.health,5-cost);
    const col=Math.floor(g.p.x/32);
    assert.equal(g.area.tiles[10][col],'#');
    assert.ok(g.p.inv>=1.4);
    assert.ok(!g.threats.some(q=>!q.dead&&Math.abs(q.x+(q.offset||0)-g.p.x)<96));
  }
});
