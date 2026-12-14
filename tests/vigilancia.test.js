import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create,update} from '../src/conuco.js';
import {beams,SWEEP} from '../src/vigilancia.js';

const stages=campaign(chapters);
const area=stages[15]; // Chapter XVII · El Jefe, zone 21

function at(x,y,keys,seconds,setup){
  const g=create(area,21);
  for(const q of g.threats)q.dead=true;
  setup?.(g);
  const events=[];
  for(let i=0;i<seconds*60;i++){
    Object.assign(g.p,{x:x-9,vx:0});
    if(y!==undefined&&i===0)g.p.y=y;
    update(g,1/60,new Set(keys),new Set(),e=>events.push(e));
  }
  return {g,events};
}

test('Solo El Jefe tiene luces: enseñar, probar y girar',()=>{
  const with_=stages.map((a,i)=>a.lamps?i+6:null).filter(Boolean);
  assert.deepEqual(with_,[21]);
  const [a,b,c]=area.lamps;
  assert.ok(!a.twin&&!b.twin&&c.twin);
  assert.ok(b.speed>a.speed,'la segunda luz barre más rápido');
  for(const l of area.lamps){
    const col=Math.floor(l.x/32);
    for(let k=col-6;k<=col+6;k++)assert.equal(area.tiles[10][k],'#','sin huecos bajo la luz');
    assert.equal(area.tiles[8][col],'=','balcón sobre la luz');
  }
});

test('La luz alcanza la acera; el portal, el balcón y el impulso protegen',()=>{
  const l=area.lamps[0];
  const lit=at(l.x+60,280,[],6);
  assert.ok(lit.events.includes('seen'));
  assert.ok(lit.g.health<5);
  const door=at(l.x,280,['down'],6);
  assert.ok(!door.events.includes('seen'),'agachado en el portal no te ven');
  assert.equal(door.g.health,5);
  const balcony=at(l.x+40,216,[],6);
  assert.ok(!balcony.events.includes('seen'),'el balcón queda fuera de la luz');
});

test('Si te ven con la carta, pierdes el bono, nunca el objetivo',()=>{
  const l=area.lamps[0];
  const {g}=at(l.x+60,280,[],4,g=>{g.link={kind:'letter',seconds:7,clean:true,exposure:0};});
  assert.equal(g.link.clean,false);
  assert.equal(g.bits,0);
});

test('Las dos luces cruzadas se pasan con un impulso o por el balcón',()=>{
  const l=area.lamps[2];
  const xs=[];
  for(let t=0;t<8;t+=.05)xs.push(...beams(l,t));
  assert.ok(Math.min(...xs)>=l.x-SWEEP-1&&Math.max(...xs)<=l.x+SWEEP+1);
});
