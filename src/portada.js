import {surfFrames} from './bahia.js';
import {painters,lockCount,blossom} from './portadaSprites.js';

// Rasterize each indexed pose once. Every subsequent draw is an integer,
// one-to-one blit. No part of the painting is sampled by the sprite artists.
const sheets=new Map();
function sprite(c,name,pose,x=0,y=0,mirror=false){
  const key=name+':'+pose+':'+mirror;
  let tile=sheets.get(key);
  if(!tile){
    const frame=painters[name](pose);
    const {w,h,rgba}=frame;
    const bitmap=document.createElement('canvas');
    bitmap.width=w;bitmap.height=h;
    if(mirror){
      for(let row=0;row<h;row++)for(let j=0;j<Math.floor(w/2);j++){
        const a=4*(row*w+j),b=4*(row*w+w-1-j);
        for(let k=0;k<4;k++){
          const v=rgba[a+k];rgba[a+k]=rgba[b+k];rgba[b+k]=v;
        }
      }
    }
    bitmap.getContext('2d').putImageData(new ImageData(rgba,w,h),0,0);
    tile={bitmap,x:mirror?1-frame.x-w:frame.x,y:frame.y};
    sheets.set(key,tile);
  }
  c.drawImage(tile.bitmap,x+tile.x,y+tile.y);
}

// A lowered bill ends 18 pixels ahead and one below the breast.
const perch=blossom.x-18,level=blossom.y-1;
const flight=[
  [0,397,-21],[.38,421,58],[.79,465,103],[1.12,485,91],[1.45,488,94],
  [1.77,485,91],[2.08,483,95],[2.42,498,77],[2.75,500,81],
  [3.14,522,42],[3.42,542,37],[3.62,547,40],
  [3.9,perch,level],[4.28,perch,level],[4.48,perch-4,level-2],
  [4.69,perch,level],[5.04,perch,level],[5.32,535,33],
  [5.65,503,62],[5.91,487,69],[6.1,485,65],[6.38,462,96],
  [6.68,425,105],[7.07,397,68],[7.44,350,-21]
];
const drinks=[3.9,4.69];
function visitor(draw,t){
  const j=flight.findIndex(([time])=>time>t);
  if(j<1)return;
  const a=flight[Math.max(0,j-2)],b=flight[j-1],d=flight[j],e=flight[Math.min(flight.length-1,j+1)];
  const u=(t-b[0])/(d[0]-b[0]);
  // Interpolate the flight anchor only. Wing frames are always whole cels.
  const at=i=>Math.round(b[i]+.5*u*(d[i]-a[i]+u*(2*a[i]-5*b[i]+4*d[i]-e[i]+u*(3*(b[i]-d[i])+e[i]-a[i]))));
  const wing=Math.floor(t*36)%9;
  for(const start of drinks){
    const age=t-start;
    if(age>=-.21&&age<.54){
      // Hold contact without spline overshoot while the bird drinks.
      if(age>=0&&age<.34)draw('sip',wing+9,perch,level);
      else draw('sip',wing,at(1),at(2));
      return;
    }
  }
  if(t>=5.91&&t<6.05)draw('bank',t<5.98?0:1,at(1),at(2));
  else draw('hummingbird',wing,at(1),at(2),t>=6.05);
}

const beat=[0,1,2,3,4,3,2,1,2,2,2,2,2,2,2,2];
export function coverPoses(draw,time){
  const t=time%12;
  draw('surf',Math.floor(time*15)%surfFrames);
  draw('leaves',Math.floor(time*8)%18);
  draw('bough',Math.floor(time*9+6)%18);
  draw('hair',Math.floor(time*11)%lockCount);
  const feeding=drinks.find(start=>t>=start&&t<start+.34);
  draw('hibiscus',feeding?(t-feeding<.12?2:1):0);
  let gaze=t>1.1&&t<6.4?1:0;
  for(const start of [1.76,5.42,8.92,9.24]){
    const age=t-start;
    if(age>=0&&age<.17)gaze=age<.04||age>.115?2:3;
  }
  draw('eye',gaze);
  const shine=(time+2.9)%5;
  if(shine<.4)draw('shell',Math.floor(shine*20));
  // Far birds glide between short groups of beats, leaving the foreground
  // to the hummingbird for the first half of the scene.
  for(let i=0;i<3;i++){
    const age=t-5.25-i*.32;
    if(age<0||age>=5.7)continue;
    const u=age/5.7;
    const x=Math.round(318+211*u);
    const y=Math.round(96-20*u-95*u*u*u+4*Math.sin(u*7+i)+i*4);
    draw('gull',beat[Math.floor(age*12)%beat.length],x,y);
  }
  visitor(draw,t);
}

export function drawCover(c,img,time,reduced){
  c.save();
  c.translate(-Math.round((img.width-640)*.56),0);
  c.imageSmoothingEnabled=false;
  c.drawImage(img,0,0);
  if(reduced)sprite(c,'hibiscus',0);
  else coverPoses((...args)=>sprite(c,...args),time);
  c.restore();
}
