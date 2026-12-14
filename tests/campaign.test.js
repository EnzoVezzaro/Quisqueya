import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, parseLevel } from '../src/levels.js';
import { setWorld, standableAt } from '../src/world.js';
import { receiver, activate, readDiscs, saveDiscs, countDiscs } from '../src/discos.js';
import { guards, signals, spread, damage, steer } from '../src/arsenal.js';
import { spawnEnemy, updateEnemies } from '../src/enemies.js';

test('Seis emisoras, cada una con guardián, ataque y ruta de disco',()=>{
  const patterns=new Set();
  assert.equal(LEVELS.length,6);
  LEVELS.forEach((def,i)=>{
    const level=parseLevel(def);
    setWorld(level);
    const box=receiver(i);
    assert(standableAt(Math.floor(box.x/32),(box.y+30)/32));
    assert.equal(level.tiles[box.row].slice(box.col,box.col+3),'   ');
    activate(level,box);
    assert(standableAt(box.col+1,box.row));
    const e=spawnEnemy(level.spawns.find(s=>s.type==='Y'));
    Object.assign(e,{rank:i,engaged:true,active:true,maxHp:8,cooldown:0});
    assert(guards[i] && signals[i+1]);
    const shots=[];
    for(let j=0;j<600;j++) {
      updateEnemies([e],1/60,{player:{x:e.homeX-380,y:280},camX:e.homeX-490,shots});
      assert(e.alive && e.x>level.arenaStart-608 && e.x+e.w<level.arenaStart);
    }
    assert(shots.length>0);
    patterns.add(shots.map(s=>s.kind+s.vx+'/'+s.vy).join(','));
    if(i>0) assert.equal(damage({slot:i,dmg:1},e),3);
    assert.equal(damage({slot:0,dmg:1},e),1);
  });
  assert.equal(patterns.size,6);
});
test('Abanico, coro, retorno y persecución',()=>{
  assert.equal(spread(1,0,[0]).length,3);
  assert.equal(spread(1,2,[0]).length,5);
  assert.equal(spread(6,2,[0]).length,16);
  const s={slot:2,x:200,y:0,w:10,h:10,hit:new Set([1]),life:.75,speed:400,vx:400,vy:0};
  steer(s,1/60,{x:0,y:0,w:10,h:10},[]);
  assert(s.vx<0 && !s.hit.size);
  s.slot=4;
  steer(s,1/60,null,[{active:true,alive:true,x:170,y:100,w:10,h:10}]);
  assert(s.vy>0);
});
test('Colección acumulativa sin duplicados',()=>{
  let value;
  globalThis.localStorage={getItem:()=>value,setItem:(_,v)=>{value=v}};
  try {
    saveDiscs(1); saveDiscs(1); saveDiscs(32);
    assert.equal(countDiscs(readDiscs()),2);
    assert.equal(countDiscs(63),6);
  } finally { delete globalThis.localStorage; }
});
