import test from 'node:test';
import assert from 'node:assert/strict';
import palette from '../src/paleta.json' with {type:'json'};
import {tintPixels} from '../src/tintas.js';

test('La paleta de Yaí es estable y conserva tinta, luces y transparencias',()=>{
  const keys=new Set(palette);
  assert.equal(keys.size,43);
  for(const hex of keys){
    assert.match(hex,/^#[0-9a-f]{6}$/);
    const sample=Buffer.from(hex.slice(1)+'ff','hex');
    tintPixels(sample);
    assert.equal('#'+sample.toString('hex',0,3),hex);
  }
  // Exercise all 5-bit RGB bins, including translucent glows.
  const d=Buffer.alloc(32768*4);
  for(let i=0;i<32768;i++)d.set([i>>10<<3,(i>>5&31)<<3,(i&31)<<3,i%256],4*i);
  const source=Buffer.from(d);
  tintPixels(d);
  for(let i=0;i<d.length;i+=4){
    assert.equal(d[i+3],source[i+3]);
    if(d[i+3])assert.ok(keys.has('#'+d.toString('hex',i,i+3)));
    else assert.ok(d.subarray(i,i+4).equals(source.subarray(i,i+4)));
  }
});
