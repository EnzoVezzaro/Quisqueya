import {drawMill} from './molinos.js';
import {distantLife,flight} from './vida.js';
import {stamp} from './estampas.js';
import {artFile} from './artFiles.js';
import {drawArt} from './ancestralArt.js';

import {atmosphere,terrain,ledge} from './isla.js';
import {sceneryPlan as chapters,generations} from './generaciones.js';
export {eraCast} from './generaciones.js';

const W=640,H=384;
const scenery = new Map();
const surfaces=[];
let cast,icons,ledges;
let loading;

async function read(file) {
  const img=new Image();
  img.src='./assets/'+file;
  await img.decode();
  return img;
}

function crop(img,x,y,w,h,dw,dh,key=false) {
  const tile=document.createElement('canvas');
  tile.width=dw;tile.height=dh;
  const c=tile.getContext('2d');
  c.imageSmoothingQuality='high';
  c.drawImage(img,x,y,w,h,0,0,dw,dh);
  if(key){
    const pixels=c.getImageData(0,0,dw,dh);
    const d=pixels.data;
    for(let i=0;i<d.length;i+=4) if(Math.min(d[i],d[i+2])-d[i+1]>80) d[i+3]=0;
    c.putImageData(pixels,0,0);
  }
  return tile;
}

async function prepare() {
  const names=[...new Set(chapters.map(c=>c[0]))];
  await Promise.all(names.map(async name=>{
    const img=await read(artFile(name));
    scenery.set(name,crop(img,0,0,img.width,img.height,Math.round(H*img.width/img.height),H));
  }));
  const [walls,beams,actors,marks]=await Promise.all(['terrain','ledges','generaciones','era-icons'].map(name=>read(artFile(name))));
  ledges=await read(artFile('cornisas'));
  cast=actors;
  icons=marks;
  // Natural ground is supplied by the opening chapter.
  surfaces.push(null);
  for(const [wy,wh,by,bh] of [[240,230,289,164],[477,247,520,191]]){
    surfaces.push({
      soil:crop(walls,0,wy,2172,wh,768,84),
      beam:crop(beams,18,by,2136,bh,272,20,true)
    });
  }
  // Use the plain lower blocks for paved streets. A bright raised kerb
  // marks the exact walkable row, including on the night stages.
  const masonry=crop(walls,0,346,144,93,50,34);
  surfaces.push({soil:masonry},{soil:masonry});
}
export async function loadEraArt() {
  return loading ??= prepare();
}

// Echoes and charms follow the workshop catalog. The last four slots are
// fiber, shell, amber and the emergency food ration.
export function eraIcon(c,index,x,y,side=16) {
  if(!icons)return;
  c.save();
  c.imageSmoothingEnabled=false;
  c.drawImage(icons,index*16,0,16,16,Math.round(x-side/2),Math.round(y-side/2),side,side);
  c.restore();
}

// 64 × 52 cells. The waist is centered at 32, soles at 50.
// For moving casts use the same lower-body cycle as the uncharged run.
function cell(c,index,x,feet,face,top=0,bottom=52) {
  c.save();
  c.translate(Math.round(x),Math.round(feet));
  if(face<0)c.scale(-1,1);
  c.imageSmoothingEnabled=false;
  c.drawImage(cast,index%8*64,Math.floor(index/8)*52+top,64,bottom-top,-32,top-50,64,bottom-top);
  c.restore();
}

export function echoActor(c,z,x,y,face,frame) {
  const row=generations[z]*8;
  const casting=(frame>=4&&frame<=6)||frame===8||frame>=17;
  const flying=frame===7||frame===8;
  const upper=row+(row===0?(frame<7?frame:casting?5:2):casting?7:6);
  if(frame<7){
    const lean=row===0?0:[2,1,0,0,-2,0,-2][frame];
    cell(c,upper,x+lean*face,y,face);
    return;
  }
  const step=(frame-9)%4;
  const bob=flying?0:step%2;
  const cut=31-bob;
  if(row===0){
    c.save();
    c.beginPath();c.rect(x-36,y-50+cut,72,22);c.clip();
    drawArt(c,flying?'jump':'run',x,y,48,face,step/12);
    c.restore();
  }else cell(c,row+(flying?5:1+step),x,y,face,cut);
  cell(c,upper,x,y-bob,face,0,31);
}

const airborne={dash:0,fall:1,climb:2};
export function eraActor(c,z,x,y,face,pose,t) {
  const hero=generations[z],row=hero*8;
  if(!row)return drawArt(c,pose,x,y,48,face,t);
  if(pose in airborne)return cell(c,18*8+(hero-1)*3+airborne[pose],x,y,face);
  const frame=pose==='run'?1+Math.floor(t*12)%4:pose==='jump'?5:0;
  // Keep heels fixed while the shoulders rise on an idle breath.
  if(!frame&&Math.sin(t*4)>0){
    cell(c,row,x,y,face,30);
    cell(c,row,x,y+1,face,0,30);
  }else cell(c,row+frame,x,y,face);
}

export function eraNeighbor(c,z,x,y,face,t,variant=0) {
  if(z<=6)return drawArt(c,['farmer','elder','paddler'][(z+variant)%3],x,y,49,face,t);
  const id=15*8+z-7+variant;
  cell(c,id,x,y,face,30);
  cell(c,id,x,y+(Math.sin(t*3+z)>0?1:0),face,0,30);
}

function pole(c,x,y,wood) {
  c.fillStyle='#18162b';c.fillRect(x,y,6,H-y);
  c.fillStyle=wood?'#835042':'#59607d';c.fillRect(x+2,y,3,H-y);
  c.fillStyle=wood?'#d89053':'#a79aaa';c.fillRect(x+4,y,1,H-y);
}

const spans=new Map();
function cables(c,x,y,length,drop) {
  const key=length*100+drop;
  if(!spans.has(key)){
    const span=document.createElement('canvas');
    span.width=length;span.height=drop+2;
    const g=span.getContext('2d');
    g.fillStyle='#1a122d';
    for(let i=0;i<length;i+=2) {
      const n=i/length;
      g.fillRect(i,Math.round(drop*4*n*(1-n)),2,2);
    }
    spans.set(key,span);
  }
  c.drawImage(spans.get(key),x,y);
}

function billboard(c,x,y,i,t) {
  const hot=i%2?'#ff5483':'#41ffdd';
  pole(c,x+48,y+30,false);
  c.fillStyle='#18132a';c.fillRect(x-5,y-5,112,67);
  c.fillStyle='#5b436b';c.fillRect(x-3,y-3,108,60);
  c.fillStyle=hot;c.fillRect(x-1,y-1,104,57);
  c.fillStyle=i%2?'#7d1952':'#182e64';c.fillRect(x+1,y+1,100,53);
  c.fillStyle='#fff1c0';
  if(i%2) {
    stamp(c,11,x+25,y+46,58);
    c.fillStyle=hot;
    for(let j=0;j<5;j++) {
      const h=17+Math.round(Math.sin(j*1.8+t*3)*13);
      c.fillRect(x+49+j*9,y+40-h,6,h);
    }
  }else{
    stamp(c,12,x+21,y+48,61);
    c.fillRect(x+38,y+12,44,21);
    c.fillStyle='#42efd1';c.fillRect(x+38,y+38,32,4);
    c.fillStyle='#e92e63';c.fillRect(x+70,y+6,23,18);
    c.fillStyle='#ffffff';c.fillRect(x+80,y+9,3,7);c.fillRect(x+80,y+18,3,3);
    c.fillStyle='#244469';c.fillRect(x+41,y+16,25,5);c.fillRect(x+41,y+25,19,4);
  }
  c.fillStyle='#080c233b';
  for(let line=1;line<54;line+=3) c.fillRect(x,y+line,102,1);
}

// A second plane, behind the action. Keep the sky and the hero's outline
// clear even when fast-scrolling through cane fields or urban signs.
function detail(c,kind,cam,t) {
  c.save();
  if(kind==='paper'||kind==='ash'){
    for(let i=0;i<12;i++){
      const u=i*347-cam*.54-t*26;
      const x=Math.floor(((u%680)+680)%680)-10;
      const y=Math.floor((i*49+t*27+16*Math.sin(t+i)+384)%384);
      if(kind==='paper'){
        c.fillStyle='#ffefd392';c.fillRect(x,y,7,2+Math.round(1.5*Math.sin(t*3+i)));
        c.fillRect(x+6,y-1,3,2);
      }else{
        c.fillStyle=i%2?'#ff9940cc':'#ffe07ab8';c.fillRect(x,384-y,2,3);
      }
    }
  }else if(kind==='cane'){
    const scroll=Math.round(cam*.52);
    for(let i=Math.floor(scroll/87)-1;i<scroll/87+9;i++){
      const x=i*87-scroll;
      stamp(c,28,x,345,92,i%2?-1:1,87+Math.round(21*Math.sin(i*1.39)+2*Math.sin(t*2+i)));
    }
  }else if(kind==='screens'){
    const scroll=Math.round(cam*.55),gap=396;
    for(let i=Math.floor(scroll/gap)-1;i<=(scroll+W)/gap+1;i++){
      const x=i*gap-scroll+56;
      cables(c,x+50,149,gap,37);
      billboard(c,x,86+(i%2===0?0:35),i,t);
    }
  }
  c.restore();
}

// A window onto the chapter's panorama, at half scale, for menus.
export function eraScenery(c,z,x,y,w,h) {
  const plan=chapters[z-6],img=plan&&scenery.get(plan[0]);
  if(!img)return false;
  const sw=Math.min(img.width,w*2),sx=Math.round((img.width-sw)*plan[1]);
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(img,sx,Math.max(0,250-h*2),sw,h*2,x,y,sw/2,h);
  c.restore();
  return true;
}

export function eraBackground(c,z,cam,t,worldWidth) {
  const [file,focus,,kind]=chapters[z-6];
  const img=scenery.get(file);
  if(!img)return;
  c.save();
  c.imageSmoothingEnabled=false;
  // Travel the full remaining panorama without a reflected seam through a building.
  const progress=Math.max(0,Math.min(1,cam/(worldWidth-W)));
  const left=Math.round((img.width-W)*(focus+(1-focus)*progress));
  c.drawImage(img,-left,0);
  c.save();c.translate(-left,0);
  drawMill(c,img,file,t);
  distantLife(c,file,t,img);
  c.restore();
  flight(c,file,t,left);
  detail(c,kind,cam,t);
  const shade=c.createLinearGradient(0,65,0,320);
  shade.addColorStop(0,'#180d2c35');
  shade.addColorStop(1,'#17123159');
  c.fillStyle=shade;c.fillRect(0,0,W,H);
  atmosphere(c,cam,t,kind==='rain');
  c.restore();
}

export function eraPlatform(c,z,x,y,width,ground) {
  const style=chapters[z-6][2];
  if(width<1||x>=W||x+width<0||!surfaces.length)return;
  const light=['#efff83','#ffdc87','#ffefbb','#ffe691','#89fff2'][style];
  c.save();
  c.imageSmoothingEnabled=false;
  x=Math.round(x);y=Math.round(y);
  if(style===0){
    if(ground)terrain(c,x,y,width);
    else ledge(c,x,y,width);
    c.restore();
    return;
  }
  const {soil,beam}=surfaces[style];
  if(!ground) {
    c.fillStyle='#100d29d4';c.fillRect(x-1,y-1,width+2,11);
    c.fillStyle='#0b122766';c.fillRect(x+2,y+10,width-4,4);
  }
  if(ground) {
    for(let dx=Math.max(0,Math.floor(-x/soil.width))*soil.width;dx<width&&x+dx<W;dx+=soil.width){
      const w=Math.min(soil.width,width-dx);
      for(let dy=y;dy<H;dy+=soil.height)c.drawImage(soil,0,0,w,soil.height,x+dx,dy,w,soil.height);
    }
    const shade=c.createLinearGradient(0,y,0,H);
    shade.addColorStop(0,style===4?'#23146897':'#170c231c');shade.addColorStop(1,'#100b2ae3');
    c.fillStyle=shade;c.fillRect(x,y,width,H-y);
    c.fillStyle='#170e3488';c.fillRect(x+width-4,y,4,H-y);
  }
  if(style>=3) {
    for(let i=Math.max(0,Math.floor(-x/128)*128);i<width&&x+i<W;i+=128){
      const w=Math.min(width-i,128);
      c.drawImage(ledges,0,(style-3)*24,w,24,x+i,y,w,24);
    }
  }else if(!ground){
    const cap=Math.min(21,Math.floor(width/3));
    c.drawImage(beam,0,0,21,20,x,y,cap,20);
    c.drawImage(beam,21,0,230,20,x+cap,y,width-2*cap,20);
    c.drawImage(beam,251,0,21,20,x+width-cap,y,cap,20);
  }
  c.fillStyle=light;c.fillRect(x,y,width,2);
  c.restore();
}
