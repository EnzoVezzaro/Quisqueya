import test from 'node:test';
import assert from 'node:assert/strict';
import {areas} from '../src/isla.js';
import {create,update,readSave,serialize} from '../src/conuco.js';
import {armors,perks,perkOf,armorsFor,forgeArm,packArms} from '../src/equipo.js';
import {maxHP} from '../src/forja.js';
import {strike} from '../src/armas.js';
import {outfits,isSkin} from '../src/atuendos.js';

const quiet=()=>{};
const wear=(g,i)=>{g.gear.armors|=1<<i;g.gear.armor=i;};

test('Cada atuendo es de su época y mejora algo',()=>{
  assert.equal(outfits,armors.length,'one sprite per outfit');
  for(const [es,en,from,to,hits,price,,,perk] of armors){
    assert.ok(perks[perk],es+' has a perk');
    assert.ok(from<=to&&hits>=0&&price.length===3,es);
  }
  // Taíno pieces only while the Taíno world stands; African ones from the
  // first enslaved Africans (1502–1533) on.
  const taino=[5,6,7,8],african=[9,10,11];
  for(const i of taino)assert.ok(armorsFor(0).includes(i)&&!armorsFor(8).includes(i));
  for(const i of african)assert.ok(armorsFor(7).includes(i)&&!armorsFor(6).includes(i));
  assert.ok(armors.slice(5).every(a=>a[4]<=2),'cloth and charms absorb less than steel');
});

test('Las ventajas cambian corazones, carrera, salto, cadencia e invulnerabilidad',()=>{
  const g=create(areas[0],0);
  assert.equal(maxHP(g),5);
  wear(g,7);
  assert.equal(maxHP(g),6,'cemí belt: one more heart');
  assert.equal(perkOf(g.gear,30).hp,undefined,'out of era it does nothing');

  const run=i=>{
    const r=create(areas[0],0);r.threats=[];r.points=[];
    if(i>=0)wear(r,i);
    const x=r.p.x;
    for(let n=0;n<40;n++)update(r,1/60,new Set(['right']),new Set(),quiet);
    return r.p.x-x;
  };
  assert.ok(run(5)>run(-1)*1.05,'bija: runs faster');

  const jump=i=>{
    const r=create(areas[0],0);r.threats=[];r.points=[];
    if(i>=0)wear(r,i);
    for(let n=0;n<30;n++)update(r,1/60,new Set(),new Set(),quiet);
    const y=r.p.y;let top=y;
    for(let n=0;n<50;n++){update(r,1/60,new Set(['jump']),n?new Set():new Set(['jump']),quiet);top=Math.min(top,r.p.y);}
    return y-top;
  };
  assert.ok(jump(8)>jump(-1)+3,'feathers and bands: jumps higher');

  const pace=i=>{
    const r=create(areas[0],7);r.threats=[];
    if(i>=0)wear(r,i);
    strike(r,1/60,new Set(['strike']),new Set(['strike']),quiet);
    return r.armCool;
  };
  assert.ok(pace(10)<pace(-1),'leather amulets: quicker strikes');
});

test('El atuendo se guarda y una partida vieja conserva su armadura',()=>{
  const g=create(areas[0],7);
  g.gear.stock=[20,20,20];
  assert.equal(forgeArm(g,armors,9),'ready');
  const data=JSON.stringify(serialize(g));
  const back=create(g.area,7,readSave({getItem:()=>data}));
  assert.equal(back.gear.armor,9);
  assert.equal(packArms({armors:4,armor:2},12).armor,2,'leather coat from an old save');
});

test('La piel se distingue de la tela teñida',()=>{
  for(const c of [[232,136,51],[163,90,50],[250,158,73]])assert.ok(isSkin(...c),c.join());
  for(const c of [[245,55,50],[253,238,188],[48,228,216],[53,43,111],[29,20,38]])assert.ok(!isSkin(...c),c.join());
});
