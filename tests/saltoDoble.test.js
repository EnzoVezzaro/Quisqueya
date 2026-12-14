import test from 'node:test';
import assert from 'node:assert/strict';
import {setWorld} from '../src/world.js';
import {traveller,travel} from '../src/travesia.js';
import {areas} from '../src/isla.js';
import {create,update} from '../src/conuco.js';
import {craft,pack,maxHP} from '../src/forja.js';
import {shelf} from '../src/equipo.js';

// 12 columns x 11 rows; ground on row 10.
function world(){
  const tiles=Array.from({length:11},(_,r)=>r===10?'#'.repeat(12):' '.repeat(12));
  const area={tiles,cols:12,rows:11};
  setWorld(area);
  return area;
}
function run(p,area,frames,held=[],edges=[],double=false){
  for(let i=0;i<frames;i++)
    travel(p,1/60,new Set(held),new Set(i===0?edges:[]),area,9,()=>{},false,double);
}
// Jump from the floor, release the key, then press it again in midair.
function secondPress(double){
  const area=world();
  const p=traveller({x:100,y:280});
  p.onGround=true;
  run(p,area,1,['jump'],['jump'],double);
  run(p,area,8,['jump'],[],double);
  run(p,area,7,[],[],double);
  const falling=p.vy;
  run(p,area,1,['jump'],['jump'],double);
  return {falling,after:p.vy,p};
}

test('Sin el talismán, el segundo toque en el aire no vuelve a impulsar',()=>{
  const {falling,after}=secondPress(false);
  assert.ok(falling>-300,'la caída ya está limitada, vy='+falling);
  assert.ok(after>-300,'sin impulso nuevo, vy='+after);
});

test('Con Salto doble, el segundo toque en el aire da un impulso más y solo uno',()=>{
  const {after,p}=secondPress(true);
  assert.ok(after<-400,'el segundo salto impulsa, vy='+after);
  assert.equal(p.doubled,true);
  // A third press is spent until the next landing.
  const spent=p.vy;
  run(p,world(),1,['jump'],['jump'],true);
  assert.ok(p.vy>=spent,'no hay tercer salto, vy='+p.vy);
});

test('El salto doble vuelve al tocar suelo',()=>{
  const area=world();
  const p=traveller({x:100,y:280});
  p.onGround=true;
  run(p,area,1,['jump'],['jump'],true);
  run(p,area,8,['jump'],[],true);
  run(p,area,7,[],[],true);
  run(p,area,1,['jump'],['jump'],true);
  assert.equal(p.doubled,true);
  run(p,area,90,[]);
  assert.ok(p.onGround,'de vuelta en el suelo');
  assert.equal(p.doubled,false);
  run(p,area,1,['jump'],['jump'],true);
  run(p,area,8,['jump'],[],true);
  run(p,area,7,[],[],true);
  run(p,area,1,['jump'],['jump'],true);
  assert.ok(p.vy<-400,'el segundo salto está disponible otra vez');
});

test('Salto doble es un talismán de la forja que se equipa y se guarda',()=>{
  assert.ok(shelf(0,29).includes(9),'aparece en la estantería de ecos');
  const early=create(areas[0],0);
  early.gear.stock=[400,400,400];
  assert.equal(craft(early,9),'locked','se abre más adelante en la historia');
  const g=create(areas[0],29);
  g.gear.stock=[400,400,400];
  assert.equal(craft(g,9),'ready');
  assert.equal(g.gear.charm,9);
  assert.equal(pack(g.gear,29).charm,9,'sobrevive al guardado');
  assert.equal(maxHP(g),5,'no altera la salud máxima');
});

test('La partida en campaña usa el salto doble al equiparlo',()=>{
  const g=create(areas[0],29);
  g.gear.stock=[400,400,400];
  craft(g,9);
  g.p.onGround=true;
  const step=(held=[],edge=false)=>update(g,1/60,new Set(held),new Set(edge?held:[]),()=>{});
  step(['jump'],true);
  for(let i=0;i<8;i++)step(['jump']);
  for(let i=0;i<7;i++)step([]);
  const falling=g.p.vy;
  step(['jump'],true);
  assert.ok(g.p.vy<falling-200,'el segundo salto llega desde la campaña, vy='+g.p.vy);
});
