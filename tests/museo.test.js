import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {details} from '../src/vitrina.js';
import {areas} from '../src/isla.js';
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create,update,readSave,serialize} from '../src/conuco.js';
import {keepDiscovery} from '../src/visitas.js';
import {sourceEntry,citation} from '../src/fuentes.js';
import {collection,owned,companionId,countPieces,comparison} from '../src/museo.js';
import {gardenDetour} from './recorrido.js';
import {historicalKeys} from './siglosReplay.js';
import {coastalKeys} from './coastalReplay.js';
import {rows} from '../src/escenas.js';

const all=areas.concat(campaign(chapters));
const restore=data=>readSave({getItem:()=>JSON.stringify(data)});
test('Cada ficha tiene un recorrido de luz y dos locuciones',()=>{
  assert.equal(details.length,collection.length);
  assert.equal(new Set(details.map(path=>path.join())).size,collection.length);
  for(const {id} of collection){
    assert.ok(details[id].length===6&&details[id].every(n=>n>=0&&n<64));
    for(const lang of ['es','en'])assert.ok(statSync('public/voz/'+lang+'/museo-'+id+'.mp3').size>3500);
  }
});
test('Las 25 comparaciones requieren las dos piezas de su capítulo',()=>{
  const subjects=new Set();
  for(const {id,zone} of collection.slice(30)){
    const archive=1<<zone,gallery=1<<(id-30);
    assert.equal(comparison({archive},zone),undefined);
    assert.equal(comparison({gallery},zone),undefined);
    const pair=comparison({archive,gallery},zone);
    assert.equal(pair.length,4);
    assert.ok(pair.slice(2).every(body=>rows(body,56).length<=3));
    subjects.add(pair[0]);
  }
  assert.equal(subjects.size,25);
});
test('Las 55 fichas se abren solo al descubrirlas, con fuente y texto en los dos idiomas',()=>{
  assert.equal(collection.length,55);
  for(const piece of collection){
    const {id,zone}=piece;
    const s={mode:'archive',museum:true,index:zone,extra:id>=30,g:{archive:0,gallery:0}};
    assert.equal(sourceEntry(s),undefined);
    if(s.extra)s.g.gallery=1<<(id-30);
    else s.g.archive=1<<zone;
    assert.equal(sourceEntry(s),piece);
    assert.equal(citation(piece),piece.source);
    assert.equal(new URL(piece.url).protocol,'https:');
    assert.ok(piece.place&&piece.date);
    for(let i=0;i<2;i++){
      assert.ok(piece.title[i].length>3);
      assert.ok(piece.body[i].length>55&&rows(piece.body[i],46).length<=4,piece.title[i]);
    }
    assert.equal(countPieces(s.g),1);
  }
});
test('Partidas anteriores conservan sus 30 fichas. La visita solo suma descubrimientos',()=>{
  const save=restore({version:1,zone:28,archive:0x3fffffff,checkpoint:true,goals:7});
  assert.equal(countPieces(save),30);
  const old=structuredClone(save);
  const g=create(all[6],6,{archive:save.archive,gallery:2});
  keepDiscovery({saved:save,g});
  assert.deepEqual(save,{...old,gallery:2});
  assert.equal(countPieces(restore(save)),31);
  assert.equal(countPieces(restore({...save,gallery:0x1ffffff})),55);
});
for(const [z,area] of all.entries()){
  if(z>0&&z<6)continue;
  test('Desvío desde el inicio con controles normales · '+area.name[0],()=>{
    const g=create(area,z),key=companionId(z);
    const inputs=z===0?gardenDetour(g):z===6?coastalKeys(g,'ridge'):historicalKeys(z,g,true);
    let prev=new Set(),save;
    for(const held of inputs){
      update(g,1/60,held,new Set([...held].filter(k=>!prev.has(k))),ev=>{
        if(ev==='exhibit')save=serialize(g);
      });
      prev=held;
      if(save||g.clock>80)break;
    }
    const q=g.points.find(p=>p.type==='exhibit');
    assert.ok(save,'z='+z+' x='+g.p.x+' feet='+(g.p.y+40)+' target='+q.x+','+q.y);
    assert.equal(g.discovery.id,key);
    assert.ok(owned(create(area,z,restore(save)),key));
  });
}
