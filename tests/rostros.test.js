// Chronology and schema validator for the Rostros de Quisqueya database.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chapters} from '../src/libro.js';
import {drawFaces} from '../src/rostrosVista.js';
import {buildFiles} from '../tools/characters.mjs';
import {ordered,sorts,isOpen,forZone,lifespan,sourceFor,chapterFaces,roleName,chapterOf} from '../src/rostros.js';

const read=f=>JSON.parse(readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const db=read('HISTORICAL_CHARACTERS.json');
const links=read('CHARACTER_RELATIONSHIPS.json');
const people=db.characters;
const ids=new Set(people.map(p=>p.id));

// Chapter year ranges, from the dates the timeline already shows.
function years(zone){
  const date=chapters[chapterOf(zone)-1].date;
  if(date.startsWith('<'))return [-Infinity,Number(date.slice(1))];
  const [a,b=a]=date.split('–').map(Number);
  return [a,b];
}

test('Esquema: campos, categorías, textos bilingües y sin citas inventadas',()=>{
  assert.ok(people.length>=60,'al menos 60 rostros documentados');
  assert.equal(ids.size,people.length,'ids únicos');
  const categories=['heroe','aliado','cultural','pueblo','lider','compleja','antagonista'];
  for(const p of people){
    assert.match(p.id,/^[a-z0-9-]+$/,p.id);
    assert.ok(categories.includes(p.category),p.id);
    assert.ok(['f','m','colectivo'].includes(p.gender),p.id);
    for(const field of ['role','summary','place']){
      assert.ok(p[field].es&&p[field].en,`${p.id}.${field} bilingüe`);
    }
    assert.ok(p.summary.es.length<=300&&p.summary.en.length<=300,`${p.id} resumen cabe en la ficha`);
    for(const field of ['controversy','uncertainty','lifeNote','gameplay'])
      if(p[field])assert.ok(p[field].es&&p[field].en,`${p.id}.${field} bilingüe`);
    assert.deepEqual(p.quotes,[],`${p.id}: ninguna cita atribuida`);
    assert.ok(!/[«“"][^»”"]{25,}[»”"]/.test(p.summary.es),`${p.id}: el resumen no contiene citas largas`);
    assert.ok(p.chapters.length&&p.chapters.every(z=>Number.isInteger(z)&&z>=0&&z<=29),p.id);
  }
});

test('Fuentes: cada rostro tiene al menos una fuente conocida y los libros llevan página',()=>{
  for(const p of people){
    assert.ok(p.sources.length>0,p.id);
    for(const ref of p.sources){
      const src=db.sources[ref.key];
      assert.ok(src,`${p.id}: fuente ${ref.key}`);
      assert.ok(src.url.startsWith('https://')&&src.short,ref.key);
      if(ref.key==='CA'||ref.key==='H')assert.ok(Number.isInteger(ref.page)&&ref.anchor,`${p.id}: página y ancla`);
    }
    const entry=sourceFor(p,db.sources);
    assert.doesNotThrow(()=>new URL(entry.url),p.id);
  }
  // Wikipedia is not a cited source.
  assert.ok(Object.values(db.sources).every(s=>!/wikipedia\.org/.test(s.url)));
});

test('Cronología: nadie aparece en un capítulo fuera de su vida o actividad documentada',()=>{
  for(const p of people){
    const [a,b]=p.active;
    assert.ok(a<=b,`${p.id}: actividad ordenada`);
    if(p.born!==null)assert.ok(p.born<=a,`${p.id}: activo antes de nacer`);
    if(p.died!==null)assert.ok(b<=p.died,`${p.id}: activo después de morir`);
    if(p.born!==null&&p.died!==null)assert.ok(p.born<p.died,p.id);
    for(const z of p.chapters){
      const [from,to]=years(z);
      assert.ok(a<=to&&b>=from,`${p.id} en el capítulo ${chapterOf(z)} (${from}–${to}) fuera de ${a}–${b}`);
    }
    if(p.activeApprox)assert.ok(p.uncertainty||p.gender==='colectivo',`${p.id}: rango aproximado sin explicar`);
  }
});

test('Personas contemporáneas: solo hechos electorales, sin controversias',()=>{
  for(const p of people.filter(p=>p.contemporary)){
    assert.equal(p.controversy,null,p.id);
    assert.equal(p.category,'lider',p.id);
  }
});

test('Representación: mujeres y pueblo en varias épocas',()=>{
  const women=people.filter(p=>p.gender==='f');
  assert.ok(women.length>=12,'al menos 12 mujeres');
  const eras=new Set(women.map(p=>chapterOf(Math.min(...p.chapters))));
  assert.ok(eras.size>=6,'mujeres en al menos 6 capítulos distintos');
  assert.ok(people.filter(p=>p.category==='pueblo').length>=8,'personas comunes y colectivos');
  // Every chapter but the final satire has someone to meet.
  for(let z=6;z<29;z++)assert.ok(forZone(people,z).length>0,`capítulo ${chapterOf(z)} sin rostros`);
  assert.equal(forZone(people,29).length,0,'el capítulo XXV es sátira: solo arquetipos ficticios');
});

test('Relaciones: solo entre rostros existentes y con fuente',()=>{
  assert.ok(links.relationships.length>=40);
  for(const r of links.relationships){
    assert.ok(ids.has(r.from)&&ids.has(r.to),`${r.from} → ${r.to}`);
    assert.ok(db.sources[r.source.key],r.source.key);
    assert.ok(r.label.es&&r.label.en);
    const from=people.find(p=>p.id===r.from),to=people.find(p=>p.id===r.to);
    const overlap=from.active[0]<=(to.died??to.active[1])&&to.active[0]<=(from.died??from.active[1]);
    // Family and influence can cross generations; people who allied,
    // fought or negotiated must have been active at the same time.
    if(['conflicto','alianza','negociacion'].includes(r.kind))assert.ok(overlap,`${r.from} y ${r.to} no coinciden en el tiempo`);
  }
});

test('Orden y desbloqueo',()=>{
  for(const sort of sorts){
    const list=ordered(people,sort);
    assert.equal(list.length,people.length);
    assert.notEqual(list,people,'devuelve una copia');
  }
  const byDate=ordered(people,'date');
  for(let i=1;i<byDate.length;i++)assert.ok(byDate[i-1].active[0]<=byDate[i].active[0]);
  const duarte=people.find(p=>p.id==='juan-pablo-duarte');
  assert.equal(isOpen(duarte,14),false);
  assert.equal(isOpen(duarte,15),true);
  assert.equal(lifespan(duarte,0),'1813–?');
  assert.equal(lifespan(people.find(p=>p.id==='cotubanama'),1),'active c. 1503–1509');
  assert.equal(roleName(people.find(p=>p.id==='anacaona'),0),'Heroína');
  const card=chapterFaces(people,15);
  assert.ok(card.names.length>=1&&card.names.join(' · ').length<=48);
  assert.equal(card.names.length+card.more,card.total);
});

test('La ficha se dibuja para cada rostro, abierto o cerrado, en ambos idiomas',()=>{
  const drawn=[];
  const c={beginPath(){},arc(){},fill(){},set fillStyle(v){}};
  const kit={c,rect(){},panel(){},
    text(str,x,y,size){assert.equal(typeof str,'string');assert.ok(!str.includes('undefined'),str);drawn.push({str,x,y,size});},
    pick:null};
  for(const lang of [0,1]){
    kit.pick=(a,b)=>lang?b:a;
    for(const reach of [5,29])for(const page of [0,1])for(let i=0;i<people.length;i++){
      const s={lang,large:false,faceList:ordered(people,'date'),faceIndex:i,faceSort:0,facePage:page,reach,seenFaces:new Set(),faceSources:db.sources};
      drawn.length=0;
      drawFaces(s,kit);
      // Text stays inside the panel and above the footer.
      for(const d of drawn)assert.ok(d.y>=10&&d.y<=352,`${people[i].id}: «${d.str}» en y=${d.y}`);
    }
  }
});

test('Los documentos derivados están al día con la base',()=>{
  for(const [name,content] of Object.entries(buildFiles()))
    assert.equal(readFileSync(new URL('../'+name,import.meta.url),'utf8'),content,name+': ejecuta node tools/characters.mjs');
});
