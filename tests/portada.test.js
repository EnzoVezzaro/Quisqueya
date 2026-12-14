import test from 'node:test';
import assert from 'node:assert/strict';
import {coverPoses,drawCover} from '../src/portada.js';
import {painters,lockCount,blossom} from '../src/portadaSprites.js';

const cover={width:682,height:384};
const schedule=t=>{
  const calls=[];
  coverPoses((...args)=>calls.push(args),t);
  return calls;
};

test('the cover is a single unscaled blit even with motion enabled',t=>{
  const calls=[];
  const c={
    save(){},restore(){},translate(x,y){assert.deepEqual([x,y],[-24,0]);},
    drawImage(...args){calls.push(args);}
  };
  const oldDocument=globalThis.document,oldData=globalThis.ImageData;
  t.after(()=>{globalThis.document=oldDocument;globalThis.ImageData=oldData;});
  globalThis.ImageData=class {constructor(data){this.data=data;}};
  globalThis.document={createElement:()=>({
    getContext(){return {putImageData:img=>{this.pixels=img.data;}};}
  })};
  const flower=painters.hibiscus(0);
  for(const time of [0,4.1,302.4]){
    drawCover(c,cover,time,true);
    assert.deepEqual(calls.shift(),[cover,0,0]);
    const [tile,x,y]=calls.shift();
    assert.deepEqual([x,y,tile.pixels],[flower.x,flower.y,flower.rgba]);
    assert.equal(calls.length,0);
  }
  for(let i=0;i<720;i++){
    drawCover(c,cover,i/60,false);
    assert.deepEqual(calls.shift(),[cover,0,0]);
    for(const args of calls.splice(0)){
      assert.equal(args.length,3,'only native-size sprite draws');
      const [sprite,x,y]=args;
      assert.notEqual(sprite,cover);
      assert.ok(Number.isInteger(x)&&Number.isInteger(y));
      assert.equal(sprite.pixels.length,sprite.width*sprite.height*4);
    }
  }
});

test('every pose plays, has distinct pixel art and keeps its anchor',()=>{
  const lengths={surf:180,leaves:18,bough:18,hair:18,eye:4,shell:8,hummingbird:9,sip:18,hibiscus:3,bank:2,gull:5};
  const seen=new Map();
  for(let tick=0;tick<1440;tick++){
    for(const [name,pose] of schedule(tick/60)){
      if(!seen.has(name))seen.set(name,new Set());
      seen.get(name).add(pose);
    }
  }
  for(const [name,count] of Object.entries(lengths)){
    assert.equal(seen.get(name).size,count,name);
    const pixels=new Set();
    let first;
    for(let i=0;i<count;i++){
      const {x,y,w,h,rgba}=painters[name](i);
      first??=[x,y,w,h];
      assert.deepEqual([x,y,w,h],first);
      const alpha=rgba.filter((_,j)=>j%4===3);
      assert.ok(alpha.includes(0)&&alpha.includes(255));
      assert.ok(alpha.every(v=>v===0||v===255));
      pixels.add(Buffer.from(rgba).toString('base64'));
    }
    assert.equal(pixels.size,count,name);
  }
});

test('hair stays attached at the temple, clears the ear and loops without a pose jump',()=>{
  const tip=[];
  for(let i=0;i<lockCount;i++){
    const f=painters.hair(i);
    const ink=(x,y)=>f.rgba[4*((y-f.y)*f.w+x-f.x)+3];
    assert.equal(ink(574,49),255);
    assert.equal(ink(582,85),0);
    let y=f.y;
    while(y<f.y+f.h&&!ink(661,y))y++;
    assert.ok(y<f.y+f.h);
    tip.push(y);
  }
  assert.ok(Math.max(...tip)-Math.min(...tip)>12);
  tip.forEach((y,i)=>assert.ok(Math.abs(y-tip[(i+1)%tip.length])<=6));
});

test('the hummingbird banks between profiles, clear of the buttons and face',()=>{
  const stages=new Set();
  for(let tick=0;tick<720;tick++){
    for(const [name,,x,y,left] of schedule(tick/60)){
      if(!['hummingbird','bank','sip'].includes(name))continue;
      assert.ok(y<130&&(x+20<540||y+14<61));
      stages.add(name==='bank'?'bank':left?'away':'approach');
    }
  }
  assert.deepEqual([...stages],['approach','bank','away']);
});

test('both sips place the bill on the lit flower before the turn',()=>{
  const pixel=(f,x,y)=>f.rgba[4*((y-f.y)*f.w+x-f.x)+3];
  let drinking=false,visits=0,frames=0;
  for(let tick=0;tick<720;tick++){
    const calls=schedule(tick/60);
    const sip=calls.find(([name,i])=>name==='sip'&&i>=9);
    const [,glow]=calls.find(([name])=>name==='hibiscus');
    assert.equal(!!glow,!!sip);
    if(sip){
      const [,pose,x,y]=sip;
      if(!drinking)visits++;
      frames++;
      const bill=painters.sip(pose);
      assert.equal(pixel(bill,18,1),255);
      assert.deepEqual([x+18,y+1],[blossom.x,blossom.y]);
      assert.equal(pixel(painters.hibiscus(glow),blossom.x,blossom.y),255);
    }
    drinking=!!sip;
    if(calls.some(([name])=>name==='bank'))assert.equal(visits,2);
  }
  assert.equal(visits,2);
  assert.ok(frames>=40);
});

test('the tide replaces painted whitecaps but stays off the rocks, palms and hand',()=>{
  const frames=Array.from({length:30},(_,i)=>painters.surf(i*6));
  function samples(x,y){
    return frames.map(f=>{
      const offset=4*((y-f.y)*f.w+x-f.x);
      return f.rgba.slice(offset,offset+4);
    });
  }
  for(const [x,y] of [[444,188],[411,228],[487,211]])
    assert.ok(samples(x,y).every(p=>p[3]===0));
  for(const [x,y] of [[440,209],[465,218],[494,185],[373,207],[438,223]]){
    const water=samples(x,y);
    assert.ok(water.every(p=>p[3]===255));
    assert.ok(new Set(water.map(p=>p.join(','))).size>8);
  }
  assert.deepEqual(painters.surf(180).rgba,frames[0].rgba);
});
