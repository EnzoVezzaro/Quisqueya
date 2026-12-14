import test from 'node:test';
import assert from 'node:assert/strict';
import {backdropLife,animatedBackdrops,blaze} from '../src/fondos.js';

// A stand-in 2D context that records every rectangle and image it is asked to draw.
function recorder(){
  const log=[];
  const gradient={addColorStop(){}};
  const ctx={
    globalAlpha:1,fillStyle:'',strokeStyle:'',globalCompositeOperation:'source-over',imageSmoothingEnabled:false,
    save(){},restore(){},beginPath(){},closePath(){},fill(){log.push(['fill']);},stroke(){},
    moveTo(){},lineTo(){},arc(){},ellipse(){},rect(){},translate(){},scale(){},rotate(){},
    createRadialGradient(){return gradient;},createLinearGradient(){return gradient;},
    fillRect(x,y,w,h){log.push(['rect',x,y,w,h,ctx.globalAlpha]);},
    drawImage(...a){log.push(['image',...a.slice(1)]);},
  };
  return {ctx,log};
}
const painting={width:1152,height:384};

test('every animated backdrop draws something without throwing',()=>{
  assert.ok(animatedBackdrops.length>=20);
  for(const key of animatedBackdrops){
    const {ctx,log}=recorder();
    for(const t of [0,.5,3.7,41])backdropLife(ctx,key,t,painting);
    assert.ok(log.length>0,key+' drew nothing');
    for(const entry of log)if(entry[0]==='rect')
      assert.ok(entry.slice(1).every(Number.isFinite),key+' drew a non-finite rectangle');
  }
});

test('backdrop life is a pure function of time, so reduced motion holds still',()=>{
  for(const key of animatedBackdrops){
    const a=recorder(),b=recorder();
    backdropLife(a.ctx,key,0,painting);
    backdropLife(b.ctx,key,0,painting);
    assert.deepEqual(a.log,b.log,key+' is not deterministic');
  }
});

// Capture the actual overlay pixels before compositing with the backdrop.
function withPainting(color,fn){
  const before=globalThis.document;
  const frames=[];
  globalThis.document={createElement:()=>({getContext:()=>({
    drawImage(){},
    getImageData(x,y,w,h){
      const data=new Uint8ClampedArray(w*h*4);
      for(let i=0;i<w*h;i++)data.set([...color(i%w,Math.floor(i/w)),255],4*i);
      return {data};
    },
    putImageData({data}){frames.push(data.slice());}
  })})};
  try{return fn(frames);}finally{if(before===undefined)delete globalThis.document;else globalThis.document=before;}
}

test('both fires animate and return to identical pixels at reduced motion',()=>{
  for(const key of ['bg_osorio','bg_revolucion'])withPainting(()=>[230,150,40],frames=>{
    const img={}, {ctx}=recorder();
    const at=t=>{backdropLife(ctx,key,t,img);return frames.splice(0);};
    const still=at(0);
    assert.ok(still.length>0);
    assert.equal(at(0).length,0,'reuses the frozen frame');
    assert.notDeepEqual(at(.25),still);
    assert.deepEqual(at(0),still);
  });
});

test('tips sample the painting, tapering to stationary pixels along a sloping roof',()=>{
  withPainting((x,y)=>[240,100+y,x],frames=>{
    const {ctx}=recorder(),img={};
    const options={roof:[100,80,160,100],lift:6,glow:0};
    for(const t of [1,1.3])blaze(ctx,img,t,100,50,60,60,options);
    assert.notDeepEqual(frames[0],frames[1]);
    for(const frame of frames)for(let y=0;y<60;y++)for(let x=0;x<60;x++){
      const i=4*(60*y+x);
      const dy=frame[i+1]-100-y,dx=frame[i+2]-x;
      assert.ok(Math.abs(dy)<=6 && Math.abs(dx)<=3);
      if(y>=30+x/3)assert.equal(Math.abs(dy)+Math.abs(dx),0);
      if(!x||!y||x===59||y===59)assert.equal(frame[i+3],0);
    }
  });
});

test('cold sky and dark beams remain transparent within the fire',()=>{
  withPainting((x,y)=>x===10?[40,60,120]:y===12?[50,30,25]:[245,155,30],frames=>{
    blaze(recorder().ctx,{},1,0,0,20,20,{roof:[0,19,20,19]});
    const alpha=(x,y)=>frames[0][4*(y*20+x)+3];
    assert.equal(alpha(10,9),0);
    assert.equal(alpha(9,12),0);
    assert.equal(alpha(9,9),255);
  });
});

test('unknown keys draw nothing',()=>{
  const {ctx,log}=recorder();
  backdropLife(ctx,'no-such-painting',1,painting);
  assert.equal(log.length,0);
});
