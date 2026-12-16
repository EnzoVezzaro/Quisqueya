import {fx,loop,stamp} from './estampas.js';
import {drawArt} from './ancestralArt.js';
import {granRemolino} from './amigos.js';
import {inReach,groundY,hailPath,surfY} from './temporal.js';

const TAU=Math.PI*2;
// Stable per-pixel noise: effects keep their shape between frames and tests.
const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};

// Light on water is drawn as broken, flattened rings of palette pixels. No
// gradient disc: a halo would read as a translucent box pasted over the sea.
function pool(c,x,y,rx,ry,col,alpha){
  c.save();c.fillStyle=col;
  const X=Math.round(x),Y=Math.round(y);
  for(let band=0;band<4;band++){
    const s=1-band*.21,a=alpha*(1-band*.19);
    const ex=Math.max(1,rx*s),ey=Math.max(1,ry*s);
    c.globalAlpha=a;
    for(let dx=-Math.ceil(ex);dx<=Math.ceil(ex);dx++){
      const t=dx/ex;
      if(Math.abs(t)>1)continue;
      const h=Math.round(ey*Math.sqrt(1-t*t));
      // A Bayer-style dither keeps the ring open so the water shows through.
      if(((dx+band*3)&1)&&Math.abs(dx)>ex*.45)continue;
      c.fillRect(X+dx,Y-h,1,1);
      if(h)c.fillRect(X+dx,Y+h,1,1);
    }
  }
  c.restore();
}
// Horizontal ripple ellipse built from short pixel runs, so rings on the
// water stay crisp against the painted sea.
function ripple(c,x,y,rx,ry,col,alpha=.8){
  c.save();c.globalAlpha=alpha;c.fillStyle=col;
  for(let dx=-rx;dx<=rx;dx++){
    const t=dx/rx, h=ry*Math.sqrt(Math.max(0,1-t*t));
    c.fillRect(Math.round(x+dx),Math.round(y-h),1,1);
    c.fillRect(Math.round(x+dx),Math.round(y+h),1,1);
  }
  c.restore();
}

// The sheltered stretch of sea where a family can be met. Instead of a
// rectangle it is drawn as three slanting light shafts (following the rain's
// lean) and a still turquoise pool with a breathing ripple and rising motes.
export function calmLight(c,x,r,t,reduced,floor=288){
  const time=reduced?0:t, X=Math.round(x), waterY=floor;
  const top=waterY-114, lean=8;
  c.save();
  // Rain leans into the shelter and breaks into teal flecks above the pool.
  // Discrete pixels, never a tinted rectangle laid over the scene.
  for(let i=0;i<26;i++){
    const seed=hash(i+11), col=i%4===0?'#96ffdb':'#31d8bb';
    const u=(time*(.55+seed*.4)+i*.271)%1;
    const px=X+(seed-.5)*r*2.1+u*lean;
    const py=top+u*(waterY-top-8);
    const fade=Math.min(1,(u-.1)*4)*(1-u*u);
    c.globalAlpha=fade*(.25+seed*.35);
    c.fillStyle=col;
    c.fillRect(Math.round(px),Math.round(py),1,2+(i%3));
    if(i%5===0)c.fillRect(Math.round(px)-1,Math.round(py)+3,1,1);
  }
  c.restore();
  pool(c,X,waterY,r+10,6,'#96ffdb',.35);
  pool(c,X,waterY,r*.86,4,'#31d8bb',.6);
  pool(c,X,waterY,r*.46,2,'#fffafa',.7);
  // Breathing rings, each widening and thinning out.
  for(let k=0;k<3;k++){
    const u=(time*.34+k/3)%1;
    ripple(c,X,waterY,8+u*(r+6),2+u*8,u<.5?'#96ffdb':'#31d8bb',(1-u)*.75);
  }
  // Foam flecks hugging the edge of the calm water.
  for(let i=0;i<18;i++){
    const a=i*2.399+time*.15, rr=.82+.16*hash(i+7);
    const px=X+Math.cos(a)*r*rr, py=waterY+Math.sin(a)*8*rr;
    const tw=.55+.45*Math.sin(time*4+i*1.7);
    c.globalAlpha=Math.max(.15,tw)*.8;
    c.fillStyle=i%3?'#fffafa':'#96ffdb';
    c.fillRect(Math.round(px),Math.round(py),i%4===0?2:1,1);
  }
  // Motes drift up through the light, swaying with the wind.
  for(let i=0;i<20;i++){
    const u=(time*(.13+(i%5)*.025)+i*.371)%1;
    const sway=Math.sin(i*2.1+time*.8+u*4.5);
    const px=X+sway*r*(.28+.58*u);
    const py=waterY-u*(waterY-top-4);
    const fade=Math.min(1,u*7)*(1-u*u);
    c.globalAlpha=.35+.6*fade;
    c.fillStyle=u<.35?'#fffafa':u<.7?'#96ffdb':'#31d8bb';
    if(i%4===0&&u<.82){
      c.fillRect(Math.round(px)-2,Math.round(py),5,1);
      c.fillRect(Math.round(px),Math.round(py)-2,1,5);
    } else c.fillRect(Math.round(px),Math.round(py),i%3===0?2:1,i%3===0?2:1);
  }
  c.globalAlpha=1;
}

// --- Lightning -------------------------------------------------------------
// A jagged path from the cloud belly to the target's ground point. Redrawn
// from the seed on each flicker step, like a hand-animated strike cel.
function boltPath(tx,seed,top=62,bottom=288){
  const pts=[[tx+(hash(seed)-.5)*40,top]];
  const n=12;
  for(let i=1;i<n;i++){
    const f=i/n, wob=(1-f)*17+5;
    const kink=i%3===0?1.8:1;
    pts.push([tx+(hash(seed+i*3.7)-.5)*wob*kink,top+(bottom-top)*f]);
  }
  pts.push([tx,bottom]);
  return pts;
}
function jag(c,pts,col,width){
  c.fillStyle=col;
  const o=Math.floor(width/2);
  for(let i=1;i<pts.length;i++){
    let [x0,y0]=pts[i-1];const [x1,y1]=pts[i];
    const steps=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1)|0;
    for(let s=0;s<=steps;s++){
      const x=Math.round(x0+(x1-x0)*s/steps),y=Math.round(y0+(y1-y0)*s/steps);
      c.fillRect(x-o,y,width,1);
    }
  }
}
function branch(base,seed,dir){
  const pts=[base.slice()];
  let [x,y]=base;
  for(let i=1;i<=3;i++){
    x+=dir*(4+hash(seed+i)*8);
    y+=8+hash(seed+i*2.3)*9;
    pts.push([x,y]);
  }
  return pts;
}
// Charged air before a strike: dithered embers rising in the marked strip,
// warm sparks in the cloud belly and a red ring on the ground. No hard box.
function chargeMark(c,tx,age,t,seed,reduced,floor=288){
  const pulse=.55+.45*Math.sin(t*18+seed);
  for(let y=Math.max(62,floor-216);y<floor;y++){
    const edge=Math.min(1,(floor-y)/210);
    for(let dx=-26;dx<=26;dx++){
      const center=1-Math.abs(dx)/27;
      const bayer=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]][(y+seed|0)&3][(tx+dx)&3];
      const chance=(.05+.15*center)*(.35+.65*edge)*pulse;
      if(chance*16>bayer+5){
        c.fillStyle=(dx+y)%5===0?'#ffac63':'#ff6345';
        c.fillRect(Math.round(tx+dx),y,1,1);
      }
    }
  }
  if(!reduced)for(let i=0;i<18;i++){
    const u=(t*1.9+hash(seed+i*1.7))%1;
    const dx=(hash(seed+i*5.1)-.5)*46;
    c.globalAlpha=(1-u)*.9;
    c.fillStyle=i%3?'#ffac63':'#fff1ce';
    c.fillRect(Math.round(tx+dx),Math.round(floor-2-u*178),i%4===0?2:1,i%4===0?3:2);
  }
  c.globalAlpha=1;
  // Ground ring: a flattened ellipse warning where the bolt lands.
  pool(c,tx,floor,34,5,'#ff6345',.3+.2*pulse);
  ripple(c,tx,floor,24+3*Math.sin(t*10),5+Math.sin(t*10),'#ff6345',.85);
  ripple(c,tx,floor,12+2*Math.sin(t*10+1),3,'#ffac63',.8);
  pulleyMark(c,tx,floor,pulse);
}
function pulleyMark(c,tx,y,pulse){
  c.save();c.globalAlpha=.55+.4*pulse;
  c.fillStyle='#ffed77';
  for(const s of [-1,1]){
    c.fillRect(tx+s*18,y-2,2,2);c.fillRect(tx+s*26,y-1,2,2);
    c.fillRect(tx+s*22,y-5,2,2);
  }
  c.restore();
}
function strike(c,tx,age,t,seed,reduced,floor=288){
  const local=age-1.05;
  const sub=Math.floor(local*40);
  const s=seed*13.1+sub*5.7;
  const flash=Math.max(0,1-local/.13);
  // Sky flash: brief and warm, fading in three steps.
  if(flash>0){
    c.save();c.globalAlpha=flash*.2;c.fillStyle='#fff1ce';c.fillRect(0,0,640,384);c.restore();
  }
  const after=Math.max(0,1-local/.33);
  c.save();
  c.globalAlpha=Math.max(.25,after);
  // Warm flecks along the channel: energy, not a translucent column.
  for(let i=0;i<20;i++){
    const f=(i+.5)/20,y=62+f*(floor-70);
    const xx=tx+(hash(s+i*3.1)-.5)*(34-20*f);
    c.globalAlpha=after*(.25+hash(s+i*7.7)*.5);
    c.fillStyle=i%3?'#ffac63':'#ffed77';
    c.fillRect(Math.round(xx),Math.round(y),i%4===0?2:1,1);
  }
  const pts=boltPath(tx,s,62,floor);
  // Layered light: translucent warm halo, solid amber, white-hot core.
  const fade=after<.45?.45+after:1;
  c.globalAlpha=Math.max(.18,after*.42);
  jag(c,boltPath(tx,s+3.1,62,floor),'#ff6345',13);
  c.globalAlpha=Math.max(.3,after*.62);
  jag(c,pts,'#ffac63',9);
  c.globalAlpha=fade;
  jag(c,pts,'#ffed77',5);
  jag(c,pts,'#fffafa',2);
  // Forking branches off the main channel.
  for(const [k,dir] of [[4,-1],[6,1],[8,-1]]){
    const br=branch(pts[k],s+k*2.7,dir);
    c.globalAlpha=fade*.5;jag(c,br,'#ffac63',5);
    c.globalAlpha=fade*.85;jag(c,br,'#ffed77',2);
    c.globalAlpha=fade;jag(c,br,'#fff1ce',1);
  }
  // Impact sparks thrown outward.
  if(!reduced)for(let i=0;i<14;i++){
    const u=Math.min(1,local/.3);
    const a=Math.PI+hash(seed+i)*Math.PI, d=8+u*(34+hash(seed+i*2)*38);
    c.globalAlpha=(1-u)*.9;
    c.fillStyle=i%2?'#ffed77':'#fff1ce';
    c.fillRect(Math.round(tx+Math.cos(a)*d),Math.round(floor+Math.sin(a)*d*.45-u*6),2,2);
  }
  c.restore();
  if(local<.28)fx(c,10,Math.min(7,Math.floor(local*34)),tx,floor-2,88);
  ripple(c,tx,floor,16+local*150,4+local*36,'#fff1ce',Math.max(0,after*.9));
}

// --- Hail ------------------------------------------------------------------
// A faceted hailstone with a white core and a rotating glint.
function hailstone(c,x,y,t){
  const spin=Math.floor(t*13)%2;
  for(let dy=-5;dy<=5;dy++){
    const half=5-Math.abs(dy);
    c.fillStyle='#293e72';c.fillRect(x-half-1,y+dy,half*2+3,1);
  }
  for(let dy=-4;dy<=4;dy++){
    const half=4-Math.abs(dy);
    c.fillStyle=half>1?'#729edd':'#b4dcff';c.fillRect(x-half,y+dy,half*2+1,1);
  }
  for(let dy=-2;dy<=2;dy++){
    const half=2-Math.abs(dy);
    c.fillStyle='#b4dcff';c.fillRect(x-half,y+dy,half*2+1,1);
  }
  c.fillStyle='#fffafa';c.fillRect(x-1,y-2,3,3);
  c.fillStyle='#fff1ce';
  if(spin){c.fillRect(x-1,y-4,2,1);c.fillRect(x-3,y-1,1,2);c.fillRect(x+2,y,1,2);}
  else{c.fillRect(x+1,y-3,1,1);c.fillRect(x-3,y+1,1,1);}
}
function hailForecast(c,x,y,t,reduced,g,cam){
  for(let i=-3;i<=3;i++){
    const {dx,dy,distance:end,floor}=hailPath(g,x+cam,y,i);
    // A moving dotted track down the future path of each stone.
    for(let s=14;s<end;s+=7){
      const lit=((Math.floor(s/7)+Math.floor(t*11))%3)!==0;
      if(!lit)continue;
      const px=Math.round(x+dx*s),py=Math.round(y+dy*s);
      c.fillStyle=s<44?'#729edd':'#b4dcff';
      c.fillRect(px,py,2,2);
    }
    // Landing diamond on the shore.
    const lx=Math.round(x+dx*end),ly=floor;
    const beat=.5+.5*Math.sin(t*12+i);
    for(let d=-4;d<=4;d++){
      const h=4-Math.abs(d);
      c.fillStyle=d%2?'#ff6345':'#ff9984';
      c.fillRect(lx-h,ly+d,h*2+1,1);
    }
    c.fillStyle='#fff1ce';c.fillRect(lx-1,ly-1,3,3);
    if(!reduced&&beat>.6){c.fillStyle='#ff6345';c.fillRect(lx-8,ly-1,3,1);c.fillRect(lx+6,ly-1,3,1);}
  }
  // Hail gathers into a small turning knot above the storm.
  pool(c,x,y,34,16,'#729edd',.3);
  for(let i=0;i<9;i++){
    const u=((t*.9+i/9)%1),a=i*2.4+t*5,r=26-20*u;
    c.globalAlpha=.4+.6*u;
    c.fillStyle=i%2?'#b4dcff':'#fffafa';
    c.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r*.55-6*u),2,2);
  }
  c.globalAlpha=1;
}

export function impact(c,x,floor,age,wet=false){
  const u=Math.min(1,age/.24);
  for(let i=0;i<9;i++){
    const dx=(i-4)*6*u,h=4*u*(1-u)*(5+hash(i)*12);
    c.fillStyle=wet?(i%2?'#96ffdb':'#fffafa'):(i%2?'#b77b45':'#ffd998');
    c.fillRect(Math.round(x+dx),Math.round(floor-h)-2,2,2);
  }
}

// Render each material at its own height as the front crosses a step.
// The foam cel has transparent padding above and below the painted wave.
function foamFrame(t){
  return [0,1,2,3,2,1][loop(t,8,6)];
}
const foamHeight=[.58,.61,.56,.48];
export function waveCrest(c,g,cam,worldX,dir,t,reduced,size,height){
  const frame=foamFrame(t);
  const X=Math.round(worldX-cam),Y=surfY(g,worldX);
  const center=X-dir*Math.round(size*.09);
  const crest=Y-Math.round(height*foamHeight[frame]);
  // Taper the painted back into a thin wash. Stretch the lower water
  // down a step, keeping the crest on its continuous path above it.
  const half=Math.round(size/2);
  for(let i=-half;i<half;){
    const px=center+dir*i,bed=groundY(g,px+cam);
    const back=(i+half)/size;
    const span=Math.min(half-i,back<.22?2:4);
    const left=dir>0?px:px-span+1;
    const taper=Math.min(1,back/.22);
    const h=Math.round(height*(.05+.95*taper)+Math.max(0,bed-Y)*1.6);
    c.save();c.beginPath();c.rect(left,0,span,bed);c.clip();
    stamp(c,20+frame,center,Math.max(bed,Y)+1,size,dir,h);
    c.restore();
    i+=span;
  }
  for(let i=0;i<size*.47;i++){
    const px=center-dir*(half+i-6),bed=groundY(g,px+cam);
    const u=1-i/(size*.47),foam=hash(i+Math.floor(t*9));
    const h=Math.round(u*(3+2*Math.sin(i*.22+t*7)));
    c.fillStyle='#126066';c.fillRect(px,bed-h,1,h);
    if(foam>.35){c.fillStyle=foam>.7?'#96ffdb':'#31d8bb';c.fillRect(px,bed-h-1,1,1);}
  }
  if(!reduced)for(let i=0;i<15;i++){
    const u=(t*1.6+i*.173)%1;
    const px=X+dir*u*size*(.24+hash(i)*.22);
    const py=crest+(groundY(g,px+cam)-crest)*u*u-4*u*(1-u)*(8+hash(i)*16);
    c.fillStyle=i%3?'#fffafa':'#96ffdb';
    c.fillRect(Math.round(px),Math.round(py)-2,2,2);
  }
  return crest;
}

export function stormArt(c,g,cam,reduced){
  const b=g.boss,{state,age,side}=b;
  const t=reduced?0:b.time;
  const x=b.x-cam,y=b.y,open=state==='open',calm=state==='calm';
  c.save();
  if(state==='sweep'&&age<.95){
    // The incoming swell tints the waterline only, in broken red glints.
    c.save();
    for(let i=0;i<70;i++){
      const px=(i*37+Math.floor(t*30)*11)%640, py=groundY(g,px+cam)-Math.floor(hash(i*2.3)*7);
      const tw=.35+.65*Math.abs(Math.sin(t*9+i));
      c.globalAlpha=tw*.5;c.fillStyle=i%3?'#ed3432':'#ff9984';
      c.fillRect(px,py,2+(i%3),1);
    }
    c.restore();
  }
  // The low crest follows the existing contact zone. Only the current
  // can receive echoes, and only while the turtle is in Yaí's care.
  if(state==='sweep'){
    const rise=Math.max(0,Math.min(1,(y-183)/60));
    waveCrest(c,g,cam,b.x,side,t,reduced,104,Math.round(12+rise*76));
  }
  if(open){
    // The intercepted wave keeps travelling while its lip folds into foam.
    const u=Math.min(1,age/.46);
    if(u<1&&!reduced){
      const front=b.catchX+side*55*(2*u-u*u);
      waveCrest(c,g,cam,front,side,t,false,136,Math.round(108*(1-u)**2+2));
      ripple(c,front-cam,groundY(g,front)-4,18+65*u,4+5*u,'#96ffdb',1-u);
    }
    c.save();
    c.globalAlpha=reduced?1:Math.min(1,u*2);
    // Draw water into the gyre from both banks instead of a hard rim.
    for(const sign of [-1,1])for(let i=0;i<52;i++){
      const u=i/52,dx=sign*(93-i),h=Math.round(17*u*u);
      c.fillStyle=i%4?'#126066':'#119590';
      c.fillRect(Math.round(x+dx),Math.round(y+13-h),1,h+5);
      if((i+Math.floor(t*23))%9<3){
        c.fillStyle='#96ffdb';c.fillRect(Math.round(x+dx),Math.round(y+12-h),2,1);
      }
    }
    granRemolino(c,x,y,t);
    c.restore();
  }
  if(b.hit>0||state==='break'||calm){
    const burst=b.hit>0 ? .19-b.hit : age;
    const f=burst*32;
    const bx=open?x:b.breakX-cam,by=open?y:b.breakY;
    if(f<8)fx(c,10,Math.floor(f),bx,by,72);
    if(!reduced&&burst<.42)for(let i=0;i<12;i++){
      const u=burst/.42;
      const px=bx+Math.sin(i*2.4)*u*76;
      const py=by+(groundY(g,px+cam)-by)*u-4*u*(1-u)*(8+hash(i)*28);
      c.fillStyle=i%2?'#96ffdb':'#fffafa';c.fillRect(Math.round(px),Math.round(py),3,2);
    }
  }
  if(state==='bolt')for(const target of b.targets){
    const tx=Math.round(target-cam);
    const seed=Math.abs(Math.round(target*.13))+1;
    if(age<1.05)chargeMark(c,tx,age,t,seed,reduced,groundY(g,target));
    else if(age<1.38)strike(c,tx,age,t,seed,reduced,groundY(g,target));
  }
  if(state==='fan'){
    if(!b.fired)hailForecast(c,x,y,t,reduced,g,cam);
    else if(!reduced)for(let i=0;i<8;i++){
      const a=i*2.4+t*3,r=18+((t*60+i*9)%26);
      const px=x+Math.sin(a)*r,py=y+Math.cos(a)*r*.6;
      c.globalAlpha=.5;
      c.fillStyle='#b4dcff';c.fillRect(Math.round(px),Math.round(py),2,2);
    }
    if(!b.fired){c.globalAlpha=1;}
  }
  for(const shot of b.shots){
    const px=Math.round(shot.x-cam),py=Math.round(shot.y);
    if(shot.landed){
      if(shot.landed<.24)impact(c,px,shot.floor,shot.landed,true);
      continue;
    }
    // A short icy wake tapering behind the stone.
    for(let i=1;i<=5;i++){
      const k=i/5, wx=px-shot.vx*.012*i, wy=py-shot.vy*.012*i;
      c.globalAlpha=(1-k)*.8;
      c.fillStyle=i<3?'#b4dcff':'#729edd';
      const s=i<2?2:1;
      c.fillRect(Math.round(wx),Math.round(wy),s,s);
    }
    c.globalAlpha=1;
    hailstone(c,px,py,t+px*.01);
  }
  if(open){
    for(let i=0;i<3-b.hits;i++){
      const a=t*2+i*2.094;
      const px=x+40*Math.cos(a),py=y+13*Math.sin(a)+2;
      c.fillStyle='#96ffdb';
      c.fillRect(Math.round(px)-2,Math.round(py),5,1);
      c.fillRect(Math.round(px),Math.round(py)-2,1,5);
      c.fillStyle='#fffafa';c.fillRect(Math.round(px),Math.round(py),1,1);
    }
    const boat=b.canoe-cam;
    c.save();
    if(!reduced)c.globalAlpha=Math.min(1,age*6);
    c.fillStyle='#160e26';c.fillRect(Math.round(boat)-22,b.deck-2,44,2);
    drawArt(c,'canoe',boat,b.deck,21);
    fx(c,15,2,boat,b.deck-36,43);
    c.restore();
  }
  c.restore();
}

// The turtle changes layers only when lifted from the crest. Draw it in
// front of the forearm, then let the water occlude it as it swims away.
export function rescueFront(c,g,cam,reduced){
  const b=g.boss,p=g.p;
  if(b.state==='open'){
    const u=reduced?1:Math.min(1,b.age/.24),ease=u*u*(3-2*u);
    const lip=surfY(g,b.catchX)-Math.round(108*foamHeight[foamFrame(b.catchTime)]);
    const x=b.catchX+(p.x+9+p.face*11-b.catchX)*ease;
    const y=lip+8+(p.y+27-lip-8)*ease-24*u*(1-u);
    drawArt(c,'turtle',x-cam,y,Math.round(21-5*ease),u<.5?b.side:p.face);
    return;
  }
  if(b.state!=='break'&&b.state!=='calm')return;
  const count=b.state==='calm'?4:1;
  for(let i=0;i<count;i++){
    const age=b.age-i*.18;
    if(age<0)continue;
    const {edge,dir:out,deck,delay}=b.path;
    if(!i&&age<delay){
      const k=age/delay;
      const tx=b.releaseX+(edge-b.releaseX)*k;
      const ty=b.releaseY+(deck-b.releaseY)*k*k-24*k*(1-k);
      drawArt(c,'turtle',tx-cam,ty,16,out);
      continue;
    }
    let dir=i%2?-out:out;
    const fall=i?0:Math.max(.14,Math.sqrt(Math.max(0,groundY(g,edge)-deck)/560));
    const elapsed=age-(i?0:delay);
    const u=i?1:Math.min(1,elapsed/fall),swim=Math.max(0,elapsed-fall);
    const start=i?b.releaseX:edge;
    let distance=u*36+swim*106;
    // Turn in the shallows instead of swimming up the vertical rock face.
    const bed=groundY(g,start);
    for(let d=0;d<=Math.max(36,distance)+15;d++){
      const wx=start+dir*d;
      if(wx<g.area.cols*32&&groundY(g,wx)===bed)continue;
      const limit=Math.max(0,d-15);
      const advance=Math.min(36,limit)*u+swim*106;
      if(advance>limit){distance=advance-2*limit;dir=-dir;}
      else distance=advance;
      break;
    }
    const x=start+dir*distance-cam;
    const water=groundY(g,x+cam)-5;
    const y=i?water+6:deck+(water+6-deck)*u*u;
    const dive=Math.max(0,swim-(count===1 ? .34 : .86));
    if(dive>.32)continue;
    c.save();
    c.beginPath();c.rect(x-28,0,56,water+1);c.clip();
    drawArt(c,'turtle',x,y+Math.round(dive*48),16,dir);
    c.restore();
    if(i||u===1){
      ripple(c,x,water,17,3,'#96ffdb',.8);
      if(!reduced&&swim<.24)impact(c,x,water,swim,true);
    }
  }
}

export function cue(g,lang,touch){
  const {state,fired,method}=g.boss;
  const key=touch?'B':'X',jump=touch?'A':'Z';
  const near=inReach(g);
  const messages={
    intro:['Salva a las cuatro tortugas','Save the four turtles'],
    bolt:['¡Sal de la franja roja!','Get out of the red strip!'],
    sweep:[jump+' Salta o sube al tablón',jump+' Jump or get on a platform'],
    fan:[fired?'C · Esquiva el granizo':'Mira por dónde caerá el granizo',fired?'C · Dash through hail':'Watch where the hail will fall'],
    wave:near?['¡Pulsa '+key+' ahora! Mantén para cargar',key+' Now! Hold to charge']:['En la luz, pulsa '+key+' al pasar la tortuga','Stand in teal, press '+key+' as it passes'],
    open:g.power>=1?['Suelta '+key+' al remolino o usa C en la canoa','Release '+key+' at whirlpool or dash into canoe']:
      ['Carga '+key+' al remolino o C en la canoa','Charge '+key+' at whirlpool or dash into canoe'],
    miss:['Espera en la luz y pulsa '+key+' al pasar la tortuga','Wait in the light. Press '+key+' as the turtle passes'],
    break:method==='paddle'?['¡A bordo! +2 conchas','Aboard! +2 shells']:['¡Corriente rota! +2 ámbar','Current broken! +2 amber'],
    calm:['¡Contramarea! C devuelve orbes','Undertow! C reflects orbs']
  };
  return messages[state][lang];
}
