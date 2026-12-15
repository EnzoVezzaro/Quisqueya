import test from 'node:test';
import assert from 'node:assert/strict';
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create} from '../src/conuco.js';
import {enemyAttack,flyBolt,snatch,styles,answers} from '../src/ataques.js';
import {strikeThreat} from '../src/forja.js';
import {patrol} from '../src/pasos.js';

const areas=campaign(chapters);
const quiet=()=>{};
// A patrol of the given role standing on solid ground, the player `gap` px ahead.
function duel(zone,role,gap){
  const g=create(areas[zone-6],zone);
  const q=g.threats.find(q=>!q.elite&&q.pattern<2)||g.threats[0];
  Object.assign(q,{role,pattern:0,elite:false,offset:0,cool:0,attack:null,dead:false});
  g.p.x=q.x+gap-9;g.p.y=q.floor-40;g.p.onGround=true;
  return {g,q,x:q.x+gap,feet:q.floor};
}
function run(g,q,x,feet,seconds,p=g.p){
  const hits=[];
  for(let i=0;i<seconds*60;i++){
    enemyAttack(g,q,1/60,x,feet,quiet,h=>hits.push(h));
    flyBolt(g,q,1/60,x,p,h=>hits.push(h));
  }
  return hits;
}

test('Cada papel tiene su ataque con preparación, golpe y respuesta',()=>{
  const cases={tribute:[7,30],overseer:[9,70],customs:[11,150],rider:[15,90],patrol:[19,150],agent:[22,150],broker:[25,150],streamer:[28,60]};
  for(const [role,[zone,gap]] of Object.entries(cases)){
    const {g,q,x,feet}=duel(zone,role,gap);
    enemyAttack(g,q,1/60,x,feet,quiet,quiet);
    assert.equal(q.attack?.phase,'wind',role+' winds up first');
    assert.ok(q.aiming,role+' shows the tell');
    assert.ok(answers[styles[role].kind]);
    const hits=run(g,q,x,feet,2.2);
    assert.ok(hits.length>0,role+' lands when ignored');
  }
});

test('Golpear durante la preparación corta el ataque',()=>{
  const {g,q,x,feet}=duel(9,'overseer',70);
  enemyAttack(g,q,1/60,x,feet,quiet,quiet);
  strikeThreat(g,q,1,false,quiet);
  assert.ok(q.stun>0);
  // The step loop clears an attack while stunned.
  q.attack=null;
  const hits=run(g,q,x,feet,.5);
  assert.equal(hits.length,0);
});

test('Agacharse esquiva la bala; quedarse de pie no',()=>{
  for(const duck of [false,true]){
    const {g,q,x,feet}=duel(19,'patrol',150);
    g.p.ducking=duck;
    const hits=run(g,q,x,feet,1.8);
    assert.equal(hits.length>0,!duck);
  }
});

test('El ratero roba ámbar y lo devuelve con un extra al atraparlo',()=>{
  const {g,q}=duel(22,'ratero',10);
  g.gear.stock[2]=5;g.p.inv=0;g.p.dash=0;
  const events=[];
  assert.ok(snatch(g,q,e=>events.push(e)));
  assert.equal(g.gear.stock[2],3);
  assert.deepEqual(events,['stolen']);
  q.hp=1;
  strikeThreat(g,q,1,false,e=>events.push(e));
  assert.ok(q.dead);
  assert.ok(events.includes('recover'));
  assert.ok(g.gear.stock[2]>=6);
  // With nothing to take, he hurts like anyone else.
  const other=duel(22,'ratero',10);
  other.g.gear.stock[2]=0;
  assert.equal(snatch(other.g,other.q,quiet),false);
});

test('El ratero salta de borde a borde del hoyo sin flotar sobre el vacío',()=>{
  let checked=0;
  for(let zone=21;zone<=28;zone++){
    const g=create(areas[zone-6],zone);
    for(const q of g.threats.filter(q=>q.role==='ratero'&&q.pit)){
      const row=g.area.tiles[q.floor/32];
      let landed=0;
      for(let i=0;i<600;i++){
        g.clock=i/60;
        patrol(q,g.clock,zone,q.x+400,1/60,g);
        const left=Math.floor((q.x+q.offset-7)/32),right=Math.floor((q.x+q.offset+7)/32);
        const solid=row[left]==='#'||row[right]==='#';
        if(!solid)assert.ok(q.y<q.floor-4,`zona ${zone}: flota sobre el hoyo`);
        if(q.y===q.floor){assert.ok(solid,`zona ${zone}: aterriza en el vacío`);landed++;}
      }
      assert.ok(landed>0,'descansa en un borde');
      checked++;
    }
  }
  assert.ok(checked>0,'hay rateros en hoyos');
});

test('Tras atacar, la patrulla vuelve caminando: no se teletransporta',()=>{
  for(const pattern of [0,1]){
    const {g,q,x,feet}=duel(9,'overseer',70);
    q.pattern=pattern;
    let time=3.1,last=null,jump=0;
    for(let i=0;i<60*8;i++){
      time+=1/60;
      // The player walks away after the first lash, so the patrol resumes.
      const px=i<60*1.5?x:x+900;
      if(!enemyAttack(g,q,1/60,px,feet,quiet,quiet))patrol(q,time,9,px,1/60,g);
      if(last!==null)jump=Math.max(jump,Math.abs(q.offset-last));
      last=q.offset;
    }
    assert.ok(jump<8,`pattern ${pattern}: offset jumped ${jump.toFixed(1)} px in one frame`);
  }
});

test('Al preparar un ataque deja de agacharse',()=>{
  const {g,q,x,feet}=duel(9,'overseer',70);
  q.bracing=true;
  enemyAttack(g,q,1/60,x,feet,quiet,quiet);
  assert.equal(q.attack?.phase,'wind');
  assert.equal(q.bracing,false);
});
