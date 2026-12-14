import test from 'node:test';
import {artFile} from '../src/artFiles.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {areas} from '../src/isla.js';
import {eraCast,generations,sceneryPlan} from '../src/generaciones.js';
import {chapters} from '../src/libro.js';
import {eraActor,echoActor,eraNeighbor} from '../src/eraArt.js';

test('Cada fecha tiene paisaje y la llegada conserva a Yaí',()=>{
  assert.equal(sceneryPlan.length,chapters.length-1);
  assert.equal(eraCast.length,areas.length+sceneryPlan.length);
  assert.deepEqual(eraCast.slice(0,8),[...Array(7).fill('Yaí'),'Aroa']);
  assert.equal(new Set(eraCast).size,15);
  const backgrounds=sceneryPlan.map(([key])=>key);
  assert.equal(new Set(backgrounds).size,backgrounds.length);
  for(const key of backgrounds){
    const file=artFile(key);
    assert.ok(readFileSync(new URL('../public/assets/'+file,import.meta.url)).length>10000);
  }
});

test('Las poses y los vecinos se mantienen dentro del atlas de 64 × 52',()=>{
  const data=readFileSync(new URL('../public/assets/generaciones.png',import.meta.url));
  const width=data.readUInt32BE(16),height=data.readUInt32BE(20);
  const used=new Set();
  const ctx={
    save(){},restore(){},translate(){},scale(){},
    drawImage(img,x,y,w,h){
      assert.ok(x>=0&&y>=0&&x+w<=width&&y+h<=height);
      assert.ok(h>0&&w===64);
      used.add(Math.floor(y/52)*8+x/64);
    }
  };
  for(let z=7;z<generations.length;z++){
    for(const pose of ['idle','run','jump','fall','dash','climb']){
      for(let j=0;j<4;j++)eraActor(ctx,z,100,250,-1,pose,j/12);
    }
    for(let i=0;i<=24;i++)echoActor(ctx,z,100,250,1,i);
    eraNeighbor(ctx,z,100,250,-1,0);
  }
  for(let frame=0;frame<7;frame++)echoActor(ctx,6,100,250,1,frame);
  eraNeighbor(ctx,29,100,250,-1,0,1);
  for(let i=0;i<186;i++)if(i!==7)assert.ok(used.has(i),'Celda '+i);
});
