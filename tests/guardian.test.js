import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create,update,serialize,readSave,saveKey} from '../src/conuco.js';
import {families,familyOf,guarded,guardianName,guardianStep} from '../src/guardian.js';
import {historicalKeys} from './siglosReplay.js';

const areas=campaign(chapters);
const areaOf=zone=>areas[zone-6];

test('Cada capítulo de III a XXIV tiene un guardián propio con nombre bilingüe',()=>{
  const names=new Set();
  for(let z=7;z<=28;z++){
    assert.ok(guarded(z));
    assert.ok(familyOf(z),'family '+z);
    names.add(guardianName(z,0));names.add(guardianName(z,1));
  }
  assert.equal(names.size,44);
  for(const z of [0,5,6,29])assert.ok(!guarded(z));
  assert.equal(families.length,4);
});

test('La arena añade dos cornisas alcanzables y no toca los capítulos II ni XXV',()=>{
  for(let z=7;z<=28;z++){
    const a=areaOf(z),rowEight=a.tiles[8];
    assert.equal(rowEight.slice(a.cols-17,a.cols-13),'====');
    assert.equal(rowEight.slice(a.cols-11,a.cols-8),'===');
  }
  assert.ok(!areaOf(29).tiles[8].endsWith('====' + ' '.repeat(13)));
});

function enterArena(zone,difficulty=1){
  const g=create(areaOf(zone),zone,{goals:63});
  g.difficulty=difficulty;
  return g;
}
test('La salida queda cerrada hasta vencer al guardián',()=>{
  const g=enterArena(9);
  const events=[];
  for(let i=0;i<400;i++)update(g,1/60,new Set(['right']),new Set(),e=>events.push(e));
  assert.ok(events.includes('guardian'));
  assert.ok(!events.includes('end'));
  assert.ok(g.p.x+9<=g.area.cols*32-160,'player stays in the arena');
});

test('Cada ataque anuncia una respuesta legible antes de golpear',()=>{
  const answers=new Set(['jump','stay','move','duck','ledge']);
  for(const f of families){
    const g=enterArena(f.from);
    g.wards=2;
    const seen=new Set();
    for(let i=0;i<60*40&&seen.size<3;i++){
      guardianStep(g,1/60,()=>{},()=>{},new Set());
      const b=g.guardian;
      if(b.state==='warn'){
        assert.ok(b.pending.length>0,f.id+' '+b.attack+' warns with a plan');
        for(const h of b.pending)assert.ok(answers.has(h.answer),h.answer);
        seen.add(b.attack);
      }
      if(b.state==='open')b.age=99;
    }
    assert.deepEqual([...seen].sort(),[...f.attacks].sort(),f.id);
  }
});

test('Quedarse quieto sin disparar no vence al guardián',()=>{
  const g=enterArena(20);
  for(let i=0;i<60*60;i++)update(g,1/60,new Set(['right']),new Set(),()=>{});
  assert.ok(g.wards===0);
});

for(const difficulty of [0,1,2]){
  test('Controles normales vencen a los 22 guardianes · dificultad '+difficulty,()=>{
    for(let z=7;z<=28;z++){
      const g=create(areaOf(z),z);
      g.difficulty=difficulty;
      let last=new Set(),ended=false,fell=false;
      for(const held of historicalKeys(z,g)){
        const edges=new Set([...held].filter(k=>!last.has(k)));last=held;
        update(g,1/60,held,edges,e=>{if(e==='end')ended=true;if(e==='fall')fell=true;});
        if(ended||g.clock>180)break;
      }
      assert.ok(ended,'chapter '+(z-4)+' ends');
      assert.equal(g.wards,3);
      assert.ok(!fell,'no fall in chapter '+(z-4));
    }
  });
}

test('Cada defensa rota se guarda y se reanuda en la arena',()=>{
  const z=15,g=create(areaOf(z),z);
  let last=new Set(),saved;
  for(const held of historicalKeys(z,g)){
    const edges=new Set([...held].filter(k=>!last.has(k)));last=held;
    update(g,1/60,held,edges,e=>{if(e==='ward'&&!saved)saved=JSON.stringify(serialize(g));});
    if(saved)break;
  }
  const data=readSave({getItem:k=>k===saveKey?saved:null});
  assert.equal(data.wards,1);
  const again=create(areaOf(z),z,data);
  assert.equal(again.wards,1);
  assert.equal(again.p.x,again.area.cols*32-560);
  // A tampered value is clamped and ignored without the six goals.
  const forged=readSave({getItem:()=>JSON.stringify({...JSON.parse(saved),wards:9,goals:3})});
  assert.equal(forged.wards,0);
});
