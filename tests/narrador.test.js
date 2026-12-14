import test from 'node:test';
import assert from 'node:assert/strict';
import {script,byId,P,acts,actOf} from '../src/guion.js';
import {createDirector,emit,update,current,split,cueTime,reset,DENSITY} from '../src/narrador.js';
import {reel,at,nextStop,relocate,opening,arrival,passage,ending} from '../src/cinematica.js';

const calm={mode:'play',zone:0,x:100,lang:0,combat:false,boss:false,airborne:false};
// Runs the director for some seconds and returns every line id that started.
function run(d,seconds,w=calm,dt=1/30){
  const started=[];
  for(let t=0;t<seconds;t+=dt){
    update(d,dt,w);
    const c=current(d);
    if(c&&c.index===0&&started.at(-1)!==c.line.id)started.push(c.line.id);
  }
  return started;
}
const line=(id,priority,extra={})=>({id,who:'memoria',priority,on:'TEST',zone:0,es:id+' es.',en:id+' en.',...extra});

test('El guion: ids únicos, dos idiomas, hablante y tipo en cada línea',()=>{
  assert.equal(byId.size,script.length);
  for(const l of script){
    assert.ok(l.es.trim()&&l.en.trim(),l.id);
    assert.ok(['hecho','lectura','ficcion'].includes(l.kind),l.id);
    assert.ok(l.who&&Number.isInteger(l.priority),l.id);
    if(l.who==='memoria')assert.ok(['pendiente','cotejado'].includes(l.review),l.id);
  }
});

test('Cada capítulo II–XXV tiene inicio, vecino, hallazgo, descanso y relevo',()=>{
  for(let z=6;z<30;z++){
    const id='c'+String(z-4).padStart(2,'0');
    for(const beat of ['inicio','vecino','hallazgo','descanso','relevo'])assert.ok(byId.has(id+'.'+beat),id+'.'+beat);
    if(z<29)assert.ok(byId.has(id+'.cierre'),id+'.cierre');
  }
  for(let z=0;z<6;z++){
    assert.ok(byId.has('c01.hallazgo.'+z)&&byId.has('c01.descanso.'+z)&&byId.has('c01.vecina.'+z));
  }
});

test('Los siete actos cubren la campaña en orden',()=>{
  assert.equal(acts.length,7);
  assert.equal(actOf(0).n,'I');assert.equal(actOf(29).n,'VII');
  for(const a of acts.slice(1))assert.ok(byId.has('acto.'+a.n));
});

test('Los personajes no citan a personas históricas y no hay comillas de cita inventadas',()=>{
  for(const l of script.filter(l=>l.who!=='memoria'))assert.doesNotMatch(l.es,/Duarte dijo|según (Duarte|Trujillo|Bosch)/);
});

test('Subtítulos: frases agrupadas, nunca más de 84 caracteres por cue',()=>{
  for(const l of script)for(const text of [l.es,l.en])for(const cue of split(text)){
    assert.ok(cue.length<=84||!cue.includes(' '),l.id+': '+cue);
    assert.ok(cueTime(cue)>=1.8&&cueTime(cue)<=7);
  }
  assert.deepEqual(split('Uno. Dos. Tres.'),['Uno. Dos. Tres.']);
});

test('Una sola línea a la vez; la de mayor prioridad va primero',()=>{
  const d=createDirector({lines:[line('a',40),line('b',70),line('c',80)],density:0});
  emit(d,'TEST',{zone:0});
  const order=run(d,30);
  assert.deepEqual(order,['c','b','a']);
});

test('No se repite: muertes, recargas y eventos duplicados',()=>{
  const d=createDirector({lines:[line('a',70)]});
  emit(d,'TEST',{zone:0});emit(d,'TEST',{zone:0});
  assert.equal(d.queue.length,1);
  run(d,10);
  assert.equal(emit(d,'TEST',{zone:0}),0);
  const again=createDirector({lines:[line('a',70)],heard:[...d.heard]});
  assert.equal(emit(again,'TEST',{zone:0}),0);
  assert.equal(emit(again,'TEST',{zone:0,replay:true}),1);
});

test('El combate pausa la narración y la retoma con calma; la de jefe sí suena',()=>{
  const d=createDirector({lines:[line('a',70),line('jefe',90,{boss:true,on:'BOSS'})]});
  emit(d,'TEST',{zone:0});
  run(d,1);
  assert.equal(current(d).line.id,'a');
  const before=d.active.t;
  run(d,3,{...calm,combat:true});
  assert.equal(current(d),null);
  assert.equal(d.active.t,before);
  run(d,1);
  assert.equal(current(d).line.id,'a');
  const d2=createDirector({lines:[line('jefe',90,{boss:true,on:'BOSS'}),line('b',70)]});
  emit(d2,'BOSS',{zone:0});emit(d2,'TEST',{zone:0});
  assert.deepEqual(run(d2,6,{...calm,boss:true}),['jefe']);
});

test('Lo opcional no empieza en el aire y caduca si el jugador se aleja',()=>{
  const place={on:'LOCATION_DISCOVERED',at:[3,5]};
  const d=createDirector({lines:[line('lugar',40,place)],density:0});
  update(d,1/30,{...calm,x:4*32,airborne:true});
  assert.equal(d.queue.length,1);
  run(d,2,{...calm,x:4*32,airborne:true});
  assert.equal(current(d),null);
  run(d,1,{...calm,x:40*32,airborne:true});
  assert.equal(d.queue.length,0);
  const late=createDirector({lines:[line('tarde',40)],density:0});
  emit(late,'TEST',{zone:0});
  run(late,20,{...calm,combat:true});
  assert.equal(late.queue.length,0,'optional lines expire');
  const story=createDirector({lines:[line('historia',80)]});
  emit(story,'TEST',{zone:0});
  run(story,30,{...calm,combat:true});
  assert.equal(story.queue.length,1,'story lines wait');
});

test('Una línea urgente corta a una opcional al final de su frase, no a mitad',()=>{
  const d=createDirector({lines:[line('larga',40,{es:'Primera frase bastante larga para ocupar un cue entero de subtítulo. Segunda frase igual de larga que la anterior para otro cue.'}),line('urgente',90,{on:'URG'})],density:0});
  emit(d,'TEST',{zone:0});
  run(d,.5);
  emit(d,'URG',{zone:0});
  const cue=current(d);
  assert.equal(cue.line.id,'larga');
  run(d,cue.length-cue.t-.1);
  assert.equal(current(d).line.id,'larga');
  run(d,3);
  assert.equal(d.log[0].id,'larga');assert.equal(d.log[0].complete,false);
  assert.equal(current(d)?.line.id,'urgente');
});

test('Densidad: Juego deja solo diálogo e historia; lo omitido se registra',()=>{
  const d=createDirector({lines:[line('a',40),line('b',70),line('c',80)],density:2});
  emit(d,'TEST',{zone:0});
  assert.deepEqual(d.queue.map(q=>q.line.id),['c']);
  assert.ok(d.skipped.has('a')&&d.skipped.has('b'));
  assert.equal(DENSITY.length,3);
});

test('Cambiar de zona descarta lo pendiente; una nueva campaña lo olvida todo',()=>{
  const d=createDirector({lines:[line('a',80)]});
  emit(d,'TEST',{zone:0});
  update(d,1/30,{...calm,zone:1});
  assert.equal(d.queue.length,0);
  d.heard.add('a');d.heard.add('opcional');
  reset(d);
  assert.equal(d.heard.size,0);
});

test('Nueva partida+: olvida la historia, recuerda los comentarios opcionales',()=>{
  const d=createDirector({heard:['c01.yuca','c02.inicio']});
  reset(d,true);
  assert.ok(d.heard.has('c01.yuca'));
  assert.ok(!d.heard.has('c02.inicio'));
});

test('Cinemáticas: la duración sale del texto de cada idioma',()=>{
  const es=reel(opening,0),en=reel(opening,1);
  assert.notEqual(es.length,en.length);
  assert.ok(es.length>55&&es.length<110,'opening lasts '+es.length);
  for(const r of [es,en])for(let i=1;i<r.cues.length;i++)assert.ok(r.cues[i].start>=r.cues[i-1].end);
  const t=es.shots[3].start+.5;
  assert.equal(at(en,relocate(es,en,t)).index,3);
  assert.ok(nextStop(es,0)>0);
  assert.equal(nextStop(es,es.length),es.length);
  assert.ok(at(es,es.length).done);
});

test('Cada pasaje entre capítulos cierra, explica y abre acto cuando toca',()=>{
  for(let z=6;z<29;z++){
    const shots=passage(z);
    assert.ok(shots.length>=2,'chapter '+z);
    reel(shots,0);reel(shots,1);
  }
  assert.equal(passage(9).at(-1).art,'act');
  assert.equal(passage(9).at(-1).lines[0],'acto.III');
  reel(arrival,0);reel(ending,1);
});

test('Los guiones y manifiestos narrativos coinciden con el guion del juego', async()=>{
  const {stale}=await import('../tools/narrativa.mjs');
  assert.deepEqual(stale(),[],'Ejecuta node tools/narrativa.mjs');
});

test('Cada línea presentada como hecho cita una fuente', ()=>{
  assert.deepEqual(script.filter(l=>l.kind==='hecho'&&!l.src).map(l=>l.id),[]);
});
