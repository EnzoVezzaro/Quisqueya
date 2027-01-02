import {spriteSheet} from './tintas.js';
import {artFile} from './artFiles.js';
// Stamps are anchored on the ground. Small effects sit on their center pixel.
import {drawArt} from './ancestralArt.js';
import {bikeLights} from './vehiculos.js';
import {rows,explosive} from './pasos.js';
import {enemyGear,lashing} from './ataquesArt.js';
import {walkSheet} from './alano.js';
let dogWalk;
let stamps,effects,memories,cast,gourd,gold,paddler;
export async function loadStamps(){
  stamps=new Image();effects=new Image();
  stamps.src='./assets/'+artFile('objetos');
  effects.src='./assets/'+artFile('destellos');
  memories=new Image();
  memories.src='./assets/'+artFile('museo');
  cast=new Image();
  cast.src='./assets/'+artFile('pasos');
  gourd=new Image();
  gourd.src='./assets/'+artFile('higuero');
  gold=new Image();
  gold.src='./assets/'+artFile('oro');
  paddler=new Image();
  paddler.src='./assets/'+artFile('remera');
  await Promise.all([stamps.decode(),effects.decode(),memories.decode(),cast.decode(),gourd.decode(),gold.decode(),paddler.decode()]);
  cast=spriteSheet(cast);
  dogWalk=walkSheet(cast);
  stamps=spriteSheet(stamps);
  effects=spriteSheet(effects);
  memories=spriteSheet(memories);
  gourd=spriteSheet(gourd);
  gold=spriteSheet(gold);
  paddler=spriteSheet(paddler);
}
// Yaí kneeling in a canoe (tools/remera.py). Cell 0 is her body cut at the
// hips; cells 1-4 are her arms and nahe paddle through one stroke. hip is the
// y of the canoe's near gunwale: her hips sit on it. part 'body' goes between
// the hull's interior and its near side, 'arms' in front of the near side.
const PADDLER={w:348,h:300,hip:150,anchor:.548,height:48/275};
export function remera(c,x,hip,face=1,stroke=0,part='body'){
  if(!paddler)return;
  // Same rounding as drawArt's standing frames, so boarding keeps her size.
  const k=PADDLER.height,cell=part==='body'?0:1+(((stroke%4)+4)%4);
  const h=Math.round(PADDLER.h*k),w=Math.round(h*PADDLER.w/PADDLER.h);
  c.save();
  c.translate(Math.round(x),Math.round(hip-PADDLER.hip*k));
  if(face<0)c.scale(-1,1);
  c.imageSmoothingEnabled=false;
  c.drawImage(paddler,cell*PADDLER.w,0,PADDLER.w,PADDLER.h,-Math.round(w*PADDLER.anchor),0,w,h);
  c.restore();
}
// A dried higüero gourd tied as a net float (tools/higuero.py). Its waterline
// is row 72 of each 96 px cell, so y is the water surface.
export function higuero(c,x,y,size=40,t=0){
  const k=size/96,frame=Math.floor(Math.max(0,t)*3)%4;
  c.save();
  c.imageSmoothingEnabled=false;
  // Only the part above the waterline: the water itself is the scene's.
  c.drawImage(gourd,frame*96,0,96,71,Math.round(x-48*k),Math.round(y-72*k),Math.round(96*k),Math.round(71*k));
  c.restore();
}
// River gold for Chapter II (tools/oro.py), anchored on its base like stamp().
export function oro(c,x,y,size=48){
  c.save();
  c.imageSmoothingEnabled=false;
  c.drawImage(gold,0,0,96,96,Math.round(x-size/2),Math.round(y-size+1),size,size);
  c.restore();
}
export function stamp(c,id,x,y,size=96,face=1,height=size){
  c.save();
  c.translate(Math.round(x),Math.round(y));
  if(face<0)c.scale(-1,1);
  c.imageSmoothingEnabled=false;
  c.drawImage(stamps,id%8*96,(id>>3)*96,96,96,-Math.round(size/2),-height+1,size,height);
  c.restore();
}
export const loop=(t,speed=10,n=8)=>Math.floor(t*speed)%n;
export function fx(c,row,frame,x,y,size=40,face=1){
  c.save();
  c.translate(Math.round(x),Math.round(y));
  if(face<0)c.scale(-1,1);
  c.imageSmoothingEnabled=false;
  c.drawImage(effects,frame*40,row*40,40,40,-Math.round(size/2),-Math.round(size/2),size,size);
  c.restore();
}
// A Taíno stone or shell bead (The Met 314813, Dominican Republic) used for
// counters and markers instead of abstract gems. Lit beads are full colour;
// spent ones keep only a dim outline. Scale k is a whole number of pixels.
const BEAD=['..###..','.#hhm#.','#hhmmm#','#hmmmd#','#mmmdd#','.#mdd#.','..###..'];
function shade(hex,f){
  const n=parseInt(hex.slice(1,7),16),ch=[n>>16,n>>8&255,n&255];
  return '#'+ch.map(v=>Math.max(0,Math.min(255,Math.round(f>1?v+(255-v)*(f-1):v*f))).toString(16).padStart(2,'0')).join('');
}
export function bead(c,x,y,color,lit=true,k=1){
  const ox=Math.round(x)-3*k,oy=Math.round(y)-3*k;
  const ink={'#':'#1a0f1c',h:lit?shade(color,1.45):'#2a3a4a',m:lit?color:'#16283a',d:lit?shade(color,.62):'#0f1e2e'};
  BEAD.forEach((row,j)=>{for(let i=0;i<7;i++){
    const p=row[i];if(p==='.')continue;
    c.fillStyle=ink[p];c.fillRect(ox+i*k,oy+j*k,k,k);
  }});
}
export function trim(c,x,y,w,h){
  c.save();
  c.translate(x,y);
  for(const dx of [0,w-1])for(const dy of [0,h-1]){
    c.save();
    c.translate(dx,dy);c.scale(dx?-1:1,dy?-1:1);
    c.drawImage(effects,20,660,15,15,0,0,15,15);
    c.restore();
  }
  c.restore();
}
// Native head pixels from the actor's standing cel, including the brim.
export function actorHead(c,row,x,y){
  c.drawImage(cast,86,row*52+2,21,13,x-10,y,21,13);
}
export function figure(c,id,x,y,face,scale=1,sheet=cast){
  c.save();
  c.translate(Math.round(x),Math.round(y));
  c.scale(face*scale,scale);
  c.imageSmoothingEnabled=false;
  const cols=sheet===cast?4:32;
  c.drawImage(sheet,id%cols*64,Math.floor(id/cols)*52,64,52,-32,-50,64,52);
  c.restore();
}

// The family follows the player's recorded route. The sprites at the next
// village are different people from the traveler on that leg.
export function companion(c,z,x,y,friend,t){
  const role=[0,1,2,3,3,2][z-6];
  const pose=!t||friend.water||friend.still?0:friend.jump?5:1+loop(t,12,4);
  figure(c,48+role*6+pose,x,y,friend.face);
}

// The thief's pose follows his jump: crouch on the ground, tuck while
// rising, stretch at the top, crouch again to land.
function leap(q){
  const h=q.floor-q.y,rising=q.rising;
  if(q.stun)return 0;
  return h<10?(rising?0:3):h<48?(rising?1:3):2;
}
// Match the protagonists' 64 × 52 frame and foot anchor. Steps follow
// distance so an actor who stops to turn doesn't run in place.
export function encounterArt(c,q,z,x,y,t,cam,watching=false){
  // A hit knocks the figure back a few pixels and flashes it white.
  const since=t&&q.impact!==undefined?t-q.impact:9;
  const ax=Math.round(x+q.offset+(since<.2?(q.knock||0)*7*(1-since/.2):0)),feet=Math.round(y);
  const row=rows[q.role];
  const lunging=q.attack?.kind==='lunge'&&q.attack.phase==='strike';
  const frame=q.role==='ratero'||q.role==='perro'?leap(q):lunging?2:!t||q.stun||q.bracing||q.aiming||q.attack||q.pattern===3?1:q.pattern===2?loop(t,8,4):Math.floor(q.stride/11)%4;
  const walking=q.role==='perro'&&q.y===q.floor&&!q.rims&&!q.stun&&!q.falling;
  const pose=walking?Math.round(q.offset+31)%32:row*4+frame;
  const sheet=walking?dogWalk:cast;
  if(ax>-48&&ax<688){
    if(q.pattern!==2||walking){
      c.fillStyle='#0a0c2355';
      c.fillRect(ax-13,feet-2,26,3);
    }
    if(q.role==='moto'&&!q.falling){
      motorcycle(c,ax,feet,q.facing,q.stride,!!t&&!q.stun&&q.pattern!==3&&!q.bracing);
    }else if(!lashing(q)){
      // Braced against the wind: the standing cel set a pixel back, never
      // squashed, so the figure keeps its size.
      figure(c,pose,ax-(q.bracing?q.facing||1:0),feet,q.facing,1,sheet);
    }
    if(since<.1&&!lashing(q)){
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.75;
      figure(c,pose,ax,feet,q.facing,1,sheet);c.restore();
    }
    if(z>=6&&!q.falling)enemyGear(c,q,ax,feet,t,cam);
    // Wounded patrols show what they have left.
    if(!q.elite&&!q.falling&&q.maxHp>1&&q.hp<q.maxHp)
      for(let i=0;i<q.maxHp;i++)bead(c,ax+(i-(q.maxHp-1)/2)*7,feet-58,'#d0543a',i<q.hp);
    if(q.stun&&!q.falling)fx(c,10,Math.min(7,Math.max(0,Math.floor((.6-q.stun)*14))),ax,y-22);
    if(q.falling){/* Defeated: no markers. */}
    else if(q.elite){
      const max=Math.floor(z/6)+4;
      for(let i=0;i<max;i++)bead(c,ax+(i-(max-1)/2)*9,y-57,'#d0543a',i<q.hp);
      if(q.pulse<.6)fx(c,14,2,ax,y-72,48);
    }else if(!watching&&!q.bracing&&!q.aiming&&!q.attack){
      // The alarm marker drawn by the scene replaces this one.
      const top=row===rows.ratero?46:row===rows.perro?[47,60,50,47][frame]:[41,36,35,51][row-8]??55;
      fx(c,15,1,ax,y-top);
    }
  }
  tossArt(c,q,z,x,y,t,cam,ax,feet);
  if(q.orb&&q.orb.x-cam>-40&&q.orb.x-cam<680){
    const ox=q.orb.x-cam,oy=q.orb.y;
    fx(c,6,loop(t,14),ox,oy,30);
    stamp(c,z>=28?12:z>=19?9:8,ox,oy+8,20,q.orb.dir);
  }
}

// The thrown explosive: lifted overhead with its fuse lit during the
// wind-up, then an arc with its landing spot marked for the whole flight,
// and a real blast where it lands.
const px=(c,color,x,y,w=1,h=1)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
// Fuse spark: a flickering white-yellow point with a couple of embers.
function spark(c,x,y,t){
  const f=Math.floor((t||0)*24)%3;
  px(c,'#fffbe0',x-1,y-1,2,2);
  px(c,f?'#ffd34a':'#ff7a2e',x-2+f,y-3,1,1);
  px(c,f===2?'#ff7a2e':'#ffd34a',x+1,y-2-f,1,1);
}
// Iron hand grenade with a wooden fuse plug, as kept in colonial forts.
function grenade(c,x,y,turn,t){
  c.save();c.translate(Math.round(x),Math.round(y));c.rotate(turn);
  c.fillStyle='#0d0a12';c.beginPath();c.arc(0,0,7,0,Math.PI*2);c.fill();
  c.fillStyle='#3a3742';c.beginPath();c.arc(0,0,6,0,Math.PI*2);c.fill();
  c.fillStyle='#22202a';c.beginPath();c.arc(1,1,5,0,Math.PI*2);c.fill();
  px(c,'#8f8a9c',-3,-4,2,2);px(c,'#c9c3d6',-3,-4,1,1);
  px(c,'#0d0a12',-2,-10,4,4);px(c,'#8a5a2c',-1,-9,2,3);
  px(c,'#6b4a2a',0,-12,1,2);
  spark(c,0,-13,t);
  c.restore();
}
// A stick of dynamite in red paper with a lit fuse.
function dynamite(c,x,y,turn,t){
  c.save();c.translate(Math.round(x),Math.round(y));c.rotate(turn);
  px(c,'#1a0f1c',-4,-9,8,18);
  px(c,'#c8281f',-3,-8,6,16);
  px(c,'#e85a3c',-3,-8,2,16);
  px(c,'#7d1712',2,-8,1,16);
  px(c,'#e8d8b0',-3,-2,6,3);px(c,'#1a0f1c',-2,-1,4,1);
  px(c,'#3a2a1a',0,-12,1,3);
  spark(c,0,-13,t);
  c.restore();
}
function charge(c,z,x,y,turn,t){
  (explosive(z)==='dynamite'?dynamite:grenade)(c,x,y,turn,t);
}
// Blast over .6 s: white flash, a lumpy fireball that swells and burns
// out, then rising smoke and flying debris. Pixel discs, like the art.
function blast(c,x,y,u){
  const disc=(cx,cy,r,color)=>{if(r<1)return;c.fillStyle=color;c.beginPath();c.arc(Math.round(cx),Math.round(cy),Math.round(r),0,Math.PI*2);c.fill();};
  c.fillStyle='#1a0f1c88';c.fillRect(Math.round(x-14),Math.round(y-2),28,3);
  const lobes=[[0,-10,1],[-9,-6,.7],[9,-7,.75],[-4,-18,.65],[6,-17,.6]];
  if(u<.45){
    const k=u/.45,size=(k<.35?k/.35:1-(k-.35)/.65*.7)*15;
    for(const [lx,ly,s] of lobes)disc(x+lx*(.5+k),y+ly*(.5+k),size*s+2,k<.5?'#d8421f':'#8a2a1a');
    for(const [lx,ly,s] of lobes)disc(x+lx*(.5+k),y+ly*(.5+k)-1,size*s,k<.45?'#ff9d2e':'#d8421f');
    for(const [lx,ly,s] of lobes.slice(0,3))disc(x+lx*.5,y+ly*.5-2,size*s*.55,k<.3?'#ffe27a':'#ff7a2e');
  }
  if(u<.1)disc(x,y-10,8+u*80,'#fffbe0');
  if(u>.12){
    const k=(u-.12)/.88;
    c.globalAlpha=Math.max(0,1-k*k);
    for(let i=0;i<4;i++){
      const sx=x+(i-1.5)*7*(1+k),sy=y-16-k*34-(i%2)*5;
      disc(sx,sy,4+k*7,'#4a4250');disc(sx-1,sy-1,3+k*6,'#6e6676');
    }
    c.globalAlpha=1;
  }
  for(let i=0;i<8;i++){
    const a=-Math.PI*(i+.5)/8,d=u*44;
    px(c,i%2?'#1a0f1c':'#6b3d1f',x+Math.cos(a)*d,y-6+Math.sin(a)*d+u*u*70,2,2);
  }
}
function tossArt(c,q,z,x,y,t,cam,ax,feet){
  if(q.aiming&&!q.stun&&ax>-48&&ax<688){
    const lift=Math.round(Math.min(1,(.7-(q.wind??.7))/.25)*8);
    charge(c,z,ax,feet-58-lift,0,t);
  }
  const a=q.toss;
  if(a){
    const u=Math.min(1,a.t/a.dur),mx=Math.round(a.x1-cam),grow=10+u*14;
    // Shadow grows as the charge falls; the ring flashes in the last third.
    // Both sit on the surface it will hit; over a gap there is none.
    const land=a.y1===undefined?feet:a.y1;
    if(land!==null&&mx>-42&&mx<682){
      c.fillStyle='#0a0c2370';
      c.beginPath();c.ellipse(mx,land,grow,3+u*3,0,0,Math.PI*2);c.fill();
      c.strokeStyle=u>.66&&Math.floor(t*14)%2?'#ffe08a':'#ff5b4f';c.lineWidth=2;
      c.beginPath();c.ellipse(mx,land,26,6,0,0,Math.PI*2);c.stroke();
      c.fillStyle=c.strokeStyle;
      for(const d of [-1,1])c.fillRect(mx+d*30-(d>0?0:3),land-1,3,2);
    }
    if(a.x-cam>-32&&a.x-cam<672)charge(c,z,a.x-cam,a.y,t?u*Math.PI*3*Math.sign(a.x1-a.x0||1):0,t);
  }
  if(q.landed&&t&&t-q.landed.at<.6&&q.landed.x-cam>-64&&q.landed.x-cam<704)blast(c,q.landed.x-cam,q.landed.y??feet,(t-q.landed.at)/.6);
}

// Catalog IDs are stable across game saves and museum pages.
export function memoryArt(c,id,x,y,size){
  c.save();
  c.imageSmoothingEnabled=false;
  c.drawImage(memories,id%10*64,(id/10|0)*64,64,64,Math.round(x-size/2),Math.round(y-size/2),size,size);
  c.restore();
}

export function motorcycle(c,x,y,face,distance,moving){
  const frame=moving?Math.floor(Math.abs(distance)/9)%4:1;
  const bounce=moving&&frame%2?1:0;
  c.save();c.translate(Math.round(x),Math.round(y));
  c.scale(1,1-bounce/40);
  figure(c,rows.moto*4+frame,0,0,face);
  c.restore();
  bikeLights(c,x,y,face,distance,moving);
}
