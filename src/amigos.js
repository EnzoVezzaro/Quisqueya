// Native birds and fish are the hero's friends: a cotorra (or, before 1492,
// the island bird) keeps company overhead and fish swim alongside in the
// water. They never touch the game state and never hurt anyone. The hazards
// of chapter I are the land itself: guasábara cactus and river whirlpools.
import {figure,loop} from './estampas.js';
import {rows} from './pasos.js';
import {drawArt} from './ancestralArt.js';

// Screen position trails the hero smoothly; kept outside the saved game.
const trail=new WeakMap();

export function friends(c,g,px,py,t,reduced){
  const p=g.p,face=p.face||1;
  const goal={x:px-face*44+(reduced?0:10*Math.sin(t*1.3)),y:py-(p.swim?64:84)+(reduced?0:5*Math.sin(t*2.6))};
  const at=trail.get(g)||{...goal};
  const k=reduced?1:.08;
  const next={x:at.x+(goal.x-at.x)*k,y:at.y+(goal.y-at.y)*k};
  trail.set(g,next);
  const heading=Math.abs(goal.x-next.x)>1.5?Math.sign(goal.x-next.x):face;
  if(g.zone>=6)figure(c,rows.parrot*4+loop(t,8,4),next.x,next.y,heading);
  else drawArt(c,'bird',next.x,next.y,20,heading,t);
  if(g.zone<6&&p.swim)for(const side of [-1,1]){
    const sway=reduced?0:Math.sin(t*2+side);
    drawArt(c,'coralFish',px+side*28+sway*6,py-4+side*5,13,sway>=0?1:-1,t);
  }
}

// A low, sprawling guasábara (Caribbean prickly pear): flat pads, yellow
// spines, one flower. About 15 px of pads, matching its contact height in
// conuco.js. Pads are drawn back to front, each with its own ink ring, so
// every pad reads on its own. Ramp shifts cool in shade, warm in light.
const PAD=['#1d4438','#2f6a3c','#4f8f3f','#86b84c'];
// Centre, half width, half height, tilt: paddles fanning out from the root.
const PADS=[[0,-11,3,6,.1],[-6,-6,3,5,-.65],[6,-6,3,5,.6]];
export function guasabara(c,x,feet,t){
  const X=Math.round(x),Y=Math.round(feet);
  const px=(dx,dy,col)=>{c.fillStyle=col;c.fillRect(X+dx,Y+dy,1,1);};
  c.fillStyle='#0a0c2355';c.fillRect(X-12,Y-1,24,2);
  for(const [cx,cy,rx,ry,tilt] of PADS){
    const cs=Math.cos(tilt),sn=Math.sin(tilt);
    // Pad space: u across, w along the paddle (negative toward its tip).
    const at=(i,j)=>[i*cs+j*sn,-i*sn+j*cs];
    const inside=(u,w,g)=>(u/(rx+g))**2+(w/(ry+g))**2<=1.05;
    for(let j=-ry-2;j<=ry+2;j++)for(let i=-ry-2;i<=ry+2;i++){
      const [u,w]=at(i,j);
      if(!inside(u,w,1))continue;
      if(!inside(u,w,0)){px(cx+i,cy+j,'#1a0f1c');continue;}
      // A flat pad: dark at its base, light toward the tip, a step lighter
      // on the side facing the top-left light.
      const v=.45-w/ry*.42-(u<0?.12:0)*Math.sign(cs);
      const step=Math.max(0,Math.min(3,Math.floor(v*4+((i+j)&1?.1:-.1))));
      px(cx+i,cy+j,PAD[step]);
    }
    for(const [u,w] of [[-1,-3],[1,-1],[-1,1],[1,3],[0,-5]]){
      if(!inside(u,w,-.8))continue;
      px(cx+Math.round(u*cs-w*sn),cy+Math.round(u*sn+w*cs),'#f2e3a0');
    }
  }
  // One yellow flower on the tip of the top pad, opening and closing slowly.
  const open=loop(t,1,2);
  for(const [i,j] of [[-2,-19],[-1,-20],[0,-20],[1,-20],[2,-19],[-2,-18],[2,-18]])px(i,j,'#1a0f1c');
  for(const i of [-1,0,1])px(i,-19,open?'#f6c93c':'#e8a52c');
  if(open){px(0,-19,'#fff2b0');px(-3,-19,'#1a0f1c');px(3,-19,'#1a0f1c');}
}

// A full turn cached in native pixels. Each frame is generated row by row:
// three spiral foam arms wind into a dark throat, a broken foam lip rings the
// rim, and spray lifts off the outer wake. Pixel runs keep the cache cheap.
function eddyTile(W,H,frames,rx,ry,big){
  const list=[];
  for(let f=0;f<frames;f++){
    const tile=document.createElement('canvas');
    tile.width=W;tile.height=H;
    const c=tile.getContext('2d'),cx=W/2,cy=H/2,phase=f/frames*Math.PI*2;
    const X0=Math.ceil(cx),Y0=Math.ceil(cy);
    for(let yy=-Math.ceil(ry*1.16);yy<=Math.ceil(ry*1.16);yy++){
      let run=null,start=0;
      const flush=end=>{if(run){c.fillStyle=run;c.fillRect(Math.round(cx+start),Math.round(cy+yy),Math.max(1,end-start),1);}};
      for(let xx=-Math.ceil(rx*1.16);xx<=Math.ceil(rx*1.16);xx++){
        const u=xx/rx,v=yy/ry,r=Math.hypot(u,v);
        let col=null;
        if(r<=1.16){
          const a=Math.atan2(v,u);
          const edge=1+.045*Math.sin(3*a+phase)+.03*Math.cos(5*a-2*phase);
          const band=Math.cos(3*a+4.6*Math.pow(Math.max(r,.01),.72)+phase);
          if(r>edge+.04){
            // Loose wake: short broken arcs trailing off the rim.
            const arc=Math.sin(a*9-phase*2);
            if(arc>.35&&hash2(xx*1.3+phase*7, yy*2.1-phase*3)>.82)col='#31d8bb';
          }else if(r>edge-.075){
            const foam=Math.sin(a*11+phase*3)+Math.cos(a*17-phase);
            col=foam>.55?'#fffafa':foam>.0?'#96ffdb':'#31d8bb';
          }else if(r<.16){
            col=band>.55?'#293e72':'#160e26';
          }else if(r<.4){
            col=band>.86?'#31d8bb':band>.42?'#142449':'#123642';
          }else if(r<.72){
            col=band>.88?'#96ffdb':band>.52?'#119590':band>.12?'#126066':'#123642';
          }else{
            col=band>.74?'#96ffdb':band>.3?'#31d8bb':'#119590';
          }
        }
        if(col!==run){flush(xx);run=col;start=xx;}
      }
      flush(X0+Math.ceil(rx*1.16)+1);
    }
    // Droplets thrown off the rim, in stepped orbits.
    const drops=big?14:8;
    for(let i=0;i<drops;i++){
      const u=(f/frames+i*.381)%1,a=i*2.399+f*.31,r=(.72+.45*u);
      const px=Math.round(cx+Math.cos(a)*rx*r),py=Math.round(cy+Math.sin(a)*ry*r-2*u);
      c.fillStyle=u<.45?'#fffafa':'#96ffdb';
      c.fillRect(px,py,big?2:1,big?2:1);
    }
    list.push(tile);
  }
  return list;
}
function hash2(x,y){const v=Math.sin(x*12.9898+y*78.233)*43758.5453;return v-Math.floor(v);}
const eds={};
function eddies(key,W,H,rx,ry,big){
  return eds[key]??=eddyTile(W,H,32,rx,ry,big);
}
export function remolino(c,x,y,t){
  const list=eddies('small',68,34,27,11,false),frame=Math.floor(t*18)%32;
  c.drawImage(list[frame],Math.round(x)-34,Math.round(y)-17);
}
// The boss whirlpool is wider and denser than the river eddies, which keep
// their original footprint as hazards.
export function granRemolino(c,x,y,t){
  const list=eddies('big',136,68,55,22,true),frame=Math.floor(t*18)%32;
  c.drawImage(list[frame],Math.round(x)-68,Math.round(y)-34);
}
