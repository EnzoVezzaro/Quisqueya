import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CELL,CLIPS,RATE,TINTS,frameIndex,sample} from '../tools/archivo-2-5d/rig.js';

test('the experiment uses the shared palette and the Yaí atlas cell',()=>{
  const palette=JSON.parse(readFileSync(new URL('../src/paleta.json',import.meta.url)));
  assert.ok(Object.values(TINTS).every(value=>palette.includes(value)));
  assert.deepEqual(CELL,{width:64,height:64,sole:61});
});

test('cycle sampling loops gait and holds the landing frame',()=>{
  assert.equal(frameIndex('carrera',CLIPS.carrera.frames/RATE),0);
  assert.equal(frameIndex('salto',30),11);
  assert.equal(frameIndex('reposo',-.5),0);
  assert.equal(frameIndex('carrera',3/RATE),3);
});

test('jump has a distinct preparation, rise and grounded finish',()=>{
  const prep=sample('salto',1), air=sample('salto',5), last=sample('salto',11);
  assert.ok(prep.hip[1]<sample('salto',0).hip[1]);
  assert.equal(prep.rise,0);
  assert.ok(air.rise>.3);
  assert.equal(last.rise,0);
  assert.ok(last.limbs.every(l=>l.foot[1]===0));
});

test('run alternates planted feet instead of translating the whole drawing',()=>{
  const a=sample('carrera',0), b=sample('carrera',4);
  assert.ok(a.limbs[0].foot[1]<a.limbs[1].foot[1]);
  assert.ok(b.limbs[0].foot[1]>b.limbs[1].foot[1]);
  assert.ok(a.limbs[1].foot[1]>.1 && b.limbs[0].foot[1]>.1);
});
