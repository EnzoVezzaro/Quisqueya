import {spriteSheet} from './tintas.js';
import {tintActor} from './actorLight.js';
import {artFile} from './artFiles.js';
// Weapon combat and the weapon/armour layers drawn on every hero.
// V strikes with the era's equipped weapon; X keeps the echo abilities.
import {fanPose,strokes,ranged,swingTime,weaponPose} from './cuchillos.js';
import {duckFrame,drop} from './agacharse.js';
import {aimOf,terrainContact,targetY,strikeThreat} from './forja.js';
import {arms,armors,kinds,weaponOf,armorOf,perkOf} from './equipo.js';
import {wear} from './atuendos.js';
import {hasDressed} from './eraArt.js';
import {weaponRects,armorRects as steelRects,helmetRects} from './armasAtlas.js';
import {outfitRects} from './atuendosAtlas.js';
// Icons in catalogue order: the original five, then the Taíno and African outfits.
const armorRects=[...steelRects,...outfitRects];

// Where the hand closes on each sprite, as a fraction of its rectangle.
const grips=[[.15,.5],[.12,.55],[.5,.5],[.15,.5],[.3,.6],[.3,.6],[.12,.5],[.3,.6],[.33,.33],[.3,.6],[.1,.45],[.3,.75],[.3,.6],[.4,.75],[.25,.75],[.12,.5],[.15,.5]];
const blades=new Set(['melee','thrust']);

let sheet=null,burst=null,loading;
export function loadArms(){
  return loading??=(async()=>{
    const load=async name=>{const img=new Image();img.src='./assets/'+artFile(name);await img.decode();return img;};
    sheet=spriteSheet(await load('armas'));
    // The blast sheet is optional: the drawn fallback covers a failed load.
    burst=await load('estallido').then(img=>spriteSheet(img)).catch(err=>{console.warn('estallido.png did not load',err);return null;});
  })();
}

// Pixelbolt's fire-explosion (art/pixelbolt/estallido.pixel.json): 19 frames
// of 96 px, 8 to a row. The fireball spans rows 28-82, so it is drawn
// 70 px up: a blast set 6 px above the ground sits on it.
const burstMs=[45,45,45,45,46,46,47,48,50,52,54,58,61,66,71,77,84,91,100];
const burstEnds=burstMs.reduce((a,ms)=>[...a,(a.at(-1)||0)+ms/1000],[]);
export const blastLife=burstEnds.at(-1);
export function burstFrame(age){
  const i=burstEnds.findIndex(end=>age<end);
  return i<0?-1:i;
}

const ease=u=>1-(1-u)*(1-u);
function handBase(p){
  return p.y+(p.swim?28:16+drop[duckFrame(p)]);
}

// --- Combat -------------------------------------------------------------
function attack(g,id,keys,emit){
  const p=g.p,w=kinds[id],[ux,uy]=aimOf(p,keys);
  const damage=w.dmg+Math.floor(g.zone/10),half=!!w.heavy;
  const x=p.x+9+ux*14,y=handBase(p)+uy*14;
  const face=ux?Math.sign(ux):p.face;
  g.swing={age:0,duration:w.kind==='fan'?.30:(ranged[id]?.[0]??swingTime[id]??.26),face,aim:[ux,uy],id};
  g.armCool=w.cool*(perkOf(g.gear,g.zone).pace||1);
  // Blend only the sprite into its world path, never the hit position.
  const origin=ranged[id]&&weaponPose(g.zone,g.swing,5,duckFrame(p),false);
  const shot=(angle,extra)=>{
    const c=Math.cos(angle),s=Math.sin(angle),vx=(ux*c-uy*s)*w.speed,vy=(ux*s+uy*c)*w.speed;
    const sprite={arm:id,kind:w.kind,x,y,vx,vy,life:.8,radius:4,damage,half,full:false,hits:new Set(),...extra};
    if(origin){
      const tip=weaponRects[id][2]*(1-grips[id][0]);
      const shift=(.32-grips[id][1])*weaponRects[id][3];
      sprite.startX=origin.hand[0]+ux*(tip-14)-face*uy*shift;
      sprite.startY=origin.hand[1]+24-drop[duckFrame(p)]+uy*(tip-14)+Math.abs(ux)*shift;
      sprite.age=0;
    }
    g.shots.push(sprite);
  };
  switch(w.kind){
    case 'melee':case 'thrust':
      g.shots.push({arm:id,kind:w.kind,melee:true,ux,uy,reach:w.reach,x,y,vx:ux,vy:uy,life:.16,
        radius:w.kind==='thrust'?13:Math.round(w.reach*.55),damage,half,full:false,hits:new Set()});
      emit('swing');break;
    case 'arrow':shot(0,{life:1.1,radius:5});emit('bowshot');break;
    case 'bolt':shot(0,{life:.9,radius:5});emit('bowshot');break;
    case 'shot':shot(0,{life:.7});emit('gunshot');break;
    // The grenade leaves the muzzle rising, whichever way the hero faces.
    case 'bomb':shot(-.75*(ux||(uy?0:face)||1),{life:1.4,radius:5,spin:face*14});emit('gunshot');break;
    case 'fan':{
      // Blend the rendered blades from the actual palm to their collision
      // paths. Keep the original input, terrain and damage timing.
      const duck=duckFrame(p),frame=p.onGround&&Math.abs(p.vx)>20?17+Math.floor(p.runStep/16):5;
      const [hx,hy]=fanPose(g.zone,g.swing,frame,duck,false).hand;
      for(const a of [-.22,0,.22]){
        const lane=a/.22;
        shot(a,{life:.7,radius:5,spin:face*(21+a*16),lane,
          offsetX:hx-ux*14-uy*lane*4,offsetY:hy+24-drop[duck]-uy*14+ux*lane*4});
      }
      emit('swing');break;
    }
    case 'rocket':shot(0,{life:1.5,radius:6});emit('rocket');break;
  }
}

function boom(g,x,y,damage,emit,spawned){
  g.blasts=[...(g.blasts||[]),{x,y,age:0}];
  g.quake=Math.max(g.quake||0,.25);
  // A short, wide blast also reaches the bosses and guardians.
  spawned.push({arm:13,kind:'blast',still:true,x,y,vx:0,vy:0,life:.12,radius:46,damage,full:true,half:true,hits:new Set()});
  for(let i=0;i<14;i++){
    const a=i*2.4,r=60+i*9;
    g.particles.push({x,y,vx:Math.cos(a)*r,vy:Math.sin(a)*r-80,color:i%3?'#ffb347':'#fff4c2',t:.45});
  }
  emit('boom');
}

function fly(g,a,dt,emit,spawned){
  if(a.life<=0)return false;
  a.life-=dt;
  if(a.age!=null)a.age+=dt;
  const p=g.p;
  if(a.melee){
    const k=a.kind==='thrust'?.75:.5;
    a.x=p.x+9+a.ux*a.reach*k;a.y=handBase(p)+a.uy*a.reach*k;
  }else if(!a.still){
    if(a.kind==='arrow')a.vy+=520*dt;
    if(a.kind==='bomb')a.vy+=820*dt;
    if(a.kind==='rocket'){
      const speed=Math.hypot(a.vx,a.vy),grow=Math.min(620,speed+dt*700)/speed;
      a.vx*=grow;a.vy*=grow;
      if(Math.random()<.6)g.particles.push({x:a.x-a.vx*.02,y:a.y-a.vy*.02,vx:-a.vx*.05,vy:-30,color:'#c9c2b3',t:.3});
    }
    const oldX=a.x,oldY=a.y;
    a.x+=a.vx*dt;a.y+=a.vy*dt;
    const contact=terrainContact(g.area.tiles,a,oldX,oldY);
    if(contact){
      if(a.kind==='rocket'||a.kind==='bomb')boom(g,contact.x,contact.y-6,a.damage,emit,spawned);
      else{
        for(let i=0;i<4;i++)g.particles.push({x:contact.x,y:contact.y,vx:(i-1.5)*40,vy:-60-i*15,color:'#ffe9a8',t:.18});
        emit('clink');
      }
      return false;
    }
  }
  for(const h of g.threats){
    if(h.dead||a.hits.has(h))continue;
    if(Math.hypot(h.x+(h.offset||0)-a.x,targetY(h)-a.y)>a.radius+(a.melee?14:17))continue;
    a.hits.add(h);
    if(a.kind==='rocket'||a.kind==='bomb'){boom(g,a.x,a.y,a.damage,emit,spawned);return false;}
    strikeThreat(g,h,a.damage,a.half||a.full,emit);
    if(!a.melee&&!a.still)return false;
  }
  if(a.life>0)return true;
  if(a.kind==='rocket'||a.kind==='bomb')boom(g,a.x,a.y,a.damage,emit,spawned);
  return false;
}

// Holding V repeats the strike at the weapon's own pace.
export function strike(g,dt,keys,edges,emit){
  const p=g.p;
  g.armCool=Math.max(0,(g.armCool||0)-dt);
  if(g.swing){
    g.swing.age+=dt;
    if(g.swing.age>=g.swing.duration)g.swing=null;
  }
  g.blasts=(g.blasts||[]).filter(b=>(b.age+=dt)<blastLife);
  const id=weaponOf(g.gear,g.zone);
  // Blades stay usable while swimming; firearms and bows need dry hands.
  if((keys.has('strike')||edges.has('strike'))&&!g.armCool&&!g.respawn&&(!p.swim||blades.has(kinds[id].kind)))
    attack(g,id,keys,emit);
  const spawned=[];
  g.shots=g.shots.filter(a=>a.arm==null||fly(g,a,dt,emit,spawned));
  if(spawned.length)g.shots=[...g.shots,...spawned];
}

// Armour takes the hit before food or hearts. It refills at every checkpoint.
export function absorb(g,emit){
  if(!(g.armor>0))return false;
  g.armor--;
  emit('clang');
  return true;
}

// --- Drawing ------------------------------------------------------------
// Draw a weapon with its grip at (x, y). Angle is measured in the facing
// direction: 0 points forward, negative up.
export function drawWeapon(c,id,x,y,face,angle,scale=1){
  if(!sheet)return;
  const [sx,sy,w,h]=weaponRects[id],[gx,gy]=grips[id];
  c.save();
  c.translate(Math.round(x),Math.round(y));
  if(face<0)c.scale(-1,1);
  c.rotate(angle);
  c.imageSmoothingEnabled=false;
  c.drawImage(sheet,sx,sy,w,h,-gx*w*scale,-gy*h*scale,w*scale,h*scale);
  c.restore();
}
// Fit a weapon or armour icon in a square box, for menus and the HUD.
export function weaponIcon(c,id,x,y,box){
  if(!sheet)return;
  const [sx,sy,w,h]=weaponRects[id],k=Math.min(1,box/w,box/h)*(w<box/2.2&&h<box/2.2?2:1);
  c.save();c.imageSmoothingEnabled=k<1;
  c.drawImage(sheet,sx,sy,w,h,Math.round(x-w*k/2),Math.round(y-h*k/2),Math.round(w*k),Math.round(h*k));
  c.restore();
}
// Large, crisp art for the forge: whole-pixel scale, centered.
export function itemArt(c,armour,i,x,y,scale){
  if(!sheet)return;
  const [sx,sy,w,h]=(armour?armorRects:weaponRects)[i];
  c.save();c.imageSmoothingEnabled=false;
  c.drawImage(sheet,sx,sy,w,h,Math.round(x-w*scale/2),Math.round(y-h*scale/2),w*scale,h*scale);
  c.restore();
}
export function armorIcon(c,i,x,y,box){
  if(!sheet)return;
  const [sx,sy,w,h]=armorRects[i],k=Math.floor(box/Math.max(w,h))||box/Math.max(w,h);
  c.save();c.imageSmoothingEnabled=false;
  c.drawImage(sheet,sx,sy,w,h,Math.round(x-w*k/2),Math.round(y-h*k/2),Math.round(w*k),Math.round(h*k));
  c.restore();
}
// Long arms ride across the back; pistols and knives hang at the hip.
const holstered=id=>Math.max(weaponRects[id][2],weaponRects[id][3])<=14;
export function stowed(c,g,x,feet,face,front){
  if(g.swing||g.p.swim)return;
  const id=weaponOf(g.gear,g.zone);
  if(holstered(id)!==front)return;
  if(front)drawWeapon(c,id,x+face*3,feet-21,face,1.3);
  // The bow is slung upright; everything else crosses the back.
  else if(id===2)drawWeapon(c,id,x-face*6,feet-26,face,.3);
  else{
    // Centre the slung weapon on the shoulder blades whatever its grip.
    const a=-Math.PI+1.05,k=(.5-grips[id][0])*weaponRects[id][2];
    drawWeapon(c,id,x-face*5-face*Math.cos(a)*k,feet-27-Math.sin(a)*k,face,a);
  }
}
// The weapon in the leading hand while striking: blades sweep through the
// aim, firearms kick up and flash at the muzzle.
export function wielded(c,g,x,feet,hand,reduced,motionPose){
  const s=g.swing;
  if(!s)return;
  const id=s.id,w=kinds[id],u=Math.min(1,s.age/s.duration),face=s.face;
  const [ax,ay]=s.aim,aim=Math.atan2(ay,Math.abs(ax)||(ay?0:1));
  const hx=x+hand[0],hy=feet+hand[1];
  if(w.kind==='fan'){
    // The hand is empty after release.
    if(!reduced&&s.age<.10){
      c.save();c.translate(hx,hy);c.scale(face,1);c.rotate(aim);
      c.globalAlpha*=1-s.age/.10;
      c.strokeStyle='#fff2bd';c.lineWidth=2;
      c.beginPath();c.arc(-9,0,12,-.95,.15+ease(s.age/.10)*.65);c.stroke();
      c.restore();
    }
    return;
  }
  const length=weaponRects[id][2]*(1-grips[id][0]);
  let angle=aim;
  if(blades.has(w.kind)){
    const keys=strokes[id],start=keys[1][0],end=keys[3][0];
    // An echo cast can temporarily own the body pose.
    angle=motionPose?.blade??(aim+keys[1][3]+(keys[3][3]-keys[1][3])*ease(u));
    if(!reduced&&u>start&&u<end+.1){
      const progress=Math.min(1,(u-start)/(end-start));
      const base=c.globalAlpha;
      c.save();c.translate(hx,hy);c.scale(face,1);
      c.globalAlpha*=Math.sin(progress*Math.PI*.8)*Math.min(1,(end+.1-u)*10);
      const look=trails[id];
      if(look.thrust){
        // A straight streak along the point, and for the lance a second one.
        c.rotate(angle);c.fillStyle=look.colors[0];
        c.fillRect(length-11,-3,12,1);c.fillRect(length-8,3,9,1);
        if(look.wide){c.fillStyle=look.colors[1];c.fillRect(length-16,0,14,1);}
      }else{
        const from=aim+keys[1][3],back=angle+Math.max(-1.35,Math.min(1.35,from-angle));
        look.colors.forEach((color,i)=>{
          c.strokeStyle=color;c.lineWidth=look.width;
          c.beginPath();c.arc(0,0,length-1-i*look.gap,back+(angle-back)*i*.18,angle,back>angle);c.stroke();
        });
      }
      // Clubs and axes land with a jolt of dust at the head.
      if(look.thud&&u>keys[2][0]&&u<keys[2][0]+.14){
        const q=(u-keys[2][0])/.14;
        if(!look.thrust)c.rotate(angle);
        c.globalAlpha=base*Math.max(0,1-q);c.fillStyle=look.thud;
        for(let i=-2;i<=2;i++)c.fillRect(Math.round(length-2+Math.abs(i)*q*3),Math.round(i*(2+q*4)),2,2);
      }
      c.restore();
    }
  }else angle=motionPose?.blade??aim;
  drawWeapon(c,id,hx,hy,face,angle);
  if(ranged[id])fire(c,id,w,s,hx,hy,face,angle,length,reduced);
}

// Every blade leaves its own trail: the wooden macana a short warm blur,
// the stone axe a grey one, steel a bright arc, the katana a long thin one.
const trails={
  0:{colors:['#f6dcae','#c9925588'],width:3,gap:4,thud:'#d9c3a0'},
  1:{colors:['#efe6d2','#a8a29a99','#6e655c44'],width:3,gap:3,thud:'#cfc6b4'},
  3:{colors:['#ffffff','#dfe8f2aa'],thrust:true},
  6:{colors:['#fffde6','#e8f0c899'],width:2,gap:2},
  8:{colors:['#fff3bd','#ffe9b099'],thrust:true,wide:true},
  10:{colors:['#fffde6','#ffe9b099','#ffcd7144'],width:2,gap:3},
  15:{colors:['#ffffff','#e6f2ffdd','#b8d4ff88','#7fa8e044'],width:1,gap:2}
};

// What each firearm and bow leaves in the air when it fires: black powder
// throws a long flash and a cloud, the blunderbuss a cone of sparks, the
// carbine and pistol a spent case, the bazooka a backblast, the bow a
// string that snaps and shivers.
const muzzles={
  5:{flash:13,smoke:5},7:{flash:12,smoke:4},9:{flash:10,smoke:6,cone:true},
  11:{flash:7,smoke:1},12:{flash:9,casing:.55},13:{flash:14,back:true},14:{flash:6,casing:.2}
};
function fire(c,id,w,s,hx,hy,face,angle,length,reduced){
  const [,,width,height]=weaponRects[id];
  const offset=(.32-grips[id][1])*height,u=Math.min(1,s.age/s.duration),age=s.age;
  c.save();c.translate(Math.round(hx),Math.round(hy));c.scale(face,1);c.rotate(angle);
  if(id===2){
    // The bowstring: pulled to the hand, then snapping straight and shivering.
    const pull=u<.08?5:u<.3?Math.round(3*Math.sin(age*90)*(1-u/.3)):0;
    const tip=-grips[2][0]*width+.5,top=-grips[2][1]*height,bottom=top+height-1;
    c.strokeStyle='#f2ead2';c.lineWidth=1;c.beginPath();
    c.moveTo(tip,top);c.lineTo(tip-pull,0);c.lineTo(tip,bottom);c.stroke();
    if(!reduced&&age<.08){
      c.globalAlpha*=1-age/.08;c.fillStyle='#fff4c2';
      c.fillRect(length-2,offset,10,1);c.fillRect(length+3,offset-2,1,5);
    }
    c.restore();return;
  }
  c.translate(Math.round(length),Math.round(offset));
  if(w.kind==='bolt'){
    // The crossbow string slaps forward: one bright line across the prod.
    if(!reduced&&age<.08){
      c.globalAlpha*=1-age/.08;c.fillStyle='#fff4c2';
      c.fillRect(-4,0,10,1);c.fillRect(1,-2,1,5);
    }
    c.restore();return;
  }
  const m=muzzles[id]??{flash:8};
  const f=age/.085;
  if(f<1){
    const r=reduced?3:Math.round(m.flash*(1-.55*f));
    c.fillStyle='#ff912d';c.fillRect(0,-2,r,5);
    c.fillStyle='#ffe68b';c.fillRect(2,-3,2,7);c.fillRect(0,-1,r+2,3);
    c.fillStyle='#fffdeb';c.fillRect(0,0,r+3,1);
  }
  if(!reduced){
    if(m.cone&&age<.12){
      c.save();c.globalAlpha*=1-age/.12;c.fillStyle='#ffd36a';
      for(let i=-2;i<=2;i++){
        const a=i*.24,d=4+age*120;
        for(let k=0;k<3;k++)c.fillRect(Math.round(Math.cos(a)*(d+k*2)),Math.round(Math.sin(a)*(d+k*2)),1,1);
      }
      c.restore();
    }
    if(m.smoke){
      // Grey puffs that swell, drift ahead and rise, fading over the clip.
      c.save();c.globalAlpha*=.75*(1-u);
      for(let i=0;i<m.smoke;i++){
        const t=Math.min(1,age*2.2+i*.08),r=Math.round(2+t*(3+i%3));
        const x=Math.round(3+i*3+t*(10+i*2)),y=Math.round((i%2?-1:1)*(1+i*.6)-t*(4+i));
        c.fillStyle=i%2?'#a39d92':'#d6d0c2';c.fillRect(x-r,y-r,r*2,r*2);
        c.fillStyle='#ece8dc';c.fillRect(x-r+1,y-r,r,1);
      }
      c.restore();
    }
    if(m.back&&age<.3){
      // Backblast out of the rear of the tube.
      const rear=-grips[id][0]*width-length,q=age/.3;
      c.save();c.globalAlpha*=1-q;
      c.fillStyle='#ff8a2a';c.fillRect(Math.round(rear-6-q*10),-2,Math.round(6+q*6),5);
      c.fillStyle='#cfc8b8';
      for(let i=0;i<4;i++){const r=2+Math.round(q*(3+i));c.fillRect(Math.round(rear-8-i*5-q*14)-r,Math.round((i%2?-2:2)-q*3)-r,r*2,r*2);}
      c.restore();
    }
    if(m.casing!=null&&u>m.casing&&u<m.casing+.3){
      // A spent brass case thrown up and back out of the breech.
      const q=(u-m.casing)/.3,bx=-length+4-q*12,by=-3-q*14+q*q*20;
      c.fillStyle='#e8c25a';c.fillRect(Math.round(bx),Math.round(by),2,1);
      c.fillStyle='#fff0a8';c.fillRect(Math.round(bx),Math.round(by),1,1);
    }
    if(!m.smoke&&age<.17){
      c.globalAlpha*=.65*(1-age/.17);
      c.fillStyle='#ffe6b6';
      for(let i=-1;i<=1;i++)c.fillRect(Math.round(5+f*(6+i)),Math.round(i*(2+f*4)-f*f),2,2);
    }
  }
  c.restore();
}

export function missile(c,a,x,t,reduced){
  const speed=Math.hypot(a.vx,a.vy)||1,dx=a.vx/speed,dy=a.vy/speed;
  let y=a.y;
  if(a.startX!=null){
    const phase=Math.min(1,a.age/(a.kind==='rocket' ? .24 : .12));
    const weight=1-phase*phase*(3-2*phase);
    x+=weight*a.startX;y+=weight*a.startY;
  }
  const line=(len,color,width)=>{
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();
    c.moveTo(Math.round(x-dx*len),Math.round(y-dy*len));c.lineTo(Math.round(x),Math.round(y));c.stroke();
  };
  switch(a.kind){
    case 'shot':
      if(!reduced){
        line(19,'#ffbc4388',2);
        line(10,'#ffedac',1);
      }
      c.fillStyle='#fff4c2';c.fillRect(Math.round(x-2),Math.round(y-1),3,3);break;
    case 'arrow':case 'bolt':
      line(a.kind==='arrow'?12:9,'#8a5a32',2);
      c.fillStyle='#dfe4ea';c.fillRect(Math.round(x-1),Math.round(y-1),3,3);
      c.fillStyle='#f2efe6';c.fillRect(Math.round(x-dx*12),Math.round(y-dy*12)-1,2,3);break;
    case 'fan':{
      if(!sheet)break;
      const [sx,sy,w,h]=weaponRects[a.arm],age=.7-a.life;
      const release=Math.max(0,1-age/.095)**2;
      if(!reduced){
        x+=a.offsetX*release;
        y+=a.offsetY*release;
      }
      c.save();
      if(!reduced){
        line(Math.min(17,age*speed),'#ffd47b88',2);
        line(Math.min(9,age*speed),'#fff8da',1);
      }
      c.translate(Math.round(x),Math.round(y));
      c.rotate(Math.atan2(dy,dx)+(reduced?0:Math.max(0,age-.035)*a.spin+a.lane*.22*release));
      c.imageSmoothingEnabled=false;
      c.drawImage(sheet,sx,sy,w,h,-w/2,-h/2,w,h);
      c.restore();break;
    }
    case 'bomb':{
      // An iron ball with a wooden plug and a burning fuse that turns as it flies.
      const px=Math.round(x),py=Math.round(y),spin=reduced?0:(1.4-a.life)*a.spin;
      c.fillStyle='#120d16';c.fillRect(px-4,py-3,8,7);c.fillRect(px-3,py-4,6,9);
      c.fillStyle='#2e3038';c.fillRect(px-3,py-3,6,6);
      c.fillStyle='#545866';c.fillRect(px-2,py-2,2,2);
      c.fillStyle='#8a8f9c';c.fillRect(px-2,py-2,1,1);
      const fx=px+Math.round(Math.cos(spin-1.57)*4),fy=py+Math.round(Math.sin(spin-1.57)*4);
      c.fillStyle='#7a4a24';c.fillRect(fx-1,fy-1,2,2);
      if(reduced||Math.floor(t*24)%2){c.fillStyle='#ffe27a';c.fillRect(fx-1,fy-2,2,1);c.fillStyle='#fff8d8';c.fillRect(fx,fy-3,1,1);}
      else{c.fillStyle='#ff7a2a';c.fillRect(fx-1,fy-2,3,2);}
      break;
    }
    case 'rocket':
      c.save();c.translate(Math.round(x),Math.round(y));c.rotate(Math.atan2(dy,dx));
      c.fillStyle='#5e6a2c';c.fillRect(-7,-2,9,5);c.fillStyle='#a8b45a';c.fillRect(-7,-2,9,1);
      c.fillStyle='#38402a';c.fillRect(2,-1,3,3);
      if(!reduced){
        const tail=6+Math.floor(t*36)%4;
        c.fillStyle='#f66a2a';c.fillRect(-7-tail,-2,tail,5);
        c.fillStyle='#ffcf55';c.fillRect(-9-tail,-1,tail+2,3);
        c.fillStyle='#fffce4';c.fillRect(-7-tail,0,tail,1);
      }
      c.restore();break;
  }
}
// Rocket blasts drawn over the world.
export function effects(c,g,cam,reduced=false){
  for(const b of g.blasts||[]){
    if(burst){
      // The opening white star is skipped when motion is reduced.
      const i=Math.max(reduced?1:0,burstFrame(b.age));
      if(i>=0)c.drawImage(burst,(i%8)*96,Math.floor(i/8)*96,96,96,Math.round(b.x-cam)-48,Math.round(b.y)-70,96,96);
      continue;
    }
    if(b.age>=.45)continue;
    const u=b.age/.45,r=10+u*48,x=Math.round(b.x-cam),y=Math.round(b.y);
    c.save();
    c.globalAlpha=1-u;
    if(!reduced)for(let i=0;i<8;i++){
      const a=i*2.4,d=r*(.44+.09*(i%4));
      c.fillStyle=u<.38?'#ff752b':'#745464';
      c.beginPath();c.arc(x+Math.cos(a)*d,y+Math.sin(a)*d-u*12,4+u*9,0,7);c.fill();
    }
    c.fillStyle='#ffb347';c.beginPath();c.arc(x,y,r*.7,0,7);c.fill();
    c.fillStyle='#fff4c2';c.beginPath();c.arc(x,y,r*.38*(1-u),0,7);c.fill();
    c.strokeStyle='#ffe9b0';c.lineWidth=3;c.beginPath();c.arc(x,y,r,0,7);c.stroke();
    c.restore();
  }
}

// Outfits are painted onto the hero's own pixels (atuendos.js): the body is
// drawn into an offscreen layer, the garment recolours it there, and the
// helmet of the steel pieces sits on the detected crown.
const helmet=[-1,0,-1,1,-1];
let layer,lk;
export function armourLayer(){
  if(!layer){
    layer=document.createElement('canvas');layer.width=128;layer.height=112;
    lk=layer.getContext('2d',{willReadFrequently:true});
  }
  lk.clearRect(0,0,128,112);
  return lk;
}
export function dress(c,g,x,feet,face,light=null,wearArmor=true){
  const i=wearArmor?armorOf(g.gear,g.zone):-1;
  if(i>=0){
    // Drawn frames already wear it; the painted layer is the fallback.
    const top=hasDressed(g.zone,i)?null:wear(lk,i,face);
    if(top!=null&&helmet[i]>=0&&sheet){
      const [sx,sy,w,h]=helmetRects[helmet[i]];
      lk.save();lk.imageSmoothingEnabled=false;
      lk.translate(64+face,0);if(face<0)lk.scale(-1,1);
      lk.drawImage(sheet,sx,sy,w,h,-Math.round(w/2),top-h+(helmet[i]?4:3),w,h);
      lk.restore();
    }
  }
  tintActor(lk,light);
  c.drawImage(layer,Math.round(x)-64,Math.round(feet)-80);
}
export const armorName=(i,lang)=>armors[i]?.[lang]??'';
export const weaponName=(i,lang)=>arms[i]?.[lang]??'';
