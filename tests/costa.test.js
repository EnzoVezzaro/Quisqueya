import test from 'node:test';
import assert from 'node:assert/strict';
import {runKeys} from './recorrido.js';
import {coastalKeys,windKeys} from './coastalReplay.js';
import {campaign} from '../src/siglos.js';
import {chapters} from '../src/libro.js';
import {areas} from '../src/isla.js';
import {create,update,readSave,serialize} from '../src/conuco.js';
import {destination,keepDiscovery} from '../src/visitas.js';

const coast=campaign(chapters)[0];
function play(g,keys,stop='end'){
  let last=new Set();
  const events=[];
  for(const held of keys){
    const e=new Set([...held].filter(k=>!last.has(k)));
    update(g,1/60,held,e,k=>events.push(k));
    last=held;
    if(events.includes(stop)||g.clock>90)break;
  }
  return events;
}
const restore=g=>create(coast,6,readSave({getItem:()=>JSON.stringify(serialize(g))}));
test('Una travesía, dos rutas con recompensas distintas, sin duplicar la entrega',()=>{
  for(const route of ['boat','ridge']){
    const g=create(coast,6);
    const events=play(g,coastalKeys(g,route),'checkpoint');
    assert.equal(g.route,route);
    assert.equal(events.filter(k=>k==='route').length,1);
    assert.equal(g.gear.food,route==='boat'?2:0);
    if(route==='ridge')assert.ok(g.gear.stock[2]>=3);
    const loaded=restore(g);
    assert.equal(loaded.route,route);
    assert.deepEqual(loaded.gear,g.gear);
    const finish=play(loaded,coastalKeys(loaded,route));
    assert.ok(!finish.includes('route')&&!finish.includes('fall'));
    assert.equal(finish.filter(k=>k==='tribute').length,3);
    assert.ok(finish.includes('end')&&loaded.gear.current);
  }
});
test('La balanza recuerda cada sello roto y concede una sola mejora al final',()=>{
  let g=create(coast,6);
  for(let i=1;i<=3;i++){
    assert.ok(play(g,coastalKeys(g),'tribute').includes('tribute'));
    assert.equal(g.seals,i);
    g=restore(g);
    assert.equal(g.seals,i);
    assert.equal(g.gear.current,i===3);
  }
  assert.ok(play(g,coastalKeys(g)).includes('end'));
});
test('El impulso heredado alcanza la concha y conserva intacta la campaña',()=>{
  const saved=serialize(create(campaign(chapters)[1],7,{checkpoint:true,goals:7}));
  const initial=structuredClone(saved);
  for(const current of [false,true]){
    const g=create(areas[0],0,{gear:{current}});
    const events=play(g,windKeys());
    assert.equal(g.gear.wind,current);
    assert.equal(events.filter(e=>e==='wind').length,Number(current));
    keepDiscovery({saved,g});
    assert.deepEqual(saved,{...initial,gear:{...initial.gear,wind:current}});
  }
  const s={saved,mode:'timeline',back:'title',g:{zone:7}};
  assert.deepEqual([0,1,2,3].map(index=>destination({...s,index})),[0,6,-1,-1]);
  assert.equal(destination({...s,index:0,visit:true}),-1);
});

test('Marea disuelve la ola y deja una oportunidad de responder',()=>{
  const g=create(coast,6,{goals:63,gear:{weapon:1,rank:[1,1]}});
  function* inputs(){
    for(let j=0;j<180;j++)yield new Set(j<143?['throw']:[]);
  }
  const events=play(g,inputs(),'splash');
  assert.ok(events.includes('splash'));
  assert.equal(g.scales.state,'open');
  assert.equal(g.scales.wave,null);
  assert.equal(g.health,5);
});

test('Los ecos se cargan antes con el viento y el archivo se conserva al volver',()=>{
  function* charge(){
    for(let i=0;i<40;i++)yield new Set(['throw']);
  }
  for(const wind of [true,false]){
    const g=create(areas[0],0,{gear:{wind}});
    play(g,charge());
    assert.equal(g.power===1,wind);
  }
  const save=serialize(create(coast,6,{goals:63,archive:64,seals:2}));
  const g=create(areas[0],0,{archive:65,gear:save.gear});
  keepDiscovery({saved:save,g});
  assert.equal(save.archive,65);
  assert.equal(save.seals,2);
});

test('Con el segundo impulso se puede volver a recorrer todo el primer capítulo',()=>{
  let gear={current:true},archive=0;
  for(const [zone,area] of areas.entries()){
    const g=create(area,zone,{gear,archive});
    assert.ok(play(g,runKeys(zone,g)).includes('end'),area.name[0]);
    assert.equal(g.gear.current,true);
    ({gear,archive}=g);
  }
  assert.equal(archive,63);
});

import {tributeStep} from '../src/costa.js';
test('El tributo se detiene sobre la costa y el sello queda suspendido',()=>{
  const g=create(coast,6,{goals:63,seals:1});
  let landed=false;
  for(let i=0;i<480;i++){
    tributeStep(g,1/60,()=>{},()=>{});
    const b=g.scales;
    assert.ok(b.y+36<=320);
    if(b.state==='falling'){
      assert.ok(b.fallY+14<=320);
      if(b.impact){assert.equal(b.fallY+14,320);landed=true;}
    }
    if(b.state==='open')break;
  }
  assert.ok(landed);
  assert.equal(g.scales.state,'open');
});
