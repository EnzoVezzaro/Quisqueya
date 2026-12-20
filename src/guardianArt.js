import {impact} from './tempestArt.js';
import {guardPose,flyingHat,dustFront} from './ataquesVigilancia.js';
import {fx,loop,stamp,figure,bead,motorcycle} from './estampas.js';
import {rows} from './pasos.js';
import {guarded,needed,sole,linger,restY} from './guardian.js';
import {drawWeapon} from './armas.js';
import {enemyGear,lashing} from './ataquesArt.js';
import {styles} from './ataques.js';

// The leader and every prop come from the approved era cast (pasos.png) and
// object stamps (objetos.png), at the protagonists' own 64 × 52 frame scale.
const red='#ff5b4f',teal='#4ff7e0';
const floor=320;
const SCALE=1;
// The overseer lashes twice, .7 s apart: lash, recover, quick re-wind, lash.
function lashCycle(age){
  const k=age<.7?age:age-.7;
  if(k<.18)return {kind:'whip',phase:'strike',t:k,wind:.2};
  if(k<.5||age>=.7)return {kind:'whip',phase:'recover',t:k-.18,wind:.2};
  return {kind:'whip',phase:'wind',t:k-.5,wind:.2};
}

// The red lane ends on the surface the prop will hit: the yard or a ledge.
function lane(c,x,t,ground=floor){
  c.fillStyle='#ff4a3c30';c.fillRect(x-22,40,44,ground-40);
  c.fillStyle=red;
  c.fillRect(x-22,ground-4,44,4);
  if(Math.floor(t*10)%2){c.fillRect(x-3,ground-20,6,10);c.fillRect(x-3,ground-7,6,3);}
}
function chevrons(c,x,y,t){
  for(let i=0;i<3;i++){
    const ax=x-i*14-(Math.floor(t*12)%2)*3;
    c.fillStyle=i?'#ff5b4f99':red;
    c.beginPath();c.moveTo(ax,y-7);c.lineTo(ax-9,y);c.lineTo(ax,y+7);c.lineTo(ax-3,y);c.closePath();c.fill();
  }
}
function shadow(c,x,w=26,y=floor){c.fillStyle='#0a0c2355';c.fillRect(Math.round(x-w/2),y-2,w,3);}
// A falling prop's shadow sharpens and widens as it nears the surface below.
function castShadow(c,h,x,w){
  if(h.spent||h.landed!=null||h.ground==null)return;
  const k=Math.max(0,Math.min(1,1-(h.ground-sole[h.look]-h.y)/260));
  c.globalAlpha=.25+.75*k;shadow(c,x,Math.round(w*(.45+.55*k)),h.ground);c.globalAlpha=1;
}

function hazard(c,h,cam,t,g,reduced){
  const x=Math.round(h.x-cam),ground=h.ground??restY(g,h.x),live=!h.spent&&h.landed==null;
  if(h.impact!=null)impact(c,x,ground,h.impact);
  if(h.kind==='drop')castShadow(c,h,x,h.look==='bale'?32:22);
  // Once a prop has rested a while, it fades instead of popping out.
  const fade=h.landed!=null?Math.max(0,Math.min(1,(linger[h.look]-h.landed)/.25)):1;
  c.save();c.globalAlpha=fade;
  switch(h.look){
    case 'barrel':
      shadow(c,x);figure(c,rows.barrel*4+((Math.floor(h.x/9)%4)+4)%4,x,floor,1);break;
    case 'bale':
      if(live)lane(c,x,t,ground);
      stamp(c,2,x,h.y+10,34);break;
    case 'letter':
      if(live)lane(c,x,t,ground);stamp(c,9,x,h.y+14,30);break;
    case 'ball':
      if(h.kind==='drop'&&live)lane(c,x,t,ground);
      {
        const r=h.kind==='drop'?10:6;
        c.fillStyle='#1b1440';c.beginPath();c.arc(x,h.y,r+1,0,7);c.fill();
        c.fillStyle='#4b5272';c.beginPath();c.arc(x,h.y,r,0,7);c.fill();
        c.fillStyle='#c9d1ef';c.fillRect(x-r/2,h.y-r/2,2,2);
        if(h.kind==='shot'){c.fillStyle='#ffffff55';c.fillRect(x+r,h.y-1,14,2);}
      }
      break;
    case 'flyer':
      if(h.landed==null)c.fillStyle='#ff5b4f2e',c.fillRect(Math.round(h.x0-cam)-52,40,104,280);
      // Settled, the sheet lies in its flattest frame.
      figure(c,rows.paper*4+(h.landed!=null?0:loop(t+h.x0,8,4)),x,h.y+24,1);break;
    case 'caravan':
      shadow(c,x,44);motorcycle(c,x,floor,-1,-h.x,!!t);break;
    case 'rush':break;
    case 'dust':dustFront(c,x,floor,t);break;
    case 'wave':
      c.strokeStyle='#ffe2a8';c.lineWidth=3;
      for(const r of [8,14,20]){c.beginPath();c.arc(x+r,h.y,r,2.2,4.1);c.stroke();}
      break;
    case 'hat':if(!h.deflected)shadow(c,x,20);break;
    // Signature moves.
    case 'coin':
      if(live)lane(c,x,t,ground);
      for(let i=0;i<3;i++){
        const y=Math.round(h.y-i*9);
        c.fillStyle='#1a0f1c';c.beginPath();c.arc(x+(i-1)*4,y,6,0,7);c.fill();
        c.fillStyle=Math.floor(t*12+i)%2?'#ffd34a':'#e8a92e';c.beginPath();c.arc(x+(i-1)*4,y,5,0,7);c.fill();
        c.fillStyle='#fff4c2';c.fillRect(x+(i-1)*4-2,y-3,2,2);
      }
      break;
    case 'crack':{
      c.strokeStyle='#fff4c2';c.lineWidth=2;c.beginPath();
      for(let i=0;i<=6;i++)c.lineTo(x+i*5,floor-4-(i%2?7:0)-Math.sin(t*40+i)*2);
      c.stroke();
      c.fillStyle='#d9c3a088';c.fillRect(x-4,floor-4,40,4);
      break;
    }
    case 'seal':
      if(h.landed!=null){
        // Stamped flat: the wax disc spreads into a low, wide blot.
        const y=Math.round(ground-5);
        c.fillStyle='#1a0f1c';c.beginPath();c.ellipse(x,y,15,6,0,0,7);c.fill();
        c.fillStyle='#b3261e';c.beginPath();c.ellipse(x,y,14,5,0,0,7);c.fill();
        c.fillStyle='#e2574c';c.beginPath();c.ellipse(x-2,y-1,8,2,0,0,7);c.fill();
        c.fillStyle='#7d1712';c.fillRect(x-4,y,8,1);
        break;
      }
      if(live)lane(c,x,t,ground);
      c.fillStyle='#1a0f1c';c.beginPath();c.arc(x,h.y,13,0,7);c.fill();
      c.fillStyle='#b3261e';c.beginPath();c.arc(x,h.y,12,0,7);c.fill();
      c.fillStyle='#e2574c';c.beginPath();c.arc(x-2,h.y-2,7,0,7);c.fill();
      c.fillStyle='#7d1712';c.fillRect(x-4,h.y-1,8,2);c.fillRect(x-1,h.y-4,2,8);
      break;
    case 'lance':{
      if(live)lane(c,x,t,ground);
      // The tip bites into the soil and the shaft quivers to a stop.
      const quiver=h.landed!=null&&!reduced?.16*Math.sin(h.landed*38)*Math.max(0,1-h.landed/.45):0;
      drawWeapon(c,8,x,h.y,1,Math.PI/2+quiver);
      if(h.landed!=null){c.fillStyle='#3a2617';c.fillRect(x-4,Math.round(ground)-1,8,2);}
      break;
    }
    case 'baton':
      shadow(c,x,18);
      // Tumbling end over end, the 24 px baton just grazes the floor.
      c.save();c.translate(x,floor-12);c.rotate(t*18);
      c.fillStyle='#1a0f1c';c.fillRect(-12,-3,24,6);c.fillStyle='#3a3046';c.fillRect(-11,-2,22,4);
      c.fillStyle='#8a7aa0';c.fillRect(-11,-2,4,4);c.restore();
      break;
    case 'bullet':
      c.fillStyle='#ffcf5966';c.fillRect(x,h.y-1,18,2);
      c.fillStyle='#fff4c2';c.fillRect(x-3,h.y-2,5,4);
      break;
    case 'cash':
      if(h.landed==null)c.fillStyle='#ff5b4f2e',c.fillRect(Math.round(h.x0-cam)-52,40,104,280);
      c.save();c.translate(x,h.y);c.rotate(h.landed!=null?0:Math.sin(t*6+h.x0)*.6);
      c.fillStyle='#1a0f1c';c.fillRect(-9,-5,18,10);c.fillStyle='#5fa35a';c.fillRect(-8,-4,16,8);
      c.fillStyle='#d8e8b0';c.fillRect(-2,-4,4,8);c.restore();
      break;
    case 'ring':
      c.fillStyle='#fff4c2';c.fillRect(x-2,floor-16,4,16);
      c.fillStyle='#ffcf5966';c.fillRect(x-10,floor-10,20,10);
      c.strokeStyle='#fff4c2';c.lineWidth=2;c.beginPath();c.ellipse(x,floor-3,14,4,0,0,7);c.stroke();
      break;
  }
  c.restore();
}

// The charged echo's aura would hide the brim just as it clears the player.
export function guardForeground(c,b,cam,reduced){
  if(b?.attack!=='hat')return;
  for(const h of b.hazards)flyingHat(c,b,h,Math.round(h.x-cam),reduced);
}

// Mega Man–style vertical health: three defenses, each split into hits.
function healthBar(c,g,b){
  const need=needed[g.difficulty??1],total=3*need;
  const left=(3-g.wards)*need-(b.state==='open'?Math.min(b.hits,need):0);
  const x=612,y0=72,h=150,step=h/total;
  c.fillStyle='#051627ed';c.fillRect(x-7,y0-6,14,h+12);
  c.strokeStyle='#ffcf59';c.lineWidth=1;c.strokeRect(x-6.5,y0-5.5,13,h+11);
  for(let i=0;i<total;i++){
    const y=Math.round(y0+h-(i+1)*step);
    c.fillStyle=i<left?(i%need===need-1?'#fff4d3':'#ffcf59'):'#2a2050';
    c.fillRect(x-4,y+1,8,Math.max(1,Math.round(step)-1));
  }
}

export function guardianArt(c,g,cam,t,reduced){
  if(!guarded(g.zone))return;
  const b=g.guardian;
  if(!b||b.state==='free')return;
  const row=rows[b.role];
  const x=Math.round(b.x-cam),state=b.state;
  const posed=b.family.id==='vigilancia'&&['warn','attack','open'].includes(state);
  let frame=Math.floor(b.stride/11)%4;
  if(state==='warn'||state==='open')frame=1;
  shadow(c,x,30*SCALE);
  if(!posed&&state==='warn'&&!reduced&&Math.floor(t*12)%2)fx(c,15,1,x,floor-58*SCALE,44);
  if(state==='down'){
    // Knocked flat: a quarter turn keeps the pixel grid intact.
    c.save();c.globalAlpha=Math.max(0,1-Math.max(0,b.age-1.2)/.7);
    c.translate(x,floor-12);c.rotate(Math.PI/2);figure(c,row*4+1,0,0,1,SCALE);c.restore();
    if(!reduced)fx(c,10,Math.min(7,Math.floor(b.age*6)),x,floor-30,56);
  }else{
    const jitter=b.flash>0&&!reduced?Math.round(3*Math.sin(b.flash*70)):0;
    const knock=(state==='open'?3:0)+Math.round((b.knock||0)*40);
    if(state==='open'&&Math.floor(t*8)%2){c.save();c.shadowColor=teal;c.shadowBlur=10;}
    const kind=styles[b.role]?.kind;
    const attack=!kind?null:state==='warn'?{kind,phase:'wind',t:b.age,wind:b.windup||1}:state==='attack'?(kind==='whip'?lashCycle(b.age):{kind,phase:'strike',t:Math.min(b.age,.15),wind:1}):null;
    const lash=!posed&&lashing({role:b.role,attack});
    if(posed)guardPose(c,b,x+jitter+knock,floor);
    else if(!lash)figure(c,row*4+frame,x+jitter+knock,floor,b.face,SCALE);
    if(state==='open'&&Math.floor(t*8)%2)c.restore();
    if(b.flash>.08&&!posed&&!lash){
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.7;
      figure(c,row*4+frame,x+jitter+knock,floor,b.face,SCALE);c.restore();
    }
    // The leader carries the role's period weapon and raises it on the tell.
    if(!posed&&styles[b.role]){
      enemyGear(c,{role:b.role,facing:b.face,attack,floor},x+jitter+knock,floor,reduced?0:t,cam);
    }
    if(b.glance){
      const u=b.glance.age/.25,gx=Math.round(b.glance.x-cam),gy=Math.round(b.glance.y);
      c.fillStyle='#fff4c2';c.globalAlpha=1-u;
      for(let i=0;i<6;i++){const a=i*1.05,d=4+u*12;c.fillRect(Math.round(gx+Math.cos(a)*d)-1,Math.round(gy+Math.sin(a)*d)-1,2,2);}
      c.globalAlpha=1;
    }
    if(state==='open'){
      if(!reduced)fx(c,10,loop(t,10),x,floor-58,40);
      const need=needed[g.difficulty??1];
      for(let i=0;i<need;i++)bead(c,x+(i-(need-1)/2)*10,floor-66,'#d0543a',i>=b.hits);
    }
    if(state==='break'&&!reduced)fx(c,10,Math.min(7,Math.floor(b.age*7)),x,floor-28,60);
  }
  // Warnings first, then live hazards on top.
  if(state==='warn'||state==='attack'&&b.attack==='letters')for(const h of b.pending){
    if(h.kind==='roll'&&h===b.pending[0])chevrons(c,x-30,floor-16,t);
    if(h.kind==='shot')chevrons(c,x-30,h.y,t);
    if(h.kind==='sweep'){
      const end=g.area.cols*32;
      c.fillStyle=Math.floor(t*10)%2?'#ff4a3c50':'#ff4a3c20';c.fillRect(end-604-cam,floor-48,450,48);
      c.fillStyle=teal;
      for(const lx of [end-480-cam,end-304-cam]){c.beginPath();c.moveTo(lx-7,240);c.lineTo(lx+7,240);c.lineTo(lx,232);c.fill();}
    }
    if(h.kind==='drop'&&h.x!==undefined)lane(c,Math.round(h.x-cam),t,restY(g,h.x));
    if(h.kind==='flutter'){c.fillStyle=red;c.fillRect(Math.round(h.x0-cam)-3,44,6,6);}
  }
  for(const h of b.hazards)hazard(c,h,cam,t,g,reduced);
  healthBar(c,g,b);
}
