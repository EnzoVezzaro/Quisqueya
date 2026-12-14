import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create,update,serialize,readSave,saveKey} from '../src/conuco.js';
import {families,familyOf,guarded,guardianName,guardianStep,sequence,signatures} from '../src/guardian.js';
import {leadRole} from '../src/pasos.js';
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
  for(const f of families)for(const wards of [1,2]){
    const g=enterArena(f.from);
    g.wards=wards;
    const seen=new Set(),want=sequence(f,wards,leadRole(f.from));
    for(let i=0;i<60*40&&seen.size<want.length;i++){
      guardianStep(g,1/60,()=>{},()=>{},new Set());
      const b=g.guardian;
      if(b.state==='warn'){
        assert.ok(b.pending.length>0,f.id+' '+b.attack+' warns with a plan');
        for(const h of b.pending)assert.ok(answers.has(h.answer),h.answer);
        seen.add(b.attack);
      }
      if(b.state==='open')b.age=99;
    }
    assert.deepEqual([...seen].sort(),[...want].sort(),f.id);
  }
});

test('Cada jefe guarda un ataque propio de su papel para la última defensa',()=>{
  const seen=new Set();
  for(let z=7;z<=28;z++){
    const role=leadRole(z),f=familyOf(z),last=sequence(f,2,role);
    assert.equal(last[0],signatures[role]);
    seen.add(last[0]);
  }
  assert.equal(seen.size,8);
});

test('Fuera de la apertura, los golpes rebotan sin dañar al jefe',()=>{
  const g=enterArena(12);
  for(let i=0;i<60*2.2;i++)guardianStep(g,1/60,()=>{},()=>{},new Set());
  const b=g.guardian,events=[];
  assert.notEqual(b.state,'open');
  g.shots.push({x:b.x,y:b.y,vx:0,vy:0,radius:4,life:1,damage:3,hits:new Set()});
  guardianStep(g,1/60,e=>events.push(e),()=>{},new Set());
  assert.ok(events.includes('clink'));
  assert.equal(b.hits,0);
  assert.equal(g.shots[0].life,0);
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

function playOpening(zone,wards,respond){
  const g=create(areaOf(zone),zone,{goals:63,wards});
  const events=[];
  let last=new Set();
  for(let i=0;i<900;i++){
    const held=new Set(respond(g,g.guardian?.hazards[0]));
    const edges=new Set([...held].filter(k=>!last.has(k)));
    update(g,1/60,held,edges,e=>events.push(e));
    last=held;
    if(g.guardian?.state==='open')return {g,events,i};
  }
  assert.fail('No se abrió la defensa');
}

test('Sombrero de ida y vuelta · agacharse, quedarse de pie o desviar con carga',()=>{
  for(let z=18;z<=23;z++){
    const dodge=playOpening(z,0,()=>['down']);
    assert.ok(dodge.events.includes('hatTurn'));
    assert.ok(!dodge.events.includes('hit'));
    assert.equal(dodge.g.guardian.hits,0);
    const stand=playOpening(z,0,()=>[]);
    assert.ok(stand.events.includes('hit'));
    const counter=playOpening(z,0,(g,h)=>h?[]:['throw']);
    assert.ok(counter.events.includes('chargedShot'));
    assert.ok(counter.events.includes('reflect'));
    assert.ok(!counter.events.includes('hit'));
    assert.ok(!counter.events.includes('hatTurn'));
    assert.equal(counter.g.guardian.hits,1);
    assert.ok(counter.i<dodge.i);
    assert.equal(counter.g.wards,0);
  }
});

test('El segundo sombrero vuelve bajo y obliga a cambiar de postura',()=>{
  function route(jump){
    return (g,h)=>{
      const px=g.p.x+9;
      // Stand in the gap between the two safe ledges.
      if(px<g.area.cols*32-390)return ['right'];
      if(h?.kind==='hat'){
        if(h.answer==='duck')return ['down'];
        if(!jump)return ['down'];
        return h.x>px-95?['jump']:[];
      }
      if(g.guardian?.attack==='stomp'){
        if(g.guardian.hazards.some(a=>a.x>px&&a.x<px+95)||g.p.vy<0)return ['jump'];
      }
      return [];
    };
  }
  const dodge=playOpening(21,1,route(true));
  assert.equal(dodge.events.filter(e=>e==='guardStomp').length,2);
  assert.ok(dodge.events.includes('hatTurn'));
  assert.ok(!dodge.events.includes('hit'));
  const low=playOpening(21,1,route(false));
  assert.ok(low.events.indexOf('hit')>low.events.indexOf('hatTurn'));
});

test('El eco devuelve el sombrero hasta el jefe antes de abrir la defensa',()=>{
  let flight,previous;
  const {events,g}=playOpening(21,0,(g,h)=>{
    if(h?.deflected){
      assert.equal(g.guardian.countered,false);
      assert.equal(g.guardian.hits,0);
      if(previous!==undefined)assert.ok(h.x>=previous);
      previous=h.x;
      flight=h;
    }
    return h?[]:['throw'];
  });
  assert.equal(flight.x,g.guardian.x);
  assert.equal(flight.y,g.guardian.y);
  assert.deepEqual(events.filter(e=>['reflect','bossHit','guardOpen'].includes(e)),
    ['reflect','bossHit','guardOpen']);
  assert.equal(g.guardian.hits,1);
});

test('Última defensa · saltar el lanzamiento rasante y agacharse al regreso',()=>{
  for(let zone=18;zone<=23;zone++){
    const {events}=playOpening(zone,2,(g,h)=>{
      const px=g.p.x+9;
      if(px<g.area.cols*32-390)return ['right'];
      if(h?.kind==='hat'){
        if(h.returning){
          assert.equal(h.answer,'duck');
          return ['down'];
        }
        assert.equal(h.answer,'jump');
        assert.equal(h.y,311);
        return h.x-px<95?['jump']:[];
      }
      if(g.guardian?.hazards.some(a=>a.look==='dust'&&a.x>px&&a.x<px+95)||g.p.vy<0)return ['jump'];
      return [];
    });
    assert.ok(events.includes('hatTurn'));
    assert.ok(!events.slice(events.indexOf('hatCast')).includes('hit'),'zone '+zone);
  }
});
