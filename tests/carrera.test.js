import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {leanRow,leanOf,evenLean} from '../src/carrera.js';
import {WAIST,HEAD_ROW} from '../src/carreraAtlas.js';

const require=createRequire(import.meta.url);
const P=require('../tools/codixel/pixel.js');
const sheet=P.load(fileURLToPath(new URL('../public/assets/generaciones.png',import.meta.url)));
const cell=i=>P.crop(sheet,i%8*64,Math.floor(i/8)*52,64,52);

// Front of the face: rightmost opaque pixel 4-9 rows under the crown,
// after moving each row as eraArt does.
function face(b,shift){
  let top=-1;
  for(let y=0;y<52&&top<0;y++)for(let x=0;x<64;x++)if(b.px[y*64+x]>>>24){top=y;break;}
  let f=0;
  for(let y=top+4;y<top+10;y++)for(let x=0;x<64;x++)
    if(b.px[y*64+x]>>>24)f=Math.max(f,x+leanRow(shift,y));
  return f;
}
const rock=(h,even)=>{
  const f=[1,2,3,4].map(k=>face(cell(h*8+k),even?leanOf(h,k):0));
  return Math.max(...f)-Math.min(...f);
};

test('La inclinación al correr no toca piernas ni suelas',()=>{
  for(const s of [-4,-1,2])for(let y=WAIST;y<52;y++)assert.equal(leanRow(s,y),0);
  for(let y=0;y<=HEAD_ROW;y++)assert.equal(leanRow(-4,y),-4);
  assert.equal(leanOf(2,1),0); // heroes that already ran steady are left alone
});

test('Ningún héroe balancea la cabeza más de 3 px al correr',()=>{
  const before=[],after=[];
  for(let h=1;h<15;h++){before.push(rock(h,false));after.push(rock(h,true));}
  assert.ok(before.some(r=>r>3),'the raw sheet rocked; the table must matter');
  assert.ok(after.every(r=>r<=3),'heads rock '+after.join(','));
});

test('Cada fila se queda dentro de su celda de 64 px',()=>{
  const calls=[];
  evenLean({clearRect(){},drawImage:(...a)=>calls.push(a)},null,11);
  assert.ok(calls.length>0);
  for(const [,sx,,sw,,dx,,dw] of calls){
    const cellX=Math.floor(sx/64)*64;
    assert.ok(sx>=cellX&&sx+sw<=cellX+64&&dx>=cellX&&dx+dw<=cellX+64);
  }
});
