// Animated life over the painted backdrops: fire and smoke on burning houses,
// cooking smoke, chimneys, water glints, lamps, beacons, mist, waving cloth
// and falling leaves. Coordinates are in the painting's space (384 px tall,
// before the camera transform), like the walkers in vida.js. With reduced
// motion the callers pass t = 0 and every effect holds still.
const fract=v=>v-Math.floor(v);
const noise=i=>fract(Math.sin(i*127.1+311.7)*43758.5453);

// A soft pixel puff: two crossed rectangles read as a round blob at this size.
function blob(c,x,y,r){
  x=Math.round(x);y=Math.round(y);r=Math.max(1,Math.round(r));
  const q=Math.max(1,Math.round(r*.62));
  c.fillRect(x-r,y-q,2*r,2*q);
  c.fillRect(x-q,y-r,2*q,2*r);
}

// Work from the unlit painting. A roof profile in painting coordinates
// separates the moving tips from the fixed rafters and glowing interior.
const fireLayers=new WeakMap();
const unit=v=>Math.max(0,Math.min(1,v));
function roofHeight(roof,x){
  for(let i=2;i<roof.length;i+=2){
    if(x<=roof[i])return roof[i-1]+(roof[i+1]-roof[i-1])*(x-roof[i-2])/(roof[i]-roof[i-2]);
  }
  return roof.at(-1);
}
function fireLayer(img,x,y,w,h,roof){
  if(!globalThis.document||!img)return null;
  let cache=fireLayers.get(img);
  if(!cache)fireLayers.set(img,cache=new Map());
  const key=[x,y,w,h,...roof].join(',');
  if(cache.has(key))return cache.get(key);
  let layer=null;
  try{
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const g=canvas.getContext('2d');
    g.drawImage(img,-x,-y);
    const frame=g.getImageData(0,0,w,h),src=frame.data.slice();
    for(let i=3;i<frame.data.length;i+=4)frame.data[i]=0;
    const pixels=[];
    for(let u=0;u<w;u++){
      const ridge=roof.length ? roofHeight(roof,x+u)-y : 0;
      for(let v=0;v<h;v++){
        const i=4*(v*w+u),r=src[i],green=src[i+1],b=src[i+2];
        const edge=unit(Math.min(u,w-1-u,v,h-1-v)/8);
        const heat=unit((r-165)/55)*unit((r-b-70)/70)*unit((green-45)/40);
        // Let the red smoke around the tips move too. Taper to zero
        // before the roof so no colour can spill onto the timber.
        const free=unit((ridge-v-4)/24)*unit((r-b+5)/65)*unit((r-85)/70);
        if(edge && (heat||free))pixels.push({i,u,v,free,heat,edge});
      }
    }
    layer={canvas,g,frame,src,pixels,tick:-1};
  }catch{ /* Keep the untouched background if pixel access is unavailable. */ }
  cache.set(key,layer);
  return layer;
}
export function blaze(c,img,t,x,y,w,h,{roof=[],lift=5,glow=.18,seed=0}={}){
  const layer=fireLayer(img,x,y,w,h,roof);
  if(!layer||!layer.pixels.length)return;
  const {canvas,g,frame,src,pixels}=layer;
  // Match the cadence of the sprites. Nearby pixels share a gust, with
  // short ripples travelling up through the slower billows.
  const tick=Math.floor(t*16);
  if(tick!==layer.tick){
    const time=tick/16, d=frame.data;
    for(const {i,u,v,free,heat,edge} of pixels){
      const gust=Math.sin(time*5.3-u*.16+v*.09+seed);
      const ripple=Math.sin(time*10.7+u*.33+v*.24+seed*2);
      const dx=Math.round(free*lift*(.29*gust+.15*ripple));
      const dy=Math.round(free*lift*(.23+.56*gust+.21*ripple));
      const j=4*(Math.max(0,Math.min(h-1,v+dy))*w+Math.max(0,Math.min(w-1,u+dx)));
      const light=1+heat*glow*(.22+.51*gust+.27*ripple);
      d[i]=src[j]*light;d[i+1]=src[j+1]*light;d[i+2]=src[j+2]*light;
      d[i+3]=src[i+3]*edge*Math.max(heat,free);
    }
    g.putImageData(frame,0,0);
    layer.tick=tick;
  }
  c.drawImage(canvas,x,y);
}

// A rising plume. Puffs grow, drift with the wind and fade out.
export function smoke(c,t,x,y,{rise=90,drift=40,size=10,count=10,color='#2e2432',alpha=.5,speed=.08}={}){
  c.save();c.fillStyle=color;
  const base=c.globalAlpha;
  for(let i=0;i<count;i++){
    const p=fract(t*speed+i/count);
    const wobble=Math.sin(t*.8+i*2.1)*4*p;
    c.globalAlpha=base*alpha*Math.min(1,p*6)*(1-p);
    blob(c,x+drift*p*p+wobble,y-rise*p,size*(.45+p));
  }
  c.restore();
}
// Thin pale smoke from a cooking fire or a chimney.
export const hearth=(c,t,x,y,drift=14)=>smoke(c,t+x*.01,x,y,{rise:42,drift,size:3,count:7,color:'#e9e3da',alpha:.34,speed:.11});

// Sparks that climb from a fire and wink out.
export function embers(c,t,x,y,w,h,count=14){
  c.save();
  const base=c.globalAlpha;
  for(let i=0;i<count;i++){
    const p=fract(t*(.22+noise(i)*.2)+noise(i+9));
    c.globalAlpha=base*(1-p);
    c.fillStyle=i%3?'#ffb347':'#fff0a8';
    c.fillRect(Math.round(x+noise(i+3)*w+Math.sin(t*2+i)*6+p*22),Math.round(y+h-p*h),i%2?2:1,1);
  }
  c.restore();
}

// Sun or moon glints on water: short dashes that open and close, longer
// towards the viewer. Each glint jumps to a new spot every cycle.
export function glints(c,t,x,y,w,h,count=24,color='#fffbe0'){
  c.save();c.fillStyle=color;
  const base=c.globalAlpha;
  for(let i=0;i<count;i++){
    const phase=t*.55+noise(i);
    const cycle=Math.floor(phase),life=Math.sin(fract(phase)*Math.PI);
    const gy=y+noise(i*13+cycle)*h,depth=(gy-y)/h;
    c.globalAlpha=base*.75*life;
    c.fillRect(Math.round(x+noise(i*7+cycle)*w),Math.round(gy),Math.max(1,Math.round(life*(2+5*depth))),1);
  }
  c.restore();
}

// A warm light that breathes like a flame behind glass.
export function lamp(c,t,x,y,size,color='#ffc46b'){
  const f=.72+.16*Math.sin(t*9+x)+.12*Math.sin(t*23+y);
  const halo=c.createRadialGradient(x,y,0,x,y,size);
  halo.addColorStop(0,color);halo.addColorStop(1,'transparent');
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=.5*f;
  c.fillStyle=halo;c.fillRect(x-size,y-size,2*size,2*size);
  c.restore();
}

// An aviation beacon: on for half its period, with a small halo.
export function beacon(c,t,x,y,period=1.6){
  if(fract(t/period+noise(x)*.7)>.5)return;
  c.save();c.fillStyle='#ff5a4a';c.fillRect(Math.round(x)-1,Math.round(y)-1,3,3);
  c.restore();
  lamp(c,0,x,y,9,'#ff4a3a');
}

// Low mist drifting across a valley or a gorge.
export function haze(c,t,x,y,w,h,count=5){
  c.save();c.fillStyle='#ffffff';
  const base=c.globalAlpha;
  for(let i=0;i<count;i++){
    const px=x+fract(noise(i)+t*.006*(1+i%3))*w,py=y+noise(i+4)*h;
    c.globalAlpha=base*(.06+.04*Math.sin(t*.4+i));
    c.beginPath();c.ellipse(px,py,36+noise(i+8)*44,5+noise(i+2)*5,0,0,Math.PI*2);c.fill();
  }
  c.restore();
}

// Re-draws a painted flag or banner from the backdrop itself in thin
// slices, each nudged by a travelling wave. A flag is held at its left edge
// and ripples up and down; a hanging banner is held at the top and sways.
export function cloth(c,img,t,x,y,w,h,hanging=false){
  if(!img)return;
  c.save();c.imageSmoothingEnabled=false;
  if(hanging){
    for(let row=0;row<h;row++){
      const dx=Math.round(Math.sin(t*2.4-row*.13)*2*row/h);
      c.drawImage(img,x,y+row,w,1,x+dx,y+row,w,1);
    }
  }else{
    for(let col=0;col<w;col++){
      const dy=Math.round(Math.sin(t*4.2-col*.19)*2.6*col/w);
      c.drawImage(img,x+col,y,1,h,x+col,y+dy,1,h);
    }
  }
  c.restore();
}

// Leaves let go of a tree and tumble down.
export function leaves(c,t,x,y,w,h,count=8,colors=['#9cc63c','#d6c94a']){
  c.save();
  const base=c.globalAlpha;
  for(let i=0;i<count;i++){
    const p=fract(t*.06+noise(i));
    c.globalAlpha=base*Math.min(1,(1-p)*4);
    c.fillStyle=colors[i%colors.length];
    const tumble=Math.sin(t*3+i)>0?2:1;
    c.fillRect(Math.round(x+noise(i+5)*w+Math.sin(t*1.3+i)*14+p*34),Math.round(y+p*h),3,tumble);
  }
  c.restore();
}

// What moves on each painting. Chapter I panoramas use their scene keys
// (batey, court, falls, mangle, dawn); later chapters use the file name.
const sea=(c,t,x,y,w,h,n)=>glints(c,t,x,y,w,h,n);
const life={
  // 1605–1606: houses burned by order of the governor.
  bg_osorio(c,t,img){
    smoke(c,t,150,70,{rise:70,drift:60,size:10,count:9,color:'#3a2c3c',alpha:.3,speed:.05});
    smoke(c,t+1,418,140,{rise:80,drift:50,size:9,count:8,color:'#3a2c3c',alpha:.28,speed:.05});
    blaze(c,img,t,90,36,160,202,{roof:[90,122,158,94,250,139],lift:7,seed:1});
    blaze(c,img,t,338,125,138,91,{roof:[338,186,406,159,476,189],lift:4,seed:9});
    embers(c,t,104,34,110,75,10);
    embers(c,t+1,354,113,91,57,6);
    sea(c,t,700,214,450,70,26);
  },
  // The plantation house burns in the Saint-Domingue revolution.
  bg_revolucion(c,t,img){
    smoke(c,t,860,96,{rise:80,drift:70,size:12,count:9,color:'#2c2234',alpha:.28,speed:.05});
    blaze(c,img,t,778,78,178,160,{roof:[778,170,842,151,858,155,900,150,956,170],lift:6,seed:2});
    blaze(c,img,t,500,164,278,58,{glow:.12,seed:11});
    embers(c,t,780,70,180,90,14);
  },
  dawn(c,t){life.llegada(c,t);},
  llegada(c,t){
    sea(c,t,0,248,1152,128,40);
    glints(c,t,198,240,76,60,10,'#fff2b0');
    for(const [x,y] of [[690,212],[838,207],[975,196],[1068,207]])hearth(c,t,x,y);
  },
  batey(c,t){
    for(const [x,y] of [[205,152],[445,172],[745,170]])hearth(c,t,x,y);
    sea(c,t,330,294,770,74,20);
  },
  court(c,t){
    for(const [x,y] of [[185,138],[1030,142]])hearth(c,t,x,y);
    sea(c,t,0,300,1152,70,24);
  },
  falls(c,t){
    haze(c,t,250,230,150,40,4);
    sea(c,t,700,188,450,70,20);
  },
  mangle(c,t){sea(c,t,0,232,1152,150,34);},
  bg_bahoruco(c,t){
    hearth(c,t,246,128);
    haze(c,t,640,70,300,140,6);
    sea(c,t,470,292,130,86,8);
  },
  bg_azucar(c,t){smoke(c,t,228,40,{rise:60,drift:46,size:8,count:9,color:'#ece6df',alpha:.45,speed:.09});},
  colonia(c,t){
    sea(c,t,0,266,1152,114,36);
    glints(c,t,80,250,150,60,10,'#fff2b0');
  },
  bg_puerto(c,t){
    sea(c,t,0,286,700,96,24);
    // Bougainvillea petals drift off the fortress wall.
    leaves(c,t,850,150,110,110,9,['#e0549a','#f07ab8','#c23c7e']);
  },
  bg_aldea(c,t){
    for(const [x,y] of [[115,192],[420,200],[1075,150]])hearth(c,t,x,y);
    sea(c,t,200,332,560,46,14);
  },
  patria(c,t,img){cloth(c,img,t,586,22,77,72);},
  bg_sierra(c,t){
    for(const [x,y] of [[712,203],[790,178],[985,158]])hearth(c,t,x,y);
    haze(c,t,300,110,420,90,6);
    sea(c,t,390,340,320,40,10);
  },
  bg_aduana(c,t){
    smoke(c,t,106,176,{rise:30,drift:-90,size:7,count:10,color:'#3a3440',alpha:.5,speed:.1});
    sea(c,t,0,246,460,136,28);
  },
  mill(c,t){
    smoke(c,t,660,18,{rise:40,drift:90,size:9,count:10,color:'#efe6e2',alpha:.45,speed:.08});
    smoke(c,t+2,726,82,{rise:50,drift:70,size:7,count:9,color:'#ece2de',alpha:.4,speed:.09});
  },
  bg_poder(c,t){
    for(const [x,y] of [[432,255],[462,250],[575,236],[748,226],[1000,216]])lamp(c,t,x,y,14);
  },
  bg_puente(c,t){
    smoke(c,t,690,166,{rise:70,drift:80,size:9,count:10,color:'#2d2430',alpha:.5,speed:.07});
    sea(c,t,540,286,610,94,28);
    glints(c,t,980,270,80,90,10,'#fff2b0');
  },
  bg_prensa(c,t){
    for(const [x,y,s] of [[385,104,16],[205,196,12],[75,268,9],[560,210,8],[613,206,9],[685,197,9]])lamp(c,t,x,y,s);
  },
  bg_escuela(c,t){leaves(c,t,20,40,560,300,10);},
  bg_justicia(c,t,img){
    for(const x of [462,490,806,838])cloth(c,img,t+x*.01,x,160,24,100,true);
  },
  tower(c,t){
    for(const [x,y] of [[408,68],[508,15],[595,100],[665,118]])beacon(c,t,x,y);
    glints(c,t,880,168,110,32,12,'#e8f4ff');
  },
  bg_malecon(c,t){
    sea(c,t,0,196,420,110,30);
    glints(c,t,88,180,60,100,10,'#fff2b0');
  }
};

export function backdropLife(c,key,t,img){
  life[key]?.(c,t,img);
}

// The paintings that carry their own movement, for tests and tools.
export const animatedBackdrops=Object.freeze(Object.keys(life));
