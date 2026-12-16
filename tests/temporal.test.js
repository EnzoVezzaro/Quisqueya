import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeRay} from '../src/raya.js';
import {create,serialize,readSave,update} from '../src/conuco.js';
import {areas} from '../src/isla.js';
import {battleKeys} from './recorrido.js';

// All platform materials already collected to isolate rescue rewards.
const arena=()=>create(areas[5],5,{checkpoint:true,goals:63,arena:true,picked:(1<<areas[5].points.filter(q=>q.type==='fruit').length)-1});
function run(g,method,until=4){
  const states=new Set(),events=[];
  let last=new Set();
  for(const held of battleKeys(g,method)){
    update(g,1/60,held,new Set([...held].filter(k=>!last.has(k))),k=>events.push(k));
    states.add(g.boss?.state);
    assert.equal(g.respawn,0);
    if(until<4?g.round===until:events.includes('end'))break;
    last=held;
  }
  assert.equal(g.round,until);
  if(until===4)assert.ok(events.includes('calm')&&events.includes('end'));
  return {states,events};
}

for(const method of ['echo','paddle'])test('Rescate en la costa · cuatro rescates con '+method,()=>{
  const g=arena();
  const {states,events}=run(g,method);
  for(const key of ['sweep','bolt','fan','wave','open','break','calm'])assert.ok(states.has(key),key);
  assert.equal(events.filter(k=>k==='seal').length,4);
  assert.equal(g.gear.stock[method==='echo'?2:1],8);
  assert.equal(g.gear.stock[method==='echo'?1:2],0);
});
test('Guardar al cerrar la segunda corriente permite cambiar de ruta sin repetir premios',()=>{
  const g=arena();
  run(g,'echo',2);
  const resumed=create(areas[5],5,readSave({getItem:()=>JSON.stringify(serialize(g))}));
  assert.equal(resumed.round,2);
  assert.equal(resumed.p.x,resumed.start.x);
  const {events}=run(resumed,'paddle');
  assert.equal(events.filter(k=>k==='seal').length,2);
  assert.equal(resumed.gear.stock[2],4);
  assert.equal(resumed.gear.stock[1],4);
});
test('Mantener X desde antes de la ola no rescata por accidente',()=>{
  const g=arena();
  const held=new Set(['throw']);
  const events=[];
  for(let i=0;i<510;i++)update(g,1/60,held,i?new Set():held,k=>events.push(k));
  assert.ok(events.includes('wave'));
  assert.ok(!events.includes('rescue'));
  assert.equal(g.round,0);
});
test('Archivo fuera de la campaña · malla GLB · movimiento, transparencia, centro y encuadre en ambos giros',()=>{
  const bytes=readFileSync(new URL('../public/assets/temporal.glb',import.meta.url));
  const render=decodeRay(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length));
  const pixels=new Uint8ClampedArray(364*256*4);
  const alpha=(x,y)=>pixels[(y*364+x)*4+3];
  for(const turn of [-1,0,1]){
    render(pixels,turn*2,turn*.44,.4,turn*.21);
    const first=pixels.slice();
    assert.equal(alpha(182,171),255);
    for(let y=0;y<256;y++)assert.equal(alpha(0,y)+alpha(363,y),0);
    for(let x=0;x<364;x++)assert.equal(alpha(x,0)+alpha(x,255),0);
    render(pixels,turn*2+.85,turn*.44,.4,turn*.21);
    assert.notDeepEqual(pixels,first);
  }
});

test('Una pulsación justo antes de que llegue la tortuga se conserva en el refugio',()=>{
  const g=arena(),events=[];
  let tapped=false;
  for(let i=0;i<420&&!events.includes('rescue');i++){
    const w=g.wave,keys=new Set();
    if(!tapped&&w&&w.x>=g.p.x+9-w.reach-18){
      assert.ok(w.x<g.p.x+9-w.reach);
      keys.add('throw');tapped=true;
    }
    update(g,1/60,keys,keys,e=>events.push(e));
  }
  assert.ok(tapped&&events.includes('rescue'));
  assert.equal(g.round,0);
});

import {groundY,surfY,canoeY,stormStep} from '../src/temporal.js';
test('La cresta baja el escalón sin saltos y la canoa usa la repisa',()=>{
  const g=arena(),end=g.area.cols*32,edge=end-14*32;
  assert.equal(groundY(g,edge-1),256);
  assert.equal(groundY(g,edge),288);
  for(let x=edge-40;x<edge+40;x++){
    const dy=surfY(g,x+1)-surfY(g,x);
    assert.ok(dy>=0&&dy<=1);
  }
  for(const x of [end-330,end-61])assert.equal(canoeY(g,x),224);
});
test('Los siete granizos se rompen en la superficie y dejan de hacer daño',()=>{
  const g=arena();
  g.round=2;
  const landed=new Set();
  for(let i=0;i<300;i++){
    stormStep(g,1/60,new Set(),()=>{},()=>{});
    for(const a of g.boss.shots){
      assert.ok(a.y+6<=groundY(g,a.x));
      if(a.landed){
        assert.equal(a.y+6,a.floor);
        landed.add(a);
      }
    }
  }
  assert.equal(landed.size,7);
});

test('El rescate conserva el punto de recogida y el de ruptura al cambiar de fase',()=>{
  const g=arena();
  let last=new Set(),caught=false;
  for(const held of battleKeys(g,'echo')){
    const wave=g.wave,b=g.boss;
    update(g,1/60,held,new Set([...held].filter(k=>!last.has(k))),()=>{});
    last=held;
    if(wave&&b.state==='open'){
      assert.equal(b.catchX,wave.x);
      assert.equal(b.catchTime,b.time);
      caught=true;
    }
    if(b?.state==='break'){
      assert.ok(caught);
      assert.equal(b.breakX,b.x);
      assert.equal(b.breakY,b.y);
      assert.equal(b.releaseY,g.p.y+27);
      return;
    }
  }
  assert.fail('No se abrió la corriente');
});

import {releasePath} from '../src/temporal.js';
test('La tortuga sale por un borde libre incluso junto al límite de la costa',()=>{
  const g=arena(),end=g.area.cols*32;
  for(const x of [end-351,end-283,end-61]){
    const {edge,deck,delay}=releasePath(g,x,211,1);
    assert.equal(deck,224);
    assert.ok(edge<end-14&&delay>0);
    for(const dx of [-14,0,14])assert.notEqual(g.area.tiles[7][Math.floor((edge+dx)/32)],'=');
  }
});
