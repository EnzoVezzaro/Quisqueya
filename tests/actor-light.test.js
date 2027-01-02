import test from 'node:test';
import assert from 'node:assert/strict';
import {actorLight,shadowSpans,tintActor} from '../src/actorLight.js';
import {beams} from '../src/vigilancia.js';
const area={tiles:['    ','    ','#=  ','####']};
const hero=(x,y)=>({x:x-9,y:y-40,swim:false,boat:false});
test('contact shadows attach to the real surface and clip to the ledge',()=>{
  const g={area,p:hero(62,64)};
  const grounded=shadowSpans(g);assert.ok(grounded.length>0);
  assert.ok(grounded.every(s=>s.x+s.w<=64&&s.y>=64&&s.y<=66));
  g.p.y-=40;assert.ok(shadowSpans(g).every(s=>s.alpha<.35));
  g.p.boat=true;assert.deepEqual(shadowSpans(g),[]);
  g.p=hero(95,-100);assert.deepEqual(shadowSpans(g),[]);
});
test('actor tint follows actual weather, fire distance, searchlight and cover',()=>{
  const lamp={x:200,speed:1,col:0,twin:false},g={area:{lamps:[lamp]},zone:21,clock:Math.PI/2,p:hero(310,320)};
  assert.equal(beams(lamp,g.clock)[0],310);
  assert.ok(actorLight(g).direct.strength>.9);
  g.hidden=true;assert.equal(actorLight(g).direct,null);
  g.hidden=false;g.p.y=200;assert.equal(actorLight(g).direct,null);
  g.zone=9;g.area={};g.blaze={lit:1,x:300};g.p=hero(350,320);assert.ok(actorLight(g).direct.strength>.5);
  g.p.x=900;assert.equal(actorLight(g),null);
  g.zone=3;assert.ok(actorLight(g).ambient);
});
test('sprite lighting uses only source-atop bands and restores the context',()=>{
  const log=[],c={save(){log.push('save')},restore(){log.push('restore')},fillRect(...a){log.push([this.globalCompositeOperation,...a]);}};
  tintActor(c,{ambient:'#111',direct:{color:'#fff',strength:1,side:1}});
  assert.equal(log[0],'save');assert.equal(log.at(-1),'restore');assert.ok(log.slice(1,-1).every(a=>a[0]==='source-atop'));
});
