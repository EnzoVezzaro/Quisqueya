// Weapons and attack effects for the period roles: the weapon rides in the
// hand, rises during the wind-up and sweeps, fires or lunges on the strike.
import {drawWeapon} from './armas.js';
import {weaponRects} from './armasAtlas.js';
import {styles} from './ataques.js';

const ease=u=>1-(1-u)*(1-u);
const lerp=(a,b,u)=>a+(b-a)*u;
const spark=(c,x,y,r,color='#fff4c2')=>{
  c.fillStyle=color;
  c.fillRect(Math.round(x-r),Math.round(y)-1,Math.round(2*r),2);
  c.fillRect(Math.round(x)-1,Math.round(y-r),2,Math.round(2*r));
};

// Angle of the held weapon in the facing direction (0 forward, negative up).
function heldAngle(s,a){
  const rest=s.kind==='shoot'?.55:.95;
  if(!a)return rest;
  const u=a.phase==='wind'?Math.min(1,a.t/a.wind):a.phase==='strike'?Math.min(1,a.t/.16):Math.min(1,a.t/.32);
  const raised={slash:-2.3,lunge:-.15,shoot:-.05}[s.kind]??rest;
  if(a.phase==='wind')return lerp(rest,raised,ease(u));
  if(a.phase==='strike'){
    if(s.kind==='slash')return lerp(-2.3,.9,ease(u));
    if(s.kind==='shoot')return -.05-.35*(1-u);
    return raised;
  }
  return lerp(s.kind==='slash'?.9:raised,rest,u);
}

export function enemyGear(c,q,ax,feet,t,cam){
  const s=styles[q.role];
  if(!s)return;
  const a=q.attack,dir=q.facing||1;
  // Wind-up shiver so the tell reads even on a busy street.
  const shake=a?.phase==='wind'&&t?(Math.floor(t*30)%2?1:-1):0;
  const pull=a?.kind==='lunge'&&a.phase==='wind'?-6:0;
  const hx=ax+dir*(7+pull)+shake,hy=feet-23;
  if(s.weapon>=0){
    const angle=heldAngle(s,a);
    drawWeapon(c,s.weapon,hx,hy,dir,angle);
    const length=weaponRects[s.weapon][2]*.72;
    const tx=hx+Math.cos(angle)*length*dir,ty=hy+Math.sin(angle)*length;
    if(a?.phase==='wind'&&t&&Math.floor(t*12)%2)spark(c,tx,ty,3,'#ff7a5c');
    if(a?.phase==='strike'){
      if(s.kind==='shoot'){
        const fade=Math.max(0,1-a.t/.14);
        if(t&&fade>0){
          c.fillStyle='#ffb747';
          c.fillRect(Math.round(tx),Math.round(ty)-1,dir*Math.round(10*fade),3);
        }
        spark(c,tx,ty,t?2+4*fade:3);
      }
      if(s.kind==='slash'){
        c.save();c.translate(hx,hy);if(dir<0)c.scale(-1,1);
        c.strokeStyle='#fffde6';c.globalAlpha=.7;c.lineWidth=3;
        c.beginPath();c.arc(0,0,length+2,-2.3,angle);c.stroke();
        c.restore();
      }
      if(s.kind==='lunge')for(let i=0;i<3;i++){
        c.fillStyle='#d9c3a088';c.fillRect(Math.round(ax-dir*(10+i*7)),feet-3-i,5-i,3);
      }
    }
  }else if(s.kind==='whip')whip(c,q,s,a,hx,hy,feet,dir,t);
  else if(s.kind==='toss')cash(c,q,a,hx,feet,cam,t);
  else if(s.kind==='flash')ringLight(c,q,a,hx,hy,ax,feet,t);
  if(q.bolt){
    const bx=Math.round(q.bolt.x-cam),by=Math.round(q.bolt.y),d=Math.sign(q.bolt.vx);
    c.fillStyle='#ffcf5966';c.fillRect(d>0?bx-14:bx,by-1,14,2);
    c.fillStyle='#fff4c2';c.fillRect(bx-2,by-1,4,3);
  }
}

// The overseer's whip: coiled at the hip, cracked low along the ground.
function whip(c,q,s,a,hx,hy,feet,dir,t){
  c.strokeStyle='#5a3418';c.lineWidth=2;
  if(!a||a.phase==='recover'){
    c.beginPath();c.arc(hx,hy+6,4,0,Math.PI*2);c.stroke();
    return;
  }
  if(a.phase==='wind'){
    // Lash drawn back overhead.
    const u=Math.min(1,a.t/a.wind);
    c.beginPath();c.moveTo(hx,hy);
    c.quadraticCurveTo(hx-dir*14,hy-22*u,hx-dir*(20+8*u),hy-8-10*u);c.stroke();
    return;
  }
  const u=Math.min(1,a.t/.18),reach=s.reach*ease(u);
  c.beginPath();c.moveTo(hx,hy);
  for(let i=1;i<=8;i++){
    const k=i/8,wave=Math.sin(k*9-(t||0)*40)*4*(1-k);
    c.lineTo(hx+dir*reach*k,lerp(hy,feet-5,k)+wave);
  }
  c.stroke();
  if(u>.7)spark(c,hx+dir*reach,feet-5,4);
}
// The fixer's bundle of banknotes, overhead and then in flight.
function bundle(c,x,y){
  c.fillStyle='#1a0f1c';c.fillRect(Math.round(x)-6,Math.round(y)-4,12,8);
  c.fillStyle='#5fa35a';c.fillRect(Math.round(x)-5,Math.round(y)-3,10,6);
  c.fillStyle='#d8e8b0';c.fillRect(Math.round(x)-1,Math.round(y)-3,2,6);
}
function cash(c,q,a,hx,feet,cam,t){
  if(!a)return;
  if(a.phase==='wind')bundle(c,hx,feet-48-Math.min(1,a.t/a.wind)*6);
  if(a.toss&&!a.toss.done&&a.phase==='strike'){
    const mx=Math.round(a.toss.x1-cam);
    c.strokeStyle=t&&Math.floor(t*14)%2?'#ffe08a':'#ff5b4f';c.lineWidth=2;
    c.beginPath();c.ellipse(mx,q.floor,24,5,0,0,Math.PI*2);c.stroke();
    bundle(c,a.toss.x-cam,a.toss.y);
  }
}
// The influencer's ring light: raised during the wind-up, a bright ring
// that runs along the pavement both ways.
function ringLight(c,q,a,hx,hy,ax,feet,t){
  const lift=a?.phase==='wind'?-14:0;
  c.strokeStyle='#fff4c2';c.lineWidth=2;
  c.beginPath();c.arc(hx,hy-6+lift,5,0,Math.PI*2);c.stroke();
  if(a?.phase==='wind'&&t&&Math.floor(t*10)%2){c.fillStyle='#fff4c288';c.fillRect(hx-6,hy-12+lift,12,12);}
  if(a?.phase==='strike'&&a.ring!==undefined){
    for(const d of [-1,1]){
      const x=Math.round(ax+d*a.ring);
      c.fillStyle='#fff4c2';c.fillRect(x-2,feet-14,4,14);
      c.fillStyle='#ffcf5988';c.fillRect(x-6,feet-8,12,8);
    }
  }
}
