import test from 'node:test';
import assert from 'node:assert/strict';
import {areas} from '../src/isla.js';
import {create,update,readSave,serialize} from '../src/conuco.js';
import {craft,maxHP,pack,echoes} from '../src/forja.js';
import {campaign} from '../src/siglos.js';
import {chapters} from '../src/libro.js';
import {runKeys} from './recorrido.js';
import {historicalKeys} from './siglosReplay.js';

function run(g,keys,events=new Set()){
  let last=new Set();
  for(const held of keys){
    const edge=new Set([...held].filter(k=>!last.has(k)));
    update(g,1/60,held,edge,event=>events.add(event));
    last=held;
    if(events.has('end')||g.clock>95)break;
  }
  return events;
}
function* hold(frames,...actions){
  for(let i=0;i<frames;i++)yield new Set(actions);
}
function resume(g){
  const data=JSON.stringify(serialize(g));
  return create(g.area,g.zone,readSave({getItem:()=>data}));
}

test('La primera siembra permite elegir fibra o comida desde el mismo punto',()=>{
  for(const store of [true,false]){
    const g=create(areas[0]);
    run(g,hold(98,'right'));
    run(g,hold(40,'throw',store?'up':'throw'));
    assert.equal(g.bits,1);
    const copy=resume(g);
    assert.equal(copy.gear.food,store?1:0);
    assert.equal(copy.gear.stock[0],store?0:2);
    assert.equal(craft(copy,1),store?'short':'ready');
    assert.equal(resume(copy).gear.weapon,store?0:1);
  }
});
test('Forja, coste, rango máximo, cambio de talismán y nueva partida',()=>{
  const g=create(areas[0],29);
  g.gear.stock=[400,400,400];
  assert.equal(craft(g,6),'ready');
  assert.equal(maxHP(g),6);
  g.health=1;craft(g,7);craft(g,6);assert.equal(g.health,1);
  for(let i=0;i<3;i++)assert.equal(craft(g,5,true),'ready');
  const wallet=g.gear.stock.slice();
  assert.equal(craft(g,5,true),'max');
  assert.deepEqual(g.gear.stock,wallet);
  const first=create(areas[0],0,serialize(g));
  assert.equal(first.gear.weapon,0);assert.equal(first.gear.rank[5],3);
  assert.equal(craft(first,5),'locked');
  assert.equal(pack(first.gear,29).rank[5],3);
});
test('Cada eco se carga y sale al soltar. El guiado sigue el desplazamiento',()=>{
  for(let i=0;i<6;i++){
    const g=create(areas[0],29);
    g.gear.stock=[99,99,99];craft(g,i);
    // Keep the original tracking angle with both endpoints above ground.
    g.p.y=210;
    const target={x:g.p.x+16,offset:95,y:g.p.y+99,hp:3,bit:1};
    g.threats=[target];
    for(let n=0;n<70;n++)echoes(g,1/60,true,()=>{});
    assert.equal(g.shots.length,0);
    assert.equal(g.power,1);
    echoes(g,1/60,false,()=>{});
    assert.equal(g.shots.length,[1,2,3,1,1,1][i]);
    for(let n=0;n<50;n++)echoes(g,1/60,false,()=>{});
    if(i>=3)assert.ok(target.dead);
  }
});
test('Recarga de la llegada y migración de una partida de la demo',()=>{
  const g=create(areas[5],5);
  g.arrival=true;
  assert.ok(resume(g).arrival);
  const old={version:1,zone:5,done:true,archive:51};
  assert.equal(readSave({getItem:()=>JSON.stringify(old)}).zone,6);
});
test('Los 30 recorridos heredan los 30 hallazgos, recursos y habilidades',()=>{
  const all=areas.concat(campaign(chapters));
  let data={};
  for(const [z,area] of all.entries()){
    const g=create(area,z,data);
    const events=run(g,(z<6?runKeys:historicalKeys)(z,g));
    assert.ok(events.has('end'),area.name[0]+' at '+g.p.x+' bits '+g.bits);
    assert.equal(g.archive,2**(z+1)-1);
    data={archive:g.archive,gear:g.gear,fruit:g.fruit};
  }
});

test('Desde el mismo contrato, aceptar el anuncio cambia ámbar, concentración y bono',()=>{
  const area=campaign(chapters).at(-1);
  for(const viral of [true,false]){
    const g=create(area,29);
    run(g,hold(98,'right'));
    run(g,hold(50,'throw'));
    assert.equal(g.link.kind,'verify');
    const amber=g.gear.stock[2];
    run(g,hold(39,'right'));
    if(viral)run(g,hold(1,'throw'));
    const saved=resume(g);
    assert.equal(saved.gear.stock[2],amber+(viral?3:0));
    assert.equal(saved.link.clean,!viral);
    assert.equal(saved.focus,viral?60:100);
    if(viral){
      run(g,hold(1));run(g,hold(1,'throw'));
      assert.equal(g.gear.stock[2],amber+3);
      run(g,hold(150));
      assert.equal(g.focus,100);
    }
  }
});
