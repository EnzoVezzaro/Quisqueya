import test from 'node:test';
import assert from 'node:assert/strict';
import { timeline } from '../src/cronologia.js';
import { LEVELS,parseLevel } from '../src/levels.js';
import { newSector,moveCores,strikeCore,raiseBridge } from '../src/episodios.js';
import { existsSync } from 'node:fs';

test('Recorrido sin retrocesos, fondos y espacio para los textos',()=>{
  assert.equal(timeline.length,LEVELS.length);
  let previous=0;
  for (const [i,chapter] of timeline.entries()) {
    assert.equal(chapter.length,3);
    for (const [date,bg,title,...lines] of chapter) {
      const year=Number(date.match(/\d{4}/)[0]);
      assert(year>=previous);
      previous=year;
      assert(title.length*16<=600);
      assert(lines.every(s=>s.length<=59));
      const file=['hills','city','sea'].includes(bg)?'bg_'+bg+'.jpg':bg+'.png';
      assert(existsSync('public/assets/'+file));
    }
    if(i<3) {
      const map=parseLevel(LEVELS[i]);
      assert.equal(map.patanas.length,0);
      assert(!map.spawns.some(s=>'TOG'.includes(s.type)));
    }
  }
  assert.equal(previous,2026);
});

import { newFight,updateFight,hitRival } from '../src/bosses.js';

for(const [index,def] of LEVELS.entries()) test(def.name+' · núcleos, puentes y rival',()=>{
  const level=parseLevel(def);
  const sector=newSector(index,level.checkpoint);
  const player={x:sector.start+400,w:18,y:280,h:40};
  const pulses=[];
  for(let n=0;n<240;n++) moveCores(sector,1/60,player,c=>pulses.push(c.x));
  if(index>=4) assert(pulses.length>0);
  for(const c of sector.cores) {
    assert(!sector.cleared);
    assert(c.x>sector.start && c.x<sector.gate);
    if(c.mobile) assert.notEqual(c.y,c.home);
    if(c.armored) {
      assert.equal(strikeCore(sector,c,{slot:0,tier:0}),false);
      assert.equal(c.hp,3);
      moveCores(sector,.2,player,()=>{});
    }
    assert(strikeCore(sector,c,{slot:0,tier:2}));
    raiseBridge(level,c);
    assert.equal(level.tiles[(c.home+34)/32-2].slice(c.x/32+1,c.x/32+4),'===');
    assert(!strikeCore(sector,c,{dash:true}));
  }
  assert(sector.cleared);
  const b=newFight(index,level.arenaStart);
  player.x=b.left+90;
  const shots=[];
  for(let n=0;n<600;n++) {
    updateFight(b,1/60,player,shots);
    assert(b.x>=b.left && b.x+b.w<b.left+640);
  }
  assert(shots.length);
  if(b.armor) {
    assert.equal(hitRival(b,{tier:0,slot:0,dmg:1}),'BLOQUEO');
    assert.equal(b.hp,b.max);
    updateFight(b,.25,player,shots);
  }
  for(let n=0;n<10 && b.hp;n++) {
    hitRival(b,{tier:2,slot:0,dmg:4});
    const hp=b.hp;
    hitRival(b,{tier:2,slot:0,dmg:4});
    assert.equal(b.hp,hp);
    updateFight(b,.25,player,shots);
  }
  assert.equal(b.phase,2);
  assert.equal(b.hp,0);
});

test('Una debilidad cargada interrumpe la embestida',()=>{
  const b=newFight(2,0);
  b.attack='carga'; b.state='move';
  const hit=hitRival(b,{tier:2,slot:2,dmg:4});
  assert.equal(hit,'¡ATURDIDO!');
  assert.equal(b.hp,b.max-7);
  assert.equal(b.state,'stun');
});
