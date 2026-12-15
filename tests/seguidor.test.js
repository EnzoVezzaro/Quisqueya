import test from 'node:test';
import assert from 'node:assert/strict';
import {setWorld} from '../src/world.js';
import {follow,groundBelow} from '../src/seguidor.js';

// 12 columns of 32 px. Floor at row 8 (y 256); a ledge at row 5 (y 160) over columns 0-3.
const rows=Array.from({length:10},(_,r)=>r===8||r===9?'#'.repeat(12):r===5?'####'+' '.repeat(8):' '.repeat(12));
setWorld({rows:10,cols:12,tiles:rows});
const FLOOR=256,LEDGE=160;

function settle(friend,here,trail,seconds=3){
  trail.moving=false;
  for(let t=0;t<seconds;t+=1/60)friend=follow(friend,here,trail,1/60);
  return friend;
}

test('ground is found under any point',()=>{
  assert.equal(groundBelow(200,100),FLOOR);
  assert.equal(groundBelow(40,100),LEDGE);
  assert.equal(groundBelow(40,FLOOR),FLOOR);
});

test('after a jump in place the follower lands behind the player, not in mid-air',()=>{
  const here={x:250,y:FLOOR,face:1,jump:false,water:false};
  // The player jumped straight up and came down: every crumb hangs above her.
  const trail=Array.from({length:14},(_,i)=>({x:250,y:FLOOR-60+i*4,face:1,jump:true,water:false}));
  const f=settle({x:250,y:FLOOR-60,vy:0,face:1},here,trail);
  assert.equal(f.y,FLOOR,'on the floor');
  assert.ok(here.x-f.x>=30,'behind and apart: '+f.x);
  assert.equal(f.jump,false);
  assert.equal(f.still,true);
});

test('after a drop from a ledge the follower is never stacked above the player',()=>{
  const here={x:150,y:FLOOR,face:-1,jump:false,water:false};
  const trail=Array.from({length:14},()=>({x:120,y:LEDGE,face:-1,jump:false,water:false}));
  const f=settle({x:120,y:LEDGE,vy:0,face:-1},here,trail);
  assert.ok(Math.abs(f.x-here.x)>=30,'apart: '+f.x);
  assert.ok(f.y===FLOOR||f.y===LEDGE,'standing on a floor: '+f.y);
});

test('while the player moves the follower retraces the path',()=>{
  const here={x:300,y:FLOOR,face:1,jump:false,water:false};
  const trail=[{x:258,y:FLOOR-30,face:1,jump:true,water:false}];
  trail.moving=true;
  let f={x:258,y:FLOOR-30,vy:0,face:1};
  f=follow(f,here,trail,1/60);
  assert.equal(f.x,258);assert.equal(f.y,FLOOR-30);assert.equal(f.jump,true);
});
