import {spriteSheet} from './tintas.js';
// Weapons and attack effects for the period roles: the weapon rides in the
// hand, rises during the wind-up and sweeps, fires or lunges on the strike.
import {drawWeapon} from './armas.js';
import {weaponRects} from './armasAtlas.js';
import {styles} from './ataques.js';
import {lashHands} from './mayoralFrames.js';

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
  }else if(s.kind==='whip')whip(c,q,s,a,hx,hy,feet,dir,t,ax);
  else if(s.kind==='toss')cash(c,q,a,hx,feet,cam,t);
  else if(s.kind==='flash')ringLight(c,q,a,hx,hy,ax,feet,t);
  if(q.bolt){
    const bx=Math.round(q.bolt.x-cam),by=Math.round(q.bolt.y),d=Math.sign(q.bolt.vx);
    c.fillStyle='#ffcf5966';c.fillRect(d>0?bx-14:bx,by-1,14,2);
    c.fillStyle='#fff4c2';c.fillRect(bx-2,by-1,4,3);
  }
}

// The overseer's whip: a 16-link leather thong that follows its handle with
// a small delay per link, so a swing rolls down the lash as a loop and the
// tip arrives last. One clock covers wind-up, lash and recovery.
const LINKS=16,LAG=.0045,REST=1.35,BACK=-2.55,FWD=.22,SNAP=.065;
const smooth=u=>u*u*(3-2*u);
const clamp01=u=>Math.max(0,Math.min(1,u));
// Handle angle at whip time T (0 = start of the wind-up, W = the lash).
function handle(T,W){
  if(T<=0)return REST;
  if(T<W)return lerp(REST,BACK,smooth(clamp01(T/(W*.8))));
  const s=T-W;
  if(s<SNAP){const u=s/SNAP;return lerp(BACK,FWD,u*u);}
  return lerp(FWD,REST,smooth(clamp01((s-SNAP-.08)/.35)));
}
// How much of the thong is uncoiled.
function payout(T,W){
  if(T<W)return lerp(.3,1,smooth(clamp01(T/(W*.4))));
  return lerp(1,.3,smooth(clamp01((T-W-.2)/.3)));
}
function lashPoints(x,y,dir,T,W,floor){
  const step=92*payout(T,W)/LINKS,pts=[[x,y]];
  for(let i=1;i<=LINKS;i++){
    const ang=handle(T-i*LAG,W)+.012*i*Math.max(0,1-Math.abs(T-W)*4);
    // Leather droops when the lash is held still and flies straight on the snap.
    const sag=1.3*(i/LINKS)**2*clamp01(Math.abs(T-W-.08)*6);
    let dx=Math.cos(ang),dy=Math.sin(ang)+sag;
    const n=Math.hypot(dx,dy);dx/=n;dy/=n;
    const [px,py]=pts[i-1];
    pts.push([px+dx*step*dir,Math.min(floor,py+dy*step)]);
  }
  return pts;
}
function coil(c,hx,hy,dir,t){
  // Looped and hung at the hip; the short tail sways a pixel as he walks.
  const cx=Math.round(hx-dir*2),cy=Math.round(hy+7);
  for(const [ox,oy,r] of [[0,0,5],[1,1,4],[-1,2,4]]){
    const ring=[];
    for(let i=0;i<=12;i++){const k=i*Math.PI/6;ring.push([cx+ox*dir+Math.cos(k)*r,cy+oy+Math.sin(k)*r*.75]);}
    for(let i=1;i<ring.length;i++)limb(c,...ring[i-1],...ring[i],3,'#1a0f08');
    for(let i=1;i<ring.length;i++)limb(c,...ring[i-1],...ring[i],1,'#8a5229');
  }
  const sway=Math.round(Math.sin((t||0)*3));
  limb(c,cx,cy+5,cx-dir*3+sway,cy+14,2,'#1a0f08');
  limb(c,cx,cy+5,cx-dir*3+sway,cy+13,1,'#7a4723');
  c.fillStyle='#3b2412';c.fillRect(Math.round(hx)-1,Math.round(hy)-1,3,8);
}
// While lashing, the overseer is drawn from mayoral.png (tools/mayoral.py):
// eight full cels with the arm painted in, on the walk cycle's canvas and
// foot anchor, so he keeps his size. Like a 16-bit sprite, the lash is a few
// held key poses: three for the wind-up (the last held as the tell), three
// quick ones for the snap and two to recover. Only the thong is drawn here.
let body,inkedBody;
const EIGHTH=Math.PI/8;
const lashTime=a=>a.phase==='recover'?a.t<.27:true;
export function lashing(q){
  if(q.role!=='overseer'||!q.attack||!lashTime(q.attack)||typeof Image==='undefined')return false;
  body??=Object.assign(new Image(),{src:'./assets/mayoral.png'});
  if(!body.complete||!body.naturalWidth)return false;
  inkedBody??=spriteSheet(body);
  return true;
}
// Key pose for an attack moment: whip clock, baked cel and smear.
export function lashKey(a,W){
  if(a.phase==='wind'){
    const u=a.t/W;
    return u<.3?{T:.1*W,cel:0}:u<.6?{T:.45*W,cel:1}:{T:.97*W,cel:2};
  }
  if(a.phase==='strike')
    return a.t<.05?{T:W+.035,cel:3,smear:.035}:a.t<.1?{T:W+.08,cel:4,smear:.04}:{T:W+.14,cel:5};
  return a.t<.12?{T:W+.24,cel:6}:{T:W+.4,cel:7};
}
function cel(c,ax,feet,dir,k){
  c.save();c.translate(Math.round(ax),Math.round(feet));c.scale(dir,1);c.imageSmoothingEnabled=false;
  c.drawImage(inkedBody,k*64,0,64,52,-32,-50,64,52);
  c.restore();
}
// A limb as stacked square stamps, so it stays on the pixel grid.
function limb(c,x0,y0,x1,y1,w,color){
  const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)));
  c.fillStyle=color;
  for(let i=0;i<=n;i++){
    const x=lerp(x0,x1,i/n),y=lerp(y0,y1,i/n);
    c.fillRect(Math.round(x-w/2),Math.round(y-w/2),w,w);
  }
}
// The thong in pixels: a dark outline that thins toward the tip, a leather
// core and a lighter cracker.
function pixelLash(c,pts){
  for(let i=1;i<pts.length;i++)limb(c,...pts[i-1],...pts[i],i<LINKS*.6?3:2,'#1a0f08');
  for(let i=1;i<pts.length;i++)limb(c,...pts[i-1],...pts[i],1,i<LINKS*.5?'#a8683a':'#7a4723');
  const [tx,ty]=pts[LINKS],[px,py]=pts[LINKS-1];
  limb(c,tx,ty,tx+(tx-px)*.8,ty+(ty-py)*.8,1,'#f0e2c0');
}
// Smear frame: pale pixel trails of where the lash just was.
function smear(c,trails){
  trails.forEach((pts,k)=>{
    c.globalAlpha=k?.55:.3;
    for(let i=LINKS/2;i<pts.length;i++)limb(c,...pts[i-1],...pts[i],2,'#fff4c2');
  });
  c.globalAlpha=1;
}
function whip(c,q,s,a,hx,hy,feet,dir,t,ax=hx-dir*7){
  if(!a)return coil(c,hx,hy,dir,t);
  const W=Math.max(.2,a.wind||s.wind);
  if(a.phase==='recover'&&a.t>=.27)return coil(c,hx,hy,dir,t);
  const key=lashKey(a,W),T=key.T,floor=feet-1.5;
  const posed=lashing({role:'overseer',attack:a});
  let x,y,Ha;
  if(posed){
    const [fx,fy,eighths]=lashHands[key.cel];
    x=Math.round(ax)+fx*dir;y=Math.round(feet)+fy;Ha=eighths*EIGHTH;
  }else{
    Ha=Math.round(handle(T,W)/EIGHTH)*EIGHTH;
    x=Math.round(hx+Math.cos(Ha)*3*dir);y=Math.round(hy+Math.sin(Ha)*3);
  }
  const grip=(hx,hy,h)=>[hx+Math.cos(h)*8*dir,hy+Math.sin(h)*8];
  const [ex,ey]=grip(x,y,Ha);
  const pts=lashPoints(ex,ey,dir,T,W,floor);
  if(key.smear&&t){
    smear(c,[1,.5].map(k=>{
      const Tb=T-key.smear*k,[bx,by]=grip(x,y,handle(Tb,W));
      return lashPoints(bx,by,dir,Tb,W,floor);
    }));
  }
  pixelLash(c,pts);
  const [tx,ty]=pts[LINKS];
  // Wooden handle, then the cel on top so the painted fist closes over it.
  limb(c,x,y,ex,ey,3,'#1a0f08');limb(c,x,y,ex,ey,1,'#a8703a');
  if(posed)cel(c,ax,feet,dir,key.cel);
  if(a.phase==='wind'&&t&&a.t/W>.6&&Math.floor(t*12)%2)spark(c,tx,ty,2,'#ff7a5c');
  if(a.phase==='strike'&&a.t>=.1){
    // The crack: a white burst at the tip, then a ring of yard dust.
    const u=clamp01((a.t-.1)/.08);
    spark(c,tx,ty,u<.5?7:4,u<.5?'#ffffff':'#fff4c2');
    if(t){
      c.fillStyle='#d9c3a0';
      for(let i=0;i<8;i++){
        const k=i*Math.PI/4,r=5+8*u;
        c.fillRect(Math.round(tx+Math.cos(k)*r)-1,Math.round(ty+Math.sin(k)*r*.6)-1,2,2);
      }
    }
  }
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
    const land=a.toss.y1===undefined?q.floor:a.toss.y1;
    if(land!==null){c.beginPath();c.ellipse(mx,land,24,5,0,0,Math.PI*2);c.stroke();}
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
