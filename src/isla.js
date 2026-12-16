import {distantLife,flight} from './vida.js';
import {artFile} from './artFiles.js';
import {fx,loop} from './estampas.js';
// Chapter I. Coordinates below are in tiles. Runs include both endpoints.
// Land terraces, pass-through ledges and water share the game's collision grid.
const T=32, W=640, H=384;
export function coast(name,art,cols,land,shelves,spots) {
  const grid=Array.from({length:12},()=>Array(cols).fill(' '));
  for(const [a,b,y,water] of land) {
    for(let j=y;j<12;j++) grid[j].fill(water?'~':'#',a,b+1);
  }
  for(const [a,b,y] of shelves) grid[y].fill('=',a,b+1);
  const points=Object.entries(spots).flatMap(([type,pairs])=>pairs.map(([x,y])=>({type,x:x*T+16,y:y*T})));
  const tiles=grid.map(row=>row.join(''));
  return {name,art,points,tiles,cols,rows:12,spawn:{x:71,y:land[0][2]*T-40}};
}

export const areas=[
  coast(['Conuco del alba','Garden at dawn'],'batey',144,[
    [0,18,10],[19,26,9],[27,38,10],[39,47,8],[48,66,10],[67,75,9],[76,87,10],
    [88,92,8],[93,98,6],[99,104,8],[105,119,10],[120,130,9],[131,143,10]
  ],[
    [12,16,8],[19,23,6],[26,29,4],[32,36,7],[42,45,5],
    [52,56,8],[59,63,6],[68,72,4],[75,79,6],[81,85,8],
    [103,107,5],[110,114,7],[116,119,5],[122,126,7],[128,132,5],[134,138,8]
  ],{
    npc:[[5,10]],checkpoint:[[71,9]],archive:[[27,4]],exhibit:[[44,5]],
    goal:[[12,10],[22,6],[45,8],[61,6],[96,6],[130,5]],
    fruit:[[16,8],[35,7],[43,5],[70,4],[84,8],[111,7],[136,8]],
    danger:[[30,10],[54,10],[82,10],[107,10],[122,9]]
  }),
  coast(['Camino del batey','Road to the batey'],'court',169,[
    [0,12,10],[13,17,8],[18,23,6],[24,36,10],[37,41,8],[42,45,6],[46,49,4],[50,62,10],
    [63,66,8],[67,71,6],[72,75,8],[76,91,10],[92,98,8],[99,104,6],[105,112,8],
    [113,126,10],[127,131,8],[132,135,6],[136,140,4],[141,154,10],[155,159,8],[160,168,10]
  ],[
    [7,10,7],[26,29,8],[31,34,6],[36,39,4],
    [51,54,6],[56,59,8],[61,64,5],[76,79,6],[81,85,8],
    [87,90,6],[94,97,4],[105,108,4],[110,113,6],[115,118,8],
    [121,125,7],[128,130,5],[142,145,6],[147,150,8],[152,155,6],[158,161,4]
  ],{
    npc:[[4,10]],checkpoint:[[84,10]],archive:[[107,4]],
    goal:[[20,6],[47,4],[62,5],[96,4],[138,4],[160,4]],
    fruit:[[9,7],[34,6],[52,6],[78,6],[110,6],[123,7],[149,8]],
    danger:[[28,10],[44,6],[60,10],[73,8],[103,6],[120,10],[146,10]]
  }),
  coast(['Río de las garzas','Heron River'],'falls',152,[
    [0,11,9],[12,34,9,true],[35,42,8],[43,64,9,true],[65,76,9],
    [77,105,9,true],[106,111,8],[112,141,9,true],[142,151,9]
  ],[
    [9,12,7],[17,20,6],[23,26,4],[29,32,6],[38,41,5],
    [46,50,6],[54,57,5],[60,63,6],[67,70,7],[72,75,5],
    [81,84,6],[87,91,4],[95,99,6],[102,104,5],[108,111,6],
    [116,119,5],[122,125,6],[128,131,4],[134,137,6],[143,146,7]
  ],{
    npc:[[4,9]],checkpoint:[[72,9]],archive:[[89,4]],
    goal:[[19,10],[31,11],[55,10],[82,11],[102,10],[131,11]],
    fruit:[[24,4],[39,5],[47,6],[69,7],[96,6],[118,5],[135,6]],
    danger:[[25,9],[40,8],[49,9],[91,9],[109,8],[124,9],[138,9]]
  }),
  coast(['Cueva del agua','Cave of water'],'cave',168,[
    [0,14,10],[15,19,8],[20,24,6],[25,27,4],[28,36,10],[37,41,5],
    [42,55,10],[56,59,6],[60,66,10],[67,70,5],[71,83,10],[84,88,8],
    [89,94,6],[95,98,4],[99,108,10],[109,113,5],[114,120,10],[121,124,4],
    [125,135,10],[136,139,6],[140,151,10],[152,156,4],[157,167,10]
  ],[
    [8,11,7],[14,16,5],[29,31,8],[33,35,6],[43,46,7],[48,50,8],[52,54,6],
    [60,62,8],[64,66,6],[72,75,7],[78,81,8],[85,87,5],[100,103,8],[105,107,6],
    [114,116,8],[118,120,6],[126,129,7],[131,134,8],[141,143,8],[145,148,6],
    [149,151,4],[158,161,6],[163,165,8]
  ],{
    npc:[[4,10]],checkpoint:[[79,10]],archive:[[116,10]],
    goal:[[26,4],[40,5],[69,5],[96,4],[123,4],[154,4]],
    fruit:[[9,7],[30,10],[44,7],[63,10],[86,5],[106,6],[128,7],[164,8]],
    danger:[[18,8],[34,10],[51,10],[74,10],[92,6],[104,10],[133,10],[148,10]]
  }),
  coast(['Los manglares','The mangroves'],'mangle',182,[
    [0,10,9],[11,82,9,true],[83,93,9],[94,170,9,true],[171,181,9]
  ],[
    [12,16,6],[20,24,7],[27,31,5],[39,43,6],[48,53,7],[59,62,6],[69,73,6],[79,82,7],
    [86,90,6],[96,100,7],[108,111,5],[115,118,7],[124,127,5],[130,134,7],[138,142,5],
    [150,153,7],[157,161,5],[167,170,7]
  ],{
    npc:[[4,9]],checkpoint:[[88,9]],archive:[[29,5]],
    goal:[[23,9],[51,9],[75,9],[105,9],[136,9],[164,9]],
    fruit:[[15,6],[35,9],[60,6],[71,6],[89,6],[108,5],[120,9],[152,7],[159,5]],
    danger:[[31,9],[45,9],[62,9],[81,9],[98,9],[115,9],[144,9],[156,9]]
  }),
  coast(['La última ensenada','The last cove'],'storm',168,[
    [0,14,9],[15,28,9,true],[29,35,8],[36,41,6],[42,48,8],[49,68,9,true],
    [69,74,8],[75,85,9],[86,105,9,true],[106,111,8],[112,116,6],[117,121,4],
    [122,127,8],[128,147,9,true],[148,153,8],[154,167,9]
  ],[
    [9,12,7],[16,19,6],[22,25,4],[27,30,6],[43,46,4],[50,53,6],[57,60,5],
    [63,66,6],[72,75,5],[80,83,7],[87,90,6],[93,96,4],[99,102,6],
    [108,111,5],[123,126,6],[130,133,5],[136,139,6],[142,145,4],[150,153,6],[156,159,7],[164,167,7]
  ],{
    npc:[[4,9]],checkpoint:[[78,9]],archive:[[45,4]],
    goal:[[23,4],[39,6],[58,5],[94,4],[119,4],[144,4]],
    fruit:[[10,7],[29,6],[52,6],[73,5],[82,7],[110,5],[132,5],[158,7]],
    danger:[[17,9],[34,8],[47,8],[61,9],[89,9],[108,8],[125,8],[140,9],[151,8]]
  })
];

const art={};
export const dawnPanorama=()=>art.dawn;
const files=Object.fromEntries(Object.entries({batey:'batey',court:'bg_batey',falls:'bg_hills',
  cave:'isla-cave',mangle:'isla-mangle',storm:'isla-storm',
  vortice:'vortice',dawn:'llegada',soil:'terrain',bamboo:'ledges'}).map(([key,name])=>[key,artFile(name)]));

const pending=new Map(), retryAt=new Map();
function loadScene(key){
  if(art[key]||!Object.hasOwn(files,key))return;
  if(pending.has(key))return pending.get(key);
  const file=files[key];
  const task=(async()=>{
    const pic=new Image();
    pic.src='./assets/'+file;
    await pic.decode();
    // Downsample once. Discard source sheets after extracting natural ledges.
    const out=document.createElement('canvas');
    const ledge=key==='bamboo',soil=key==='soil';
    out.height=ledge?23:soil?56:H;
    out.width=ledge?298:soil?512:Math.round(pic.width*H/pic.height);
    const c=out.getContext('2d');
    if(ledge){
      c.drawImage(pic,18,66,2136,158,0,0,out.width,out.height);
      const p=c.getImageData(0,0,out.width,out.height);
      for(let i=0;i<p.data.length;i+=4) {
        if(p.data[i]>140 && p.data[i+2]>140 && p.data[i+1]<120) p.data[i+3]=0;
      }
      c.putImageData(p,0,0);
    } else if(soil) c.drawImage(pic,0,0,2172,237,0,0,512,56);
    else c.drawImage(pic,0,0,out.width,H);
    art[key]=out;
  })().finally(()=>pending.delete(key));
  pending.set(key,task);
  return task;
}

export function loadWorldArt(){
  // The opening starts at the falls. Keep its first shot and the playable garden ready.
  return Promise.all(['falls','batey','soil','bamboo','dawn','vortice'].map(loadScene));
}

export function requestIsland(key){
  if(!art[key]&&!(Date.now()<retryAt.get(key)))
    return loadScene(key)?.catch(()=>retryAt.set(key,Date.now()+15000));
}

function panorama(c,key,cam,time,life=true) {
  requestIsland(key);
  const img=art[key]||art.batey;
  if(!img) return;
  const x=Math.floor(cam*.24)+(key==='falls'?0:Math.round((img.width-W)/2));
  for(let n=Math.floor(x/img.width); n*img.width<x+W;n++) {
    c.save();
    c.translate(n*img.width-x,0);
    if(n%2){c.translate(img.width,0);c.scale(-1,1);}
    c.drawImage(img,0,0);
    if(life&&time!==undefined)distantLife(c,key,time,img);
    c.restore();
  }
  if(time!==undefined)flight(c,key,time,x);
}

function water(c,x,y,w,time,storm) {
  const grad=c.createLinearGradient(0,y,0,H);
  grad.addColorStop(0,storm?'#467fa8':'#30dac8');
  grad.addColorStop(.45,storm?'#154277':'#096994');
  grad.addColorStop(1,'#0c2249');
  c.fillStyle=grad;c.fillRect(x,y+6,w,H-y-6);
  c.save();c.beginPath();c.rect(x,y+7,w,H-y-7);c.clip();
  for(let i=Math.max(0,Math.floor(-x/82));x+i*82<W;i++){
    const xx=x+i*82;
    if(xx>x+w)break;
    // Broken shafts of light under the ripples, always below the waterline.
    for(let k=0;k<10;k++){
      const depth=7+k*6,dx=6*Math.sin(time*1.3+i+k*.38)-depth*.35;
      c.fillStyle=k<4?'#9efffa19':'#86fffa0d';
      c.fillRect(xx+Math.round(dx),y+depth,13+k,6);
    }
    fx(c,13,loop(time+i*.73,5),xx+33,y+48+Math.round(16*Math.sin(i)),27);
    fx(c,7,loop(time+i*.73,8),xx+55,y+12+Math.round(4*Math.sin(i)),15);
  }
  c.restore();
  const first=Math.max(0,Math.floor(-x/4)*4);
  for(let i=first;i<w && x+i<W;i+=4) {
    // The collision surface is the crest. Ripples only recede below it.
    const wave=3+Math.round(2*Math.sin(i*.085+time*3)+Math.sin(i*.17-time*4));
    c.fillStyle=storm?'#1b829f':'#26bfcd';
    c.fillRect(x+i,y+wave,4,7-wave);
    c.fillStyle='#c5fffb';c.fillRect(x+i,y+wave,4,2);
    if(i%16===0) {
      c.fillStyle='#aaf6ff6b';
      c.fillRect(x+i+Math.round(Math.sin(time*3+i)*3),y+9+(i*7)%43,7+i%11,2);
      c.fillStyle='#03235372';
      c.fillRect(x+i,y+30+(i*31)%53,8,2);
    }
  }
}

const cached=new WeakMap();
function strips(a) {
  if(cached.has(a)) return cached.get(a);
  const list=[];
  a.tiles.forEach((line,y)=>{
    const top=i=>line[i]==='='||a.tiles[y-1]?.[i]!==line[i];
    for(let j=0;j<line.length;) {
      const k=j++,type=line[k];
      if(type===' '||!top(k)) continue;
      while(j<line.length && line[j]===type && top(j)) j++;
      list.push([k*T,y*T,(j-k)*T,type]);
    }
  });
  cached.set(a,list);
  return list;
}
export function terrain(c,x,y,w,cave=false) {
  c.fillStyle=cave?'#1e153c':'#341a31'; c.fillRect(x,y,w,H-y);
  for(let dx=Math.max(0,Math.floor(-x/512))*512;dx<w&&x+dx<W;dx+=512) {
    const width=Math.min(512,w-dx);
    for(let dy=0;dy<H-y;dy+=56){
      const start=dy?17:0;
      c.drawImage(art.soil,0,start,width,56-start,x+dx,y+dy,width,56);
    }
  }
  const g=c.createLinearGradient(0,y,0,H);
  g.addColorStop(0,cave?'#3536c36b':'#27163800');g.addColorStop(1,'#110e29bd');
  c.fillStyle=g;c.fillRect(x,y,w,H-y);
  c.fillStyle=cave?'#a6feff':'#fff5a1'; c.fillRect(x,y,w,2);
  c.fillStyle='#190e2877';c.fillRect(x+w-4,y+2,4,H-y);
}
export function ledge(c,x,y,w) {
  const img=art.bamboo;
  c.drawImage(img,0,0,22,23,x,y,22,23);
  c.drawImage(img,44,0,w-44,23,x+22,y,w-44,23);
  c.drawImage(img,276,0,22,23,x+w-22,y,22,23);
  c.fillStyle='#ffe58b';c.fillRect(x+3,y,w-6,2);
}

export function atmosphere(c,cam,time,storm=false,cave=false) {
  if(storm){
    // Two sheets of driving rain: thin far streaks and heavier, longer near
    // drops leaning with the wind, plus brief splashes on the shore line.
    for(let i=0;i<132;i++){
      const near=i%4===0;
      const speed=near?420:300;
      const x=Math.floor(((i*113-cam*.58-time*speed)%682+682)%682)-18;
      const y=Math.floor((i*47+time*(near?392:332)+10*Math.sin(time+i))%H);
      c.fillStyle=near?'#fffdfff2':'#b4dcff8a';
      const len=near?6:4,thick=near?2:1;
      for(let k=0;k<len;k++)c.fillRect(x-k,y+k*3,thick,2);
    }
    if(time){
      for(let i=0;i<14;i++){
        const u=(time*.9+i*.137)%1;
        const x=Math.round(((i*97+13-time*60)%660+660)%660)-10;
        const y=283+Math.round(u*6);
        c.globalAlpha=(1-u)*.55;
        c.fillStyle='#96ffdb';
        c.fillRect(x-Math.round(u*5),y,Math.round(3+u*8),1);
        c.fillRect(x-2,y-1,1,1);c.fillRect(x+1,y-2,1,1);
      }
      c.globalAlpha=1;
    }
    return;
  }
  // Midground pollen or cave lights on a plane behind the paths.
  for(let i=0;i<34;i++) {
    const x=Math.floor(((i*113-cam*.58-time*7)%682+682)%682)-18;
    const y=Math.floor((i*47+time*9+10*Math.sin(time+i))%H);
    c.fillStyle=cave?'#84efffac':'#ffeaa79e';
    c.fillRect(x,y,2+i%2,2);
  }
}

// A window onto a chapter I panorama, at half scale, for menus.
export function islandScenery(c,key,x,y,w,h) {
  requestIsland(key);
  const img=art[key]||art.batey;
  if(!img)return false;
  const sw=Math.min(img.width,w*2),sx=Math.round((img.width-sw)/2);
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(img,sx,Math.max(0,250-h*2),sw,h*2,x,y,sw/2,h);
  c.restore();
  return true;
}

export function drawWorld(c,a,cam,time,boss) {
  cam=Math.round(cam);c.save();c.imageSmoothingEnabled=false;
  panorama(c,a.art,cam,time);
  const storm=a.art==='storm',cave=a.art==='cave';
  c.fillStyle=storm?'#04163325':cave?'#15133355':'#180d2c35';
  c.fillRect(0,0,W,H);
  if(boss&&art.vortice){
    c.save();
    c.globalAlpha=Math.max(0,Math.min(1,boss.state==='calm'?1-boss.age/2.4:boss.time*1.3));
    c.drawImage(art.vortice,0,0);c.restore();
  }
  atmosphere(c,cam,time,storm,cave);
  drawLand(c,a,cam,time,storm,cave);
  c.restore();
}

// The painted panorama with its life and weather, without the playable
// ground and ledges: for cinematics. The mangrove skiff stays out of the
// shot whose subject is a canoe on the same water line.
export function drawVista(c,key,cam,time){
  c.save();c.imageSmoothingEnabled=false;
  panorama(c,key,cam,time,key!=='mangle');
  c.fillStyle=key==='storm'?'#04163325':key==='cave'?'#15133355':'#180d2c35';
  c.fillRect(0,0,W,H);
  atmosphere(c,cam,time,key==='storm',key==='cave');
  c.restore();
}

export function drawLand(c,a,cam,time,storm=false,cave=false){
  c.save();c.imageSmoothingEnabled=false;
  for(const [worldX,y,w,type] of strips(a)) {
    const x=worldX-cam;
    if(x+w<0||x>=W) continue;
    if(type==='~')water(c,x,y,w,time,storm);
    else if(type==='=')ledge(c,x,y,w);
    else terrain(c,x,y,w,cave);
  }
  c.restore();
}

export function drawArrival(c,progress) {
  const f=Math.max(0,Math.min(1,progress));
  c.save();c.imageSmoothingEnabled=false;
  panorama(c,'storm',0);
  c.globalAlpha=Math.min(1,f*2.5);
  panorama(c,'dawn',270*(1-f));
  c.restore();
}
