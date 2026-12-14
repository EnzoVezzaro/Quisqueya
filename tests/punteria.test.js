import test from 'node:test';
import assert from 'node:assert/strict';
import {areas} from '../src/isla.js';
import {create,update} from '../src/conuco.js';
import {aimOf,echoes} from '../src/forja.js';

function track(){
  const g=create(areas[0]);
  let last=new Set();
  function hold(n,...buttons){
    for(let i=0;i<n;i++){
      const held=new Set(buttons),edges=new Set([...held].filter(k=>!last.has(k)));
      update(g,1/60,held,edges,()=>{});
      last=held;
    }
  }
  hold(5);
  return {g,p:g.p,hold};
}
const close=(a,b)=>Math.abs(a-b)<1e-6;

test('Sin flechas el eco sigue hacia donde mira el personaje',()=>{
  assert.deepEqual(aimOf({face:-1},new Set()),[-1,0]);
  const {g,hold}=track();
  hold(3,'throw');hold(1);
  assert.equal(g.shots.length,1);
  assert.ok(g.shots[0].vx>0&&g.shots[0].vy===0);
});

test('Arriba dispara en vertical y la diagonal combina ambos ejes',()=>{
  const {g,hold}=track();
  hold(3,'up','throw');hold(1,'up');
  const up=g.shots[0];
  assert.equal(up.vx,0);
  assert.ok(up.vy<0);
  assert.deepEqual(g.cast.aim,[0,-1]);
  g.shots=[];
  hold(30);
  hold(3,'up','right','throw');hold(1,'up','right');
  const diag=g.shots[0];
  assert.ok(close(diag.vx,-diag.vy)&&diag.vx>0);
  assert.ok(close(Math.hypot(diag.vx,diag.vy),330));
});

test('Abajo en el suelo es el disparo agachado; en el aire apunta hacia abajo',()=>{
  const p={face:1,onGround:true,swim:false};
  assert.deepEqual(aimOf(p,new Set(['down'])),[1,0]);
  assert.deepEqual(aimOf({...p,onGround:false},new Set(['down'])),[0,1]);
  const [x,y]=aimOf(p,new Set(['down','left']));
  assert.ok(close(x,-Math.SQRT1_2)&&close(y,Math.SQRT1_2));
});

test('Estrella abre su abanico alrededor de la dirección elegida',()=>{
  const g=create(areas[0]);
  g.gear.weapon=2;g.gear.rank[2]=1;g.power=.2;
  echoes(g,1/60,false,()=>{},new Set(['up']));
  const vx=g.shots.map(a=>a.vx).sort((a,b)=>a-b),vy=g.shots.map(a=>a.vy);
  assert.deepEqual(vx,[-150,0,150]);
  assert.ok(vy.every(v=>v===-330));
  g.shots=[];g.power=.2;
  echoes(g,1/60,false,()=>{},new Set());
  assert.deepEqual(g.shots.map(a=>a.vy).sort((a,b)=>a-b),[-150,0,150]);
});

test('Un eco que sube se apaga contra la roca del techo, pero cruza las repisas',()=>{
  const g=create(areas[0]);
  g.area={...g.area,tiles:['....','.#=.','....','....','....']};
  g.threats=[];
  g.shots=[
    {id:0,x:48,y:120,vx:0,vy:-330,radius:6,life:1,damage:1,hits:new Set()},
    {id:0,x:80,y:120,vx:0,vy:-330,radius:6,life:1,damage:1,hits:new Set()}];
  for(let i=0;i<12;i++)echoes(g,1/60,false,()=>{});
  assert.equal(g.shots.length,1);
  assert.equal(g.shots[0].x,80);
  assert.equal(g.echoEnds.at(-1).y,64);
});
