import test from 'node:test';
import assert from 'node:assert/strict';
import {areas} from '../src/isla.js';
import {create,update} from '../src/conuco.js';
import {tune} from '../src/tuning.js';
import {sprintKeys} from './browserReplay.js';

function track(){
  const g=create(areas[0]),events=[];
  let last=new Set();
  function tick(held){
    const edges=new Set([...held].filter(key=>!last.has(key)));
    update(g,1/60,held,edges,e=>events.push(e));
    last=held;
  }
  function hold(n,...buttons){
    for(let i=0;i<n;i++)tick(new Set(buttons));
  }
  hold(2);
  return {g,p:g.p,hold,tick,events};
}

test('Un toque da un impulso y se detiene sin cargar la carrera',()=>{
  const {p,hold,events}=track();
  hold(4,'dash');
  hold(1);
  assert.equal(p.vx,tune.dash);
  hold(25);
  assert.equal(p.vx,0);
  assert.equal(p.sprint,0);
  assert.equal(events.filter(e=>e==='dash').length,1);
  assert.ok(!events.includes('sprint'));
});

test('Con una dirección pulsada, C da el impulso al instante',()=>{
  const {p,hold,events}=track();
  hold(3,'right');
  hold(1,'right','dash');
  assert.equal(p.vx,tune.dash);
  assert.deepEqual(events.filter(e=>e==='dash'),['dash']);
});

test('Mantener C quieto carga la carrera sin moverse',()=>{
  const {p,hold,events}=track(),x=p.x;
  hold(30,'dash');
  assert.equal(p.x,x);
  assert.ok(p.sprint>0&&p.sprint<1);
  hold(40,'dash');
  assert.equal(p.x,x);
  assert.equal(p.vx,0);
  assert.equal(p.sprint,1);
  assert.equal(p.wake,0);
  assert.ok(!events.includes('dash'));
  assert.deepEqual(events.filter(e=>e==='sprint'),['sprint']);
});

test('Al moverse con la carga sale disparado a la velocidad cargada',()=>{
  const {p,tick,events}=track(),speeds=[];
  let frame=0;
  for(const held of sprintKeys()){
    tick(held);
    if([121,140,155,175].includes(++frame))speeds.push(p.vx);
  }
  assert.equal(speeds[0],1.55*tune.run);
  assert.equal(speeds[1],speeds[0]);
  assert.equal(speeds[2],speeds[0]);
  assert.equal(speeds[3],tune.run);
  assert.equal(p.wake,0);
  assert.deepEqual(events.filter(e=>['dash','sprint','launch'].includes(e)),['sprint','launch']);
});

test('Una carga corta lanza más despacio que una completa',()=>{
  const {p,hold}=track();
  hold(36,'dash');
  hold(1,'dash','left');
  assert.ok(p.vx<-tune.run&&p.vx>-1.55*tune.run);
  assert.equal(p.face,-1);
});

test('Soltar C quieto deja escapar la carga',()=>{
  const {p,hold,events}=track(),x=p.x;
  hold(60,'dash');
  hold(1);
  assert.equal(p.sprint,0);
  hold(5,'right');
  assert.ok(p.vx<=tune.run);
  assert.ok(p.x>x);
  assert.ok(!events.includes('dash')&&!events.includes('launch'));
});

test('Correr con C mantenido sigue acelerando',()=>{
  const {p,hold}=track();
  hold(65,'right','dash');
  assert.equal(p.sprint,1);
  assert.equal(p.vx,1.55*tune.run);
});

test('Saltar conserva la velocidad y la carga de eco sin gastar el impulso aéreo',()=>{
  const {p,g,hold}=track();
  hold(65,'right','dash','throw');
  assert.equal(g.power,1);
  hold(10,'jump','dash','throw');
  assert.ok(!p.onGround&&p.air&&!p.dash);
  assert.equal(p.vx,tune.run*1.55);
  hold(1,'jump','dash');
  assert.ok(g.shots.some(a=>a.full));
});

test('Girar, agacharse o chocar con una pared corta la carrera',()=>{
  for(const action of ['left','down','wall']){
    const {p,hold}=track();
    hold(65,'right','dash');
    assert.equal(p.sprint,1);
    if(action==='wall'){
      hold(120,'right','dash');
      assert.equal(p.vx,0);
    }else hold(1,'dash',action);
    assert.equal(p.sprint,0);
  }
});

test('Pulsar C en el aire y aterrizar manteniéndolo también carga la carrera',()=>{
  const {p,hold,events}=track();
  hold(4,'jump');
  hold(1,'jump','dash');
  assert.ok(!p.onGround);
  hold(110,'dash');
  assert.ok(p.onGround&&p.charging);
  assert.equal(p.sprint,1);
  hold(1,'dash','right');
  assert.equal(p.vx,1.55*tune.run);
  assert.ok(events.includes('launch'));
});

test('El sprint deja una estela de poses que se vacía al frenar',()=>{
  const {g,p,hold}=track();
  hold(10,'right');
  assert.equal(g.afterimages.length,0);
  hold(70,'right','dash');
  assert.equal(g.afterimages.length,13);
  const [newest,...older]=g.afterimages;
  assert.equal(newest.wx,p.x+9);
  assert.ok(older.every((s,i)=>s.wx<=(i?older[i-1].wx:newest.wx)));
  assert.equal(newest.key,'run');
  hold(30);
  assert.equal(g.afterimages.length,0);
});
