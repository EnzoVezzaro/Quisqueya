import test from 'node:test';
import assert from 'node:assert/strict';
import {createInputState} from '../src/inputState.js';

test('keyboard aliases stay held until the last physical key is released',()=>{
  const {held,pressed,press,release}=createInputState();
  press('right','ArrowRight');press('right','KeyD');
  assert.deepEqual([...pressed],['right']);pressed.clear();
  release('right','ArrowRight');assert.ok(held.has('right'));assert.equal(pressed.size,0);
  release('right','KeyD');assert.equal(held.size,0);
});
test('touch diagonals, keyboard and gamepad do not cancel one another',()=>{
  const {held,pressed,press,release,reset}=createInputState();
  press('up','touch:1');press('right','touch:1');press('right','touch:2');
  press('right','pad');press('right','key');pressed.clear();
  release('right','pad');release('up','touch:1');release('right','touch:1');
  assert.deepEqual([...held],['right']);
  release('right','touch:2');assert.ok(held.has('right'));
  release('right','key');assert.equal(held.size,0);assert.equal(pressed.size,0);
  press('dash','key');reset();assert.equal(held.size,0);assert.equal(pressed.size,0);
  release('dash','key');press('dash','key');assert.ok(pressed.has('dash'));
});
