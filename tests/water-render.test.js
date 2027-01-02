import test from 'node:test';
import assert from 'node:assert/strict';
import {drawWaterCrest} from '../src/waterSurface.js';
// Integer rectangles in this renderer are rasterized on the native grid.
// Record ordered colour layers, including overlapping translucent strata.
function recording(){
  const pixels=new Map();let style,rects=[];let draw=0;
  const paint=(x,y,w,h)=>{for(let a=x;a<x+w;a++)for(let b=y;b<y+h;b++){
    const k=a+','+b;if(style.length===7)pixels.set(k,[style]);else pixels.set(k,[...(pixels.get(k)||[]),style]);
  }};
  return {pixels,get draw(){return draw},set fillStyle(v){style=v},beginPath(){rects=[]},rect(...a){rects.push(a)},fill(){draw++;rects.forEach(a=>paint(...a))},fillRect(...a){draw++;paint(...a)}};
}
function reference(c,x,y,w,time,storm,view=640){
  const first=Math.max(0,Math.floor(-x/4)*4);
  for(let i=first;i<w&&x+i<view;i+=4){
    const wave=3+Math.round(2*Math.sin(i*.085+time*3)+Math.sin(i*.17-time*4));
    c.fillStyle=storm?'#1b829f':'#26bfcd';c.fillRect(x+i,y+wave,4,7-wave);
    c.fillStyle='#c5fffb';c.fillRect(x+i,y+wave,4,2);
    if(i%16===0){
      c.fillStyle='#aaf6ff6b';c.fillRect(x+i+Math.round(Math.sin(time*3+i)*3),y+9+(i*7)%43,7+i%11,2);
      c.fillStyle='#03235372';c.fillRect(x+i,y+30+(i*31)%53,8,2);
    }
  }
}
test('batched water crest preserves all pixel layers for storm, daylight and offscreen clipping',()=>{
  for(const x of [-311,-19,0,17,637])for(const t of [0,.1,1.28,10.2])for(const storm of [false,true]){
    const a=recording(),b=recording();reference(a,x,217,627,t,storm);drawWaterCrest(b,x,217,627,t,storm);
    assert.deepEqual(a.pixels,b.pixels);assert.ok(b.draw<=a.draw+2);
  }
  const a=recording(),b=recording();reference(a,0,217,640,0,false);drawWaterCrest(b,0,217,640,0,false);assert.ok(a.draw/b.draw>4);
});
