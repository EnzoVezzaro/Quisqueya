import test from 'node:test';
import assert from 'node:assert/strict';
import {areas} from '../src/isla.js';
import {create, update, serialize, canBoard} from '../src/conuco.js';
import {surface} from '../src/travesia.js';

// Input traces sampled at 60 Hz with normal gravity and damage enabled.
// Each token holds its listed actions for N ticks, releasing jump and dash
// on the final tick so consecutive jumps create real rising edges.
// X stays down except when boarding in the mangroves. No state is injected between the spawn and the exit.
import {runKeys} from './recorrido.js';
for(const [zone,area] of areas.entries()) {
  test(area.name[0]+' · seis objetivos, archivo, control y salida',()=>{
    const g=create(area,zone);
    const events=new Set();
    let last=new Set();
    for(const held of runKeys(zone,g)){
      const pressed=new Set([...held].filter(key=>!last.has(key)));
      update(g,1/60,held,pressed,event=>events.add(event));
      last=held;
      assert.equal(g.respawn,0);
      if(events.has('end')) break;
    }
    assert.equal(g.bits,63);
    assert.equal(g.archive,1<<zone);
    assert.ok(g.checkpoint);
    for(const event of ['archive','checkpoint','opened','end']) assert.ok(events.has(event),event);
    if(zone===5) assert.ok(events.has('calm'));
  });

  test(area.name[0]+' · recargar el control no bloquea la ruta',()=>{
    const g=create(area,zone,{checkpoint:true,goals:7,archive:1<<zone});
    const reloaded=create(area,zone,serialize(g));
    for(let tick=0;tick<60;tick++) update(reloaded,1/60,new Set(),new Set(),()=>{});
    assert.equal(reloaded.bits,7);
    assert.equal(reloaded.archive,1<<zone);
    assert.equal(reloaded.p.x,reloaded.start.x);
    assert.equal(reloaded.p.y,reloaded.start.y);
    assert.ok(reloaded.p.onGround);
  });
}

test('La marejada exige una acción por rescate',()=>{
  const a=areas[5],g=create(a,5,{goals:63});
  g.p.x=a.cols*32-370;g.p.y=180;
  for(let i=0;i<60*25;i++)update(g,1/60,new Set(),new Set(),()=>{});
  assert.equal(g.round,0);
  assert.equal(g.storm,1);
});

test('La superficie de colisión nunca supera el terreno de ninguna orilla',()=>{
  let banks=0;
  for(const area of areas.slice(0,6)) {
    for(let col=0;col<area.cols;col++) {
      const water=surface(area,col*32+16);
      if(!Number.isFinite(water))continue;
      for(const adjacent of [col-1,col+1]) {
        const row=area.tiles.findIndex(line=>line[adjacent]==='#');
        if(row<0)continue;
        banks++;
        assert.ok(water>=row*32,area.name[0]+' · columna '+col);
      }
    }
  }
  assert.equal(banks,20);
});

test('Los seis peces se ven completamente bajo la superficie',()=>{
  const river=areas[2],fish=river.points.filter(q=>q.type==='goal');
  assert.equal(fish.length,6);
  for(const q of fish) {
    // Sprite height 18, offset 5, bob 2, ripple trough up to 6.
    assert.ok(q.y-25>surface(river,q.x)+6 && q.y<=river.rows*32);
  }
});

test('Desde el descanso del manglar se puede remar o nadar bajo las raíces',()=>{
  for(const dive of [false,true]) {
    const g=create(areas[4],4,{checkpoint:true,goals:7});
    let previous=new Set();
    function hold(ticks,...extra) {
      const held=new Set(['right',...extra]);
      for(let i=0;i<ticks;i++) {
        const edge=new Set([...held].filter(key=>!previous.has(key)));
        update(g,1/60,held,edge,()=>{});
        previous=held;
      }
    }
    for(let i=0;i<300&&!canBoard(g);i++)hold(1);
    hold(1,'throw');
    assert.ok(g.p.riding);
    if(dive) {
      const moored=g.canoe.x;
      hold(130,'down');
      assert.ok(g.p.swim && g.p.y>surface(g.area,g.p.x+9));
      hold(30);
      assert.ok(g.p.swim&&!g.p.riding);
      assert.equal(g.canoe.x,moored);
    } else {
      hold(88);
      hold(10,'dash');
      assert.ok(g.p.boat && g.p.y+40===surface(g.area,g.p.x+9));
      hold(23);
      hold(10,'dash');
      assert.equal(g.bits,15);
    }
    assert.equal(g.health,5);
    assert.equal(g.p.boat,!dive);
  }
});

// Move from the entrance past the first red fish without changing state.
function passFish(action,zone=2) {
  const g=create(areas[zone],zone),events=[];
  let last=new Set();
  for(let i=0;i<355;i++){
    const held=new Set(['right']);
    if(zone===4&&canBoard(g))held.add('throw');
    if(action==='throw'&&i>=199&&i<212)held.add('throw');
    if(action==='down'&&i>=222)held.add('down');
    const pressed=new Set([...held].filter(key=>!last.has(key)));
    update(g,1/60,held,pressed,event=>events.push(event));
    last=held;
  }
  return {g,events};
}

test('El pez rojo hiere una sola vez al cruzarlo nadando',()=>{
  const {g,events}=passFish();
  assert.equal(events.filter(e=>e==='hit').length,1);
  assert.equal(g.health,4);
  assert.ok(g.p.x>g.threats[0].x+g.threats[0].offset);
});

test('Soltar X a flote elimina al pez rojo y conserva la captura de pesca',()=>{
  const {g,events}=passFish('throw');
  assert.ok(events.includes('quickShot'));
  assert.ok(g.threats[0].dead);
  assert.equal(g.health,5);
  assert.equal(g.bits,1);
  assert.ok(create(areas[2],2,serialize(g)).threats[0].dead);
});

test('Se puede pasar bajo el pez buceando o por encima en canoa',()=>{
  for(const [action,zone] of [['down',2],[null,4]]){
    const {g,events}=passFish(action,zone);
    assert.ok(g.p.x>g.threats[0].x+24);
    assert.ok(!g.threats[0].dead);
    assert.ok(!events.includes('hit'));
    assert.ok(zone===4?g.p.boat:g.p.swim);
  }
});

test('La canoa exige una pulsación nueva y queda en el agua al saltar',()=>{
  const g=create(areas[4],4),events=[];
  let last=new Set();
  function tick(...keys){
    const held=new Set(keys);
    update(g,1/60,held,new Set(keys.filter(k=>!last.has(k))),e=>events.push(e));
    last=held;
  }
  for(let i=0;i<120&&!g.p.swim;i++)tick('right','throw');
  assert.ok(g.p.swim&&!g.p.boat);
  tick();
  events.length=0;
  for(let i=0;i<15;i++)tick('throw');
  tick();
  assert.ok(g.p.boat);
  assert.equal(g.power,0);
  assert.ok(!events.includes('quickShot'));
  const x=g.canoe.x;
  for(let i=0;i<65;i++)tick('right','jump');
  assert.equal(g.canoe.x,x);
  assert.ok(!g.p.riding&&g.p.x>x+64);
});
