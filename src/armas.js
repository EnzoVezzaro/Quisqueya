import {artFile} from './artFiles.js';
// Weapon combat and the weapon/armour layers drawn on every hero.
// V strikes with the era's equipped weapon; X keeps the echo abilities.
import {fanPose,strokes,ranged,weaponPose} from './cuchillos.js';
import {duckFrame,drop} from './agacharse.js';
import {aimOf,terrainContact,targetY,strikeThreat} from './forja.js';
import {arms,armors,kinds,weaponOf,armorOf} from './equipo.js';
import {weaponRects,armorRects,helmetRects} from './armasAtlas.js';

// Where the hand closes on each sprite, as a fraction of its rectangle.
const grips=[[.15,.5],[.12,.55],[.5,.5],[.15,.5],[.3,.6],[.3,.6],[.12,.5],[.3,.6],[.33,.33],[.3,.6],[.1,.45],[.3,.75],[.3,.6],[.4,.75],[.25,.75],[.12,.5],[.15,.5]];
// Armour worn on the torso, and the helmet each piece adds (-1: none).
const torso=[true,true,true,false,true],helmet=[-1,0,-1,1,-1];
const blades=new Set(['melee','thrust']);

let sheet=null,loading;
export function loadArms(){
  return loading??=(async()=>{
    const img=new Image();
    img.src='./assets/'+artFile('armas');
    await img.decode();
    sheet=img;
  })();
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
  g.swing={age:0,duration:w.kind==='fan'?.30:(ranged[id]?.[0]??.26),face,aim:[ux,uy],id};
  g.armCool=w.cool;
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
    case 'spread':for(const a of [-.16,0,.16])shot(a,{life:.3,radius:5});emit('gunshot');break;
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
    if(a.kind==='rocket'){
      const speed=Math.hypot(a.vx,a.vy),grow=Math.min(620,speed+dt*700)/speed;
      a.vx*=grow;a.vy*=grow;
      if(Math.random()<.6)g.particles.push({x:a.x-a.vx*.02,y:a.y-a.vy*.02,vx:-a.vx*.05,vy:-30,color:'#c9c2b3',t:.3});
    }
    const oldX=a.x,oldY=a.y;
    a.x+=a.vx*dt;a.y+=a.vy*dt;
    const contact=terrainContact(g.area.tiles,a,oldX,oldY);
    if(contact){
      if(a.kind==='rocket')boom(g,contact.x,contact.y-6,a.damage,emit,spawned);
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
    if(a.kind==='rocket'){boom(g,a.x,a.y,a.damage,emit,spawned);return false;}
    strikeThreat(g,h,a.damage,a.half||a.full,emit);
    if(!a.melee&&!a.still)return false;
  }
  if(a.life>0)return true;
  if(a.kind==='rocket')boom(g,a.x,a.y,a.damage,emit,spawned);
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
  g.blasts=(g.blasts||[]).filter(b=>(b.age+=dt)<.45);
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
      c.save();c.translate(hx,hy);c.scale(face,1);
      c.globalAlpha*=Math.sin(progress*Math.PI*.8)*Math.min(1,(end+.1-u)*10);
      if(w.kind==='thrust'){
        c.rotate(angle);c.fillStyle='#fff3bd';
        c.fillRect(length-11,-3,12,1);c.fillRect(length-8,3,9,1);
      }else{
        const from=aim+keys[1][3],back=angle+Math.max(-1.35,Math.min(1.35,from-angle));
        for(let i=0;i<3;i++){
          c.strokeStyle=['#fffde6','#ffe9b099','#ffcd7144'][i];c.lineWidth=2;
          c.beginPath();c.arc(0,0,length-1-i*3,back+(angle-back)*i*.18,angle,back>angle);c.stroke();
        }
      }
      c.restore();
    }
  }else angle=motionPose?.blade??aim;
  drawWeapon(c,id,hx,hy,face,angle);
  if(!ranged[id]||s.age>.17)return;
  const [,,,height]=weaponRects[id];
  const offset=(.32-grips[id][1])*height;
  c.save();c.translate(Math.round(hx),Math.round(hy));c.scale(face,1);c.rotate(angle);
  c.translate(Math.round(length),Math.round(offset));
  if(w.kind==='arrow'||w.kind==='bolt'){
    if(!reduced&&s.age<.08){
      c.globalAlpha*=1-s.age/.08;
      c.fillStyle='#fff4c2';c.fillRect(-4,0,10,1);
      c.fillRect(1,-2,1,5);
    }
  }else{
    const f=s.age/.085,large=w.heavy||w.kind==='spread';
    if(f<1){
      const r=reduced?3:Math.round((large?12:8)*(1-.55*f));
      c.fillStyle='#ff912d';c.fillRect(0,-2,r,5);
      c.fillStyle='#ffe68b';c.fillRect(2,-3,2,7);c.fillRect(0,-1,r+2,3);
      c.fillStyle='#fffdeb';c.fillRect(0,0,r+3,1);
    }
    if(!reduced){
      c.globalAlpha*=.65*(1-s.age/.17);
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
    case 'shot':case 'spread':
      if(!reduced){
        line(a.kind==='spread'?10:19,'#ffbc4388',2);
        line(a.kind==='spread'?5:10,'#ffedac',1);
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

// Armour is painted onto the hero's own pixels: the body is drawn into an
// offscreen layer, the armour texture fills the torso band where there are
// pixels, and a helmet sits on the detected crown.
let layer,lk;
export function armourLayer(){
  if(!layer){
    layer=document.createElement('canvas');layer.width=128;layer.height=112;
    lk=layer.getContext('2d',{willReadFrequently:true});
  }
  lk.clearRect(0,0,128,112);
  return lk;
}
function crown(){
  const d=lk.getImageData(0,0,128,112).data;
  for(let y=0;y<100;y++){
    let sum=0,n=0;
    for(let x=56;x<=72;x++)if(d[(y*128+x)*4+3]>40){sum+=x;n++;}
    if(n){
      for(let yy=y+1;yy<y+5;yy++)for(let x=52;x<=76;x++)if(d[(yy*128+x)*4+3]>40){sum+=x;n++;}
      return [y,Math.round(sum/n)];
    }
  }
  return null;
}
export function dress(c,g,x,feet,face){
  const i=armorOf(g.gear,g.zone);
  if(i>=0&&sheet){
    const top=crown();
    if(top){
      const [y,hx]=top;
      lk.save();
      lk.imageSmoothingEnabled=false;
      if(torso[i]){
        const [sx,sy,w,h]=armorRects[i];
        lk.globalCompositeOperation='source-atop';
        lk.globalAlpha=.9;
        lk.translate(hx,0);if(face<0)lk.scale(-1,1);
        lk.drawImage(sheet,sx,sy,w,h,-8,y+11,16,17);
        lk.setTransform(1,0,0,1,0,0);
        lk.globalAlpha=1;
      }
      if(helmet[i]>=0){
        const [sx,sy,w,h]=helmetRects[helmet[i]];
        lk.globalCompositeOperation='source-over';
        lk.translate(hx,0);if(face<0)lk.scale(-1,1);
        lk.drawImage(sheet,sx,sy,w,h,-Math.round(w/2),y-h+(helmet[i]?4:3),w,h);
      }
      lk.restore();
    }
  }
  c.drawImage(layer,Math.round(x)-64,Math.round(feet)-80);
}
export const armorName=(i,lang)=>armors[i]?.[lang]??'';
export const weaponName=(i,lang)=>arms[i]?.[lang]??'';
