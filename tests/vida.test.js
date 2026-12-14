import test from 'node:test';
import assert from 'node:assert/strict';
import {route,flight,distantLife} from '../src/vida.js';

test('Un caminante cruza el puente, se detiene en tierra y regresa por la misma curva',()=>{
  const path=[300,420,200,180,30,1,0];
  const at=t=>route(path,t,12);
  assert.equal(at(5).y,220);
  assert.equal(at(10).x,420);
  assert.equal(at(11).stride,0);
  assert.equal(at(11).moving,false);
  assert.equal(at(12).face,-1);
  assert.equal(at(17).y,at(5).y);
  assert.deepEqual(at(24),at(0));
  for(let i=1;i<=24*60;i++){
    const {x,y}=at(i/60),prev=at((i-1)/60);
    assert.ok(x>=300&&x<=420);
    assert.ok(Math.abs(x-prev.x)<=1&&Math.abs(y-prev.y)<=1);
  }
});

function sample(t,scroll){
  const marks=[];
  const ctx={globalAlpha:1,save(){},restore(){},scale(){},fillRect(){},
    translate(x,y){marks.push([x,y]);}};
  distantLife(ctx,'batey',t);
  const villagers=marks.splice(0);
  flight(ctx,'batey',t,scroll);
  return {villagers,birds:marks};
}

test('El reloj detenido conserva las poses y la cámara desplaza la bandada sin cambiar su altura',()=>{
  const still=sample(0,256);
  const later=sample(2,256);
  assert.notDeepEqual(still.villagers,later.villagers);
  assert.notDeepEqual(still.birds,later.birds);
  assert.deepEqual(sample(0,256),still);
  assert.deepEqual(sample(0,296).birds,still.birds.map(([x,y])=>[x-40,y]));
});
