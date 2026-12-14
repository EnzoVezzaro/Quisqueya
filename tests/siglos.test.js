import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create,update,serialize,readSave,saveKey} from '../src/conuco.js';
import {historicalKeys} from './siglosReplay.js';

const areas=campaign(chapters);
test('Un recorrido por cada capítulo después de 1492',()=>{
  assert.equal(areas.length,24);
});

function finish(g) {
  let last=new Set(),checkpoint;
  const events=new Set();
  for(const held of historicalKeys(g.zone,g)){
    const edges=new Set([...held].filter(k=>!last.has(k)));
    update(g,1/60,held,edges,event=>{
      events.add(event);
      if(event==='checkpoint')checkpoint=JSON.stringify(serialize(g));
    });
    last=held;
    if(events.has('end')||g.clock>95)break;
  }
  assert.equal(g.bits,63,'All six goals, got mask '+g.bits);
  assert.equal(g.archive,1<<g.zone,'archive');
  assert.ok(g.checkpoint);
  assert.ok(!events.has('fall'),'fall');
  if(g.zone===29)assert.deepEqual(g.council?.progress,[1,1,1]);
  for(const event of ['opened','end'])assert.ok(events.has(event),event);
  return {events,checkpoint};
}

for(const [i,area] of areas.entries()){
  const zone=i+6;
  test('Capítulo '+(i+2)+' · '+area.name[0]+' · ruta completa y reanudación',()=>{
    const {events,checkpoint}=finish(create(area,zone));
    for(const event of ['checkpoint','archive'])assert.ok(events.has(event),event);
    const save=readSave({getItem:key=>key===saveKey?checkpoint:null});
    assert.equal(save?.zone,zone);
    assert.equal(save?.checkpoint,true);
    const restored=create(area,zone,save);
    assert.deepEqual(restored.gear,save.gear);
    assert.equal(restored.bits,save.goals);
    const replay=finish(restored);
    assert.ok(!replay.events.has('checkpoint'),'duplicate checkpoint');
    if(save.archive)assert.ok(!replay.events.has('archive'),'duplicate archive');
  });
}
