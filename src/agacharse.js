// Four grounded poses, reversed from the current cel if Down is released.
// The last two extra cels alternate the leading foot during a low walk.
export const drop=[0,0,5,9,13,12,12];
export function duckFrame(p,reduced=false){
  if(!p.duckTime)return 0;
  if(reduced)return p.ducking?4:0;
  if(p.duckTime<.15)return 1+Math.floor(p.duckTime/.05);
  if(Math.abs(p.vx)<20)return 4;
  return [4,5,4,6][Math.floor(p.stride/12)%4];
}

// Per-costume shadow, midtone, light, hem, shoes. Row order follows
// generaciones. A dash in the hem column denotes trousers.
const outfits=[
  '9d1641 e33635 ff8054 fff1b7 f4974a',
  '103053 14618a 38b3c3 - 8b4428',
  '890829 d51831 ff4845 ffd77c 903e23',
  '1a1636 2e3162 51528c - 823420',
  'c26a4c ffd491 fffbd1 f34640 373059',
  'a74d39 ffca80 fff8c6 - 39305f',
  '201448 3e2965 68448b ffeac4 302654',
  '28152c 503046 854651 - 672d36',
  'ae503a f5aa71 fff1bc ffd884 3c2340',
  '1e163c 362756 5d4c82 - 512c35',
  '760930 b8153a ef3349 ff7050 302549',
  '221536 46284b 724059 - 302248',
  '142053 284298 4374d1 - 32203f',
  '151852 24418f 4276d5 - fff4df',
  '171239 32265b 534887 - ffedf1'
].map(line=>line.split(' ').map(v=>v==='-'?null:'#'+v));
const ink='#140d27';
// Hip height, rear knee, front knee, rear and front ankle X relative to pivot.
const bends=[
  null,null,[14,-10,8,10,13,-13,10],[10,-8,5,12,12,-13,10],
  [6,-6,3,13,11,-13,10],[7,-3,3,12,11,-7,11],[7,-7,3,9,12,-13,5]
];

// Paint bent legs on the native grid, then attach the original upper-body
// pixels. No scaling or rotation. The soles stay on row 49 of every cell.
export function legs(c,hero,frame){
  const [dark,base,light,trim,shoe]=outfits[hero];
  const [hip,bx,by,fx,fy,back,front]=bends[frame];
  const bare=trim||hero===1||hero===5;
  function stroke(x,y,u,v,width,color){
    c.fillStyle=color;
    const n=Math.max(1,Math.abs(x-u),Math.abs(y-v)),r=width>>1;
    for(let i=0;i<=n;i++){
      const a=Math.round(x+(u-x)*i/n),b=-Math.round(y+(v-y)*i/n);
      if(!r)c.fillRect(a,b,1,1);
      else{
        const corner=width===7?2:1;
        c.fillRect(a-r,b-r+corner,width,width-corner*2);
        c.fillRect(a-r+corner,b-r,width-corner*2,width);
      }
    }
  }
  function boot(x){
    stroke(x,2,x+4,2,3,ink);
    stroke(x,4,x+1,3,3,ink);
    stroke(x,3,x+3,2,1,shoe);
    stroke(x,2,x+2,2,1,shoe);
    stroke(x-1,1,x+4,1,1,ink);
    if(hero>=13)stroke(x,3,x+1,3,1,'#ee4152');
  }
  function limb(x,y,kx,ky,shade,fill,edge){
    stroke(x,y,kx,ky,7,ink);
    stroke(x,y,kx,ky,5,shade);
    stroke(x,y+1,kx,ky+1,3,fill);
    stroke(x,y+2,kx,ky+2,1,edge);
  }
  // Fold the trailing leg flat. The forward knee rises above the belt.
  function calf(x,kx,ky,rear){
    stroke(x,4,kx,ky,5,ink);
    stroke(x,4,kx,ky,3,bare?'#aa4d32':dark);
    stroke(x-1,4,kx-1,ky,1,bare?'#ffa75c':rear?base:light);
    if(!bare)stroke(x,6,kx,ky,3,rear?dark:base);
  }
  calf(back,bx,by,true);
  if(hero===0)limb(-4,hip,bx,by,'#7a2b2c','#cd5d35','#ff9148');
  else limb(-4,hip,bx,by,dark,dark,base);
  boot(back);
  calf(front,fx,fy,false);
  boot(front);
  if(hero===0||hero===1||hero===5){
    limb(0,hip,fx,fy,'#9b3f2b','#f08041','#ffb65a');
    limb(-2,hip,fx-5,fy,dark,base,light);
  }else limb(-1,hip,fx,fy,dark,base,light);
  if(!trim)return;
  // Pleats follow the high knee. Longer skirts fan over the back calf.
  const short=hero===0,hem=Math.max(2,hip-(short?4:10));
  const left=short?-8:-11,right=short?fx-4:fx+1;
  for(let x=left;x<=right;x++){
    const u=(x-left)/(right-left),rise=Math.max(0,(u-.38)/.62);
    const top=Math.round(hip+3+rise*(fy-hip)-Math.max(0,-5-x)*.8);
    const low=Math.round(hem+rise*(fy-hem-2)+Math.max(0,-6-x)*.55);
    for(let y=low;y<=top;y++){
      const fold=(x-left+Math.floor((y-low)*.65))%8;
      const color=y===low||y===top||x===left||x===right?ink:y===low+1?trim:
        fold<2||y===low+2?dark:fold===4||fold===5?light:base;
      stroke(x,y,x,y,1,color);
    }
  }
}

// Cache each requested cel once. Source rows 0–14 contain the playable
// cast. Yaí has a separate set of charge and open-palm frames.
const caches=new WeakMap();
export function duckActor(c,sheet,hero,x,feet,face,frame,release){
  // One cache per sheet: an outfit's dressed sheet keeps its own cels.
  if(!caches.has(sheet))caches.set(sheet,new Map());
  const cache=caches.get(sheet);
  const key=hero*16+frame*2+Number(release);
  let tile=cache.get(key);
  if(!tile){
    tile=document.createElement('canvas');
    tile.width=64;tile.height=52;
    const ctx=tile.getContext('2d');
    ctx.translate(32,50);
    const col=hero===0?(release?5:2):(release?7:6);
    const cut=frame===1?52:32;
    if(frame>1)legs(ctx,hero,frame);
    ctx.drawImage(sheet,col*64,hero*52,64,cut,-32,-50+drop[frame],64,cut);
    cache.set(key,tile);
  }
  c.save();
  c.translate(Math.round(x),Math.round(feet));
  c.scale(face,1);
  c.drawImage(tile,-32,-50);
  c.restore();
}
