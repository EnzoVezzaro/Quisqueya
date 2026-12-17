import assert from 'node:assert/strict';
import test from 'node:test';
import { advance, clipNear, facing, NEAR, npc, project, room, viewFrame } from '../tools/archivo-2-5d/geometry.js';

test('near-plane clipping keeps a crossing face projectable', () => {
  const camera = {x:0,z:2};
  const wall = [[-1,0,1],[1,0,1],[1,1,4],[-1,1,4]];
  const clipped = clipNear(wall,camera.z);
  assert.equal(clipped.length,4);
  assert.equal(clipped.filter(p=>p[2]===camera.z+NEAR).length,2);
  assert.ok(clipped.every(p=>project(p,camera)?.every(Number.isFinite)));
  assert.deepEqual(clipNear(wall,5),[]);
  assert.equal(project([0,0,2], camera),null);
});

test('movement clamps camera and normalizes diagonals', () => {
  const start={x:0,z:2}, diagonal=advance(start,1,1,.05), straight=advance(start,1,0,.05);
  assert.ok(Math.abs(Math.hypot(diagonal.x,diagonal.z-start.z)-straight.x)<1e-9);
  assert.equal(advance({x:2.6,z:room.maxZ}, 1, 1, 1).z,room.maxZ);
  assert.equal(advance({x:2.6,z:room.maxZ}, 1, 1, 1).x,2.6);
  assert.equal(advance({x:0,z:room.minZ}, 0, -1, 1).z,room.minZ);
});

test('five original directions cover eight with three mirrored views', () => {
  assert.deepEqual(Array.from({length:8},(_,i)=>viewFrame(i).variant),[0,1,2,3,4,3,2,1]);
  assert.deepEqual(Array.from({length:8},(_,i)=>viewFrame(i).mirror),[false,false,false,false,false,true,true,true]);
  assert.deepEqual(viewFrame(-1),viewFrame(7));
  assert.deepEqual(viewFrame(8),viewFrame(0));
  assert.equal(facing({x:npc.x,z:2},0),0);
  assert.equal(facing({x:npc.x,z:2},Math.PI/2),-2);
});
