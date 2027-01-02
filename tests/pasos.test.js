import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chapters} from '../src/libro.js';
import {campaign} from '../src/siglos.js';
import {create,serialize} from '../src/conuco.js';
import {patrol,rows} from '../src/pasos.js';
import {companion,encounterArt} from '../src/estampas.js';

const stages=campaign(chapters);

test('Las patrullas y el tráfico pisan suelo firme. Solo las aves y el ratero saltan',()=>{
  const roles=new Set();
  for(const [i,area] of stages.entries()){
    const z=i+6,g=create(area,z);
    assert.equal(g.threats.filter(q=>q.line?.length===2).length,1);
    for(const q of g.threats){
      roles.add(q.role);
      assert.ok(q.role in rows);
      if(z<25)assert.notEqual(q.role,'moto');
      if(z<28)assert.notEqual(q.role,'streamer');
      if(q.elite)assert.ok(rows[q.role]<8);
      for(let tick=0;tick<400;tick++){
        patrol(q,tick/60,z,g.p.x);
        if(['paper','perro','ratero'].includes(q.role))continue;
        assert.equal(q.y,q.floor);
        const col=Math.floor((q.x+q.offset)/32);
        assert.equal(area.tiles[q.y/32][col],'#',area.name[0]);
        assert.notEqual(area.tiles[q.y/32-1][col],'#',area.name[0]);
      }
    }
    g.cleared=21;
    const copy=create(area,z,serialize(g));
    assert.deepEqual(copy.threats.map(q=>q.role),g.threats.map(q=>q.role));
    const dogs=g.threats.slice(6);
    assert.ok(dogs.every(q=>q.pit&&q.pattern===2&&area.tiles[10][Math.floor(q.x/32)]!=='#'),'los perros extra saltan sobre un hueco');
    assert.deepEqual(copy.threats.map(q=>q.dead),[true,false,true,false,true,false,...dogs.map(()=>false)]);
  }
  // The paper row is only the guardian's thrown letters now; the thief replaces it on patrol.
  // The parrot is a friend now: Spanish war dogs take its place as the leaper.
  assert.deepEqual(roles,new Set(Object.keys(rows).filter(r=>r!=='paper'&&r!=='parrot')));
  assert.ok(roles.has('perro'));
});

test('Cuatro poses por papel con el mismo anclaje de pies que el personaje jugable',()=>{
  const png=readFileSync(new URL('../public/assets/pasos.png',import.meta.url));
  const frames=new Set();
  const ctx={save(){},restore(){},translate(){},scale(){},fillRect(){},rotate(){},beginPath(){},arc(){},stroke(){},moveTo(){},lineTo(){},quadraticCurveTo(){},ellipse(){},
    drawImage(img,x,y,w,h,dx,dy){
      if(w!==64)return;
      assert.ok(x>=0&&y>=0&&x+w<=png.readUInt32BE(16)&&y+h<=png.readUInt32BE(20));
      assert.deepEqual([dx,dy,h],[-32,-50,52]);
      frames.add(y/52*4+x/64);
    }
  };
  for(const role of Object.keys(rows))for(let i=0;i<4;i++){
    const q={role,pattern:['parrot','paper','ratero','perro'].includes(role)?2:0,offset:0,stride:11*i,facing:1};
    // The thief's pose follows the height of his jump: take-off, tuck, top, landing.
    if(role==='ratero'||role==='perro')Object.assign(q,{floor:320,y:320-[2,20,60,5][i],rising:i<3});
    const before=structuredClone(q);
    encounterArt(ctx,q,6,100,320,1+i/8,0);
    encounterArt(ctx,q,6,100,320,1+i/8,0);
    assert.deepEqual(q,before,'repeated rendering cannot mutate a simulated patrol');
  }
  assert.equal(frames.size,56);
});

test('La familia sigue la ruta a pie, en el aire y en canoa',()=>{
  const used=new Set();
  let index;
  const ctx={save(){},restore(){},translate(){},scale(){},
    drawImage(img,x,y){index=y/52*4+x/64;used.add(index);}
  };
  for(let z=6;z<=11;z++){
    const friend={face:1,water:true,jump:true};
    companion(ctx,z,20,320,friend,1);
    const rest=index;
    assert.equal((rest-48)%6,0);
    friend.water=false;
    companion(ctx,z,20,320,friend,1);
    assert.equal(index,rest+5);
    friend.jump=false;
    for(let frame=0;frame<4;frame++){
      companion(ctx,z,20,320,friend,(frame+4)/12);
      assert.equal(index,rest+frame+1);
    }
  }
  assert.equal(used.size,24);
});

import {paw} from '../src/alano.js';

test('Alano: apoyo sin deslizamiento y cuatro tiempos por zancada',()=>{
  const contacts=new Set();
  for(let d=0;d<32;d++){
    let grounded=0;
    for(const front of [true,false])for(const far of [true,false]){
      const a=paw(d,front,far),b=paw(d+1,front,far);
      assert.ok(a.y+2<=49);
      if(a.y===47){
        grounded++;
        if(b.y===47)assert.equal(d+a.x,d+1+b.x);
        else contacts.add(d);
      }
    }
    assert.ok(grounded>=2);
  }
  assert.equal(contacts.size,4);
});
