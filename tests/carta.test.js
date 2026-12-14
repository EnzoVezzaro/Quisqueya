import test from 'node:test';
import assert from 'node:assert/strict';
import {campaign,linkTick,beginLink,interact} from '../src/siglos.js';
import {create,update} from '../src/conuco.js';
import {lookout} from '../src/carta.js';
import {chapters} from '../src/libro.js';

const areas=campaign(chapters);
for(let z=19;z<=25;z++)test('Entrega al paso, miradas y refugio · '+z,()=>{
  const g=create(areas[z-6],z),q=g.threats[0];
  assert.ok(interact(g,g.goals[0],new Set(),1/60,true));
  assert.equal(interact(g,g.goals[1],new Set(),1/60,true),false);
  g.p.x=q.x-90;g.p.y=280;g.p.onGround=true;
  function cross(dir,key){
    beginLink(g);q.facing=dir;
    for(let i=0;i<50;i++)linkTick(g,new Set([key]),1/60);
    return g.link.clean;
  }
  assert.ok(cross(1));
  assert.ok(cross(-1,'down'));
  assert.ok(!cross(-1));
  g.bits=1;
  assert.ok(interact(g,g.goals[1],new Set(),1/60,true));
});

function street(z){
  const g=create(areas[z-6],z,{goals:1});
  beginLink(g);
  g.p.x=555;g.p.y=280;g.p.onGround=true;
  return g;
}

test('Una sola mirada inicia la persecución sin romper el sello',()=>{
  for(let z=19;z<=25;z++){
    const g=street(z),q=g.threats[0];
    update(g,1/60,new Set(),new Set(),()=>{});
    assert.ok(g.link.watched&&g.link.clean);
    assert.ok(q.alert>0&&q.offset<0);
    const first=q.offset;
    update(g,1/60,new Set(['down']),new Set(),()=>{});
    assert.ok(!g.link.watched&&g.link.clean);
    assert.ok(q.offset<first);
  }
});

test('Los vigías a distancia preparan su ataque al ver al mensajero y respetan la recarga',()=>{
  for(const elite of [false,true]){
    const g=street(22),q=g.threats.find(a=>elite?a.elite:a.pattern===3);
    g.p.x=q.x-90;
    const events=[];
    const tick=()=>update(g,1/60,new Set(),new Set(),e=>events.push(e));
    tick();
    assert.ok(g.link.watched&&g.link.clean);
    assert.ok(events.includes(elite?'warning':'aim'));
    for(let i=0;i<43;i++)tick();
    assert.ok(elite?q.orb:q.toss);
    assert.ok(g.link.clean);
    for(let i=0;i<75;i++)tick();
    assert.equal(events.filter(e=>e===(elite?'warning':'aim')).length,1);
  }
});

test('El guardia mantiene la luz y vuelve a atacar tras romperse el sello',()=>{
  const gradient={addColorStop(){}};
  const ctx={save(){},restore(){},translate(){},scale(){},fillRect(){},
    createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
    beginPath(){},moveTo(){},lineTo(){},fill(){}};
  for(let z=19;z<=25;z++){
    const g=street(z),q=g.threats[0],hits=[];
    for(let i=0;i<210;i++){
      update(g,1/60,new Set(),new Set(),e=>{if(e==='hit')hits.push(i);});
      if(!g.link.clean)assert.ok(lookout(ctx,g,q,300,320));
    }
    assert.equal(g.link.clean,false);
    assert.equal(hits.length,2);
    assert.ok(hits[1]-hits[0]>=105);
    assert.equal(g.bits,1);
  }
});

test('El mensajero puede ocultarse o escapar y el guardia vuelve sin saltos',()=>{
  for(let z=19;z<=25;z++){
    const hidden=street(z),g=street(z),q=g.threats[0];
    for(let i=0;i<55;i++){
      update(hidden,1/60,new Set(['down']),new Set(),()=>{});
      update(g,1/60,new Set(),new Set(),()=>{});
    }
    assert.ok(hidden.link.clean&&!hidden.threats[0].alert);
    assert.ok(q.alert>0);
    for(let i=0;i<150;i++){
      const old=q.offset;
      update(g,1/60,new Set(['left']),new Set(),()=>{});
      assert.ok(Math.abs(q.offset-old)<4);
    }
    assert.ok(!q.alert&&!q.returning);
    assert.ok(!g.link.clean);
  }
});

test('La carta va escondida en el personaje y el HUD explica cómo no ser vista',async()=>{
  const {challenge}=await import('../src/siglos.js');
  const g=create(areas[23-6],23),q=g.threats[0];
  g.p.x=q.x-90;g.p.y=280;g.p.onGround=true;q.facing=-1;
  beginLink(g);
  assert.match(challenge(g,0),/Carta oculta/);
  linkTick(g,new Set(),1/60);
  assert.ok(g.link.watched);
  assert.match(challenge(g,0),/Agáchate/);
  linkTick(g,new Set(['down']),1/60);
  assert.equal(challenge(g,0),'Agachada · no te ven');
});
