import test from 'node:test';
import assert from 'node:assert/strict';
import {setWorld} from '../src/world.js';
import {traveller,travel} from '../src/travesia.js';

// 12 columns x 11 rows; ground on row 10.
function world(rows){
  const tiles=Array.from({length:11},(_,r)=>rows[r]??(r===10?'#'.repeat(12):' '.repeat(12)));
  const area={tiles,cols:12,rows:11};
  setWorld(area);
  return area;
}
function run(p,area,seconds,keys,edgesAt0=[]){
  for(let i=0;i<Math.round(seconds*60);i++)
    travel(p,1/60,new Set(keys),new Set(i===0?edgesAt0:[]),area,9,()=>{});
}

test('a jump that clips a ceiling corner by a few pixels slides past it', () => {
  // Block at column 4, row 6 (x 128..160). Player head 3 px under its right edge.
  const area=world({6:'    #       '});
  const p=traveller({x:157,y:280});p.onGround=true;
  run(p,area,.5,['jump'],['jump']);
  assert.ok(p.y<190,'the jump rose past the block row, y='+p.y);
  assert.ok(p.x>=160,'nudged clear of the corner, x='+p.x);
});

test('a jump squarely under a ceiling still bonks', () => {
  const area=world({6:'   ###      '});
  const p=traveller({x:130,y:280});p.onGround=true;
  run(p,area,.5,['jump'],['jump']);
  assert.ok(p.y>=224,'blocked by the ceiling, y='+p.y);
  assert.equal(p.x,130);
});

test('a dash that clips a ledge top by a few pixels pops onto it', () => {
  // Step one tile high from column 6; feet 4 px below its top while dashing.
  const area=world({9:'      ######'});
  const p=traveller({x:150,y:252});p.face=1;p.air=true;
  run(p,area,.15,['right'],['dash']);
  assert.ok(p.x>192,'dash carried onto the ledge, x='+p.x);
  assert.ok(p.y<=248,'lifted on top, y='+p.y);
});

test('a dash into a full wall still stops', () => {
  const area=world({8:'      ######',9:'      ######'});
  const p=traveller({x:150,y:252});p.face=1;p.air=true;
  run(p,area,.15,['right'],['dash']);
  assert.ok(p.x<192-17,'stopped at the wall, x='+p.x);
});
