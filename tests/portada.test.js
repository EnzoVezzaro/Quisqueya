import test from 'node:test';
import assert from 'node:assert/strict';
import {drawCover} from '../src/portada.js';

const cover={width:682,height:384};
function sample(t,reduced=false){
  const strips=[],marks=[];
  const c={
    save(){},restore(){},translate(){},
    drawImage(img,...rect){assert.equal(img,cover);strips.push(rect);},
    createRadialGradient(){return {addColorStop(){}};},
    fillRect(...args){marks.push(args);}
  };
  drawCover(c,cover,t,reduced);
  return {strips,marks};
}

test('reduced motion leaves the original cover intact at any time',()=>{
  for(const t of [0,1.6,302.4]){
    assert.deepEqual(sample(t,true),{strips:[[0,0,682,384]],marks:[]});
  }
});

test('the breeze and surf move without redrawing the face or paddle',()=>{
  const at=t=>sample(t).strips.slice(1);
  const hair=t=>at(t).filter(([x])=>x>=607);
  const sea=t=>at(t).filter(([,y])=>y>=190);
  assert.notDeepEqual(hair(0),hair(.65));
  assert.notDeepEqual(sea(0),sea(.65));
  for(let frame=0;frame<300;frame++){
    for(const [sx,sy,sw,sh,x,y,w,h] of at(frame/20)){
      assert.ok(sx>=0 && sy>=0 && sx+sw<=682 && sy+sh<=384);
      assert.ok(w>0 && h>0 && x>=0 && y>=0 && x+w<=682 && y+h<=384);
      assert.ok(x+w<=498 || x>=607);
      if(y>=196)assert.ok(x+w<=482);
    }
  }
});
