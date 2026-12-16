import {fx,loop} from './estampas.js';
import {generations} from './generaciones.js';
import {aimHand} from './eraArt.js';

// The pose sheet has a shared foot anchor. Charge/release change the arms
// without stopping the run cycle or changing the player's collision box.
export function pose(g){
  const {p,power,clock}=g,cast=g.cast||g.swing;
  if(!power&&!cast)return -1;
  const phase=cast?cast.age/cast.duration:0;
  if(!p.onGround&&!p.boat)return cast?8:7;
  if(Math.abs(p.vx)>20&&!p.boat)return (cast?17:9)+Math.floor(p.runStep/16);
  if(cast)return phase<.11?4:phase<.78?5:6;
  return power<.09?0:power<.18?1:2+Math.floor(clock*5)%2;
}

const white='#fffde6';
function dot(c,x,y,r,color){
  c.fillStyle=color;
  c.fillRect(Math.round(x-r/2),Math.round(y-r/2),r,r);
}
function circle(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(Math.round(x),Math.round(y),r,0,Math.PI*2);c.fill();
}
function glow(c,x,y,r,color){
  const grad=c.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,color+'cf');grad.addColorStop(.48,color+'71');grad.addColorStop(1,color+'00');
  c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r);
}
function spark(c,x,y,r){
  dot(c,x,y,3,white);
  for(let i=2;i<=r;i++){
    dot(c,x,y-i,1,white);dot(c,x,y+i,1,white);
    if(i<r){dot(c,x-i,y,1,white);dot(c,x+i,y,1,white);}
  }
}

// A layered rising flame behind the silhouette. Render on a two-pixel grid
// so a full charge still reads clearly at the game's native resolution.
export function aura(c,x,feet,power,t,color,reduced){
  const full=power>=1;
  const radius=Math.round(14+power*14);
  const tick=reduced?0:Math.floor(t*13);
  glow(c,x,feet-24,radius*1.9,color);
  c.save();
  c.globalAlpha=.45+power*.48;
  for(let dx=-radius;dx<=radius;dx+=2){
    const side=dx/radius,shape=Math.sqrt(1-side*side);
    const wind=.5+.5*Math.sin(1.7*dx+.71*tick);
    const flame=(.5+.5*Math.cos(.37*dx-.44*tick))**3;
    const top=feet-18-shape*(21+12*power+power*(flame*15+wind*7));
    const bottom=feet-17+shape*19;
    const h=2*Math.round((bottom-top)/2);
    const y=Math.round(bottom)-h;
    c.fillStyle=color+'55';c.fillRect(x+dx,y,2,h);
    c.fillStyle=color;c.fillRect(x+dx,y,2,Math.min(h,2+Math.floor(flame*6)));
    if(full&&wind>.53)dot(c,x+dx+1,y+2,2,white);
    if(Math.abs(side)>.76)dot(c,x+dx,bottom-1,2,color);
  }
  if(!reduced)for(let i=0;i<7+power*9;i++){
    const step=(t*(.76+i%3*.23)+i*.618)%1;
    const dx=(i%2?1:-1)*(radius+4+i%5-11*step);
    dot(c,x+dx,feet-step*(42+power*31),i%3?2:3,i%3?color:white);
  }
  c.restore();
}

// This small vortex also marks a planted cutting, a catch, an echo stone,
// a historical task or an assembly desk. Its size follows interaction time.
export function focusLight(c,x,y,amount,t,color,reduced){
  const r=6+amount*12;
  glow(c,x,y,r*1.65,color);
  const time=reduced?0:t;
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3+time*3;
    const d=r+4*(1-amount);
    dot(c,x+Math.cos(a)*d,y+Math.sin(a)*d,2,i%2?color:white);
  }
  if(amount>.7)spark(c,x+7,y-6,4);
}

// Horizontal position of the cupped hand relative to each waist pivot.
const grip=[-5,-5,-4,-4,-5,-4,-6,-10,-10,-9,-12,-13,-13,-6,-5];
export function palms(c,x,feet,g,frame,color,reduced){
  const {power,p,cast}=g;
  const face=cast?.face??p.face;
  const t=reduced?0:g.clock;
  const swim=p.swim&&g.zone<=6;
  if(power){
    const row=generations[g.zone];
    const offset=swim?18:!row&&frame===0?10:!row&&frame===1?0:grip[row];
    const px=x+offset*face,py=feet-(swim?12:!row&&frame===0?25:21);
    const airborne=frame===7&&!swim;
    const radius=(2+5*power+.6*Math.sin(t*12))*(airborne?.57:1);
    glow(c,px,py,radius*2.5,color);
    circle(c,px,py,radius,color);
    circle(c,px,py,radius*.65,white);
    if(power>=1)spark(c,px,py,airborne?5:9);
    if(!reduced)for(let i=0;i<7;i++){
      const f=(i/7+t*1.65)%1,angle=i*2.39+t*2;
      dot(c,px+Math.cos(angle)*f*23,py+Math.sin(angle)*f*23,2,i%2?color:white);
    }
  }
  if(!cast)return;
  const u=cast.age/cast.duration;
  if(u>.72)return;
  const [ax,ay]=cast.aim||[face,0];
  // Aimed casts glow at the swung hand; level ones at the usual reach.
  const hand=swim?null:aimHand(g.zone,frame,face,cast.aim);
  const px=hand?x+hand[0]:x+face*(frame===4?16:24),py=hand?feet+hand[1]:feet-(swim?12:25)+ay*18;
  const heading=Math.atan2(ay,ax);
  const strength=1-u/.72,r=(7+9*cast.power)*strength;
  glow(c,px,py,r*1.48,color);
  circle(c,px,py,Math.max(1,r*.42),white);
  if(reduced)return;
  c.save();c.globalAlpha=strength;
  for(let i=-3;i<=3;i++){
    const a=i*.45,dist=(12+29*u)*(1+cast.power*.5);
    for(let j=0;j<5;j++){
      const d=dist-j*2;
      dot(c,px+Math.cos(heading+a)*d,py+Math.sin(heading+a)*d,2,j<3?color:white);
    }
  }
  c.restore();
}

export function drawEcho(c,a,x,color,reduced,t){
  const r=a.radius;
  if(a.id===3){
    c.strokeStyle=color;c.lineWidth=3;c.beginPath();c.arc(x,a.y,r,0,Math.PI*2);c.stroke();
    c.strokeStyle=white;c.lineWidth=1;c.beginPath();c.arc(x,a.y,r-3,0,Math.PI*2);c.stroke();
    for(let i=0;i<6;i++){
      const u=t*2+i*Math.PI/3;
      fx(c,3,loop(t,14),x+Math.cos(u)*r,a.y+Math.sin(u)*r,20);
    }
    return;
  }
  const speed=Math.hypot(a.vx,a.vy)||1;
  const dx=a.vx/speed,dy=a.vy/speed;
  if(a.skim){
    const floor=a.y+r;
    c.fillStyle=color;c.fillRect(Math.round(x)-6,floor-2,12,2);
    if(!reduced)for(let i=0;i<5;i++){
      const u=(t*5+i*.2)%1;
      dot(c,x-dx*(6+u*26),floor-2-7*Math.sin(u*Math.PI),2,i%2?color:white);
    }
  }
  if(!reduced)for(let i=6;i>0;i--){
    const d=i*r*.57;
    circle(c,x-d*dx,a.y-d*dy,r*(1-i*.13),color+(i>3?'65':'ac'));
  }
  glow(c,x,a.y,r*1.7,color);
  // Turn the echo's art along its flight when it is aimed up or down.
  c.save();c.translate(x,a.y);c.scale(dx<0?-1:1,1);c.rotate(Math.atan2(dy,Math.abs(dx)));
  fx(c,a.id,loop(t,16),0,0,Math.round(r*2.7),1);
  c.restore();
}

export function echoEnd(c,e,cam,color,reduced,t){
  const u=e.age/.28,k=1-u,r=e.radius;
  c.save();
  c.globalAlpha=k;
  if(e.side===undefined){
    // The last active frame anchors the collapse, including its trailing tail.
    const x=e.x-cam;
    drawEcho(c,{...e,radius:e.id===3?r:Math.max(1,r*k)},x,color,reduced,t);
    if(!reduced&&e.id!==3)for(let i=0;i<8;i++){
      const angle=i*2.4,d=r*(.6+u*(1+i%3));
      dot(c,x+Math.cos(angle)*d,e.y+Math.sin(angle)*d-8*u,1+Math.round(k*2),i%3?color:white);
    }
  }else{
    // Local y=0 is the surface. All fragments fan out on the exposed side.
    c.translate(Math.round(e.x-cam),Math.round(e.y));
    if(e.side)c.rotate(-e.side*Math.PI/2);
    const width=Math.round(r*(1+u*1.8));
    c.fillStyle=color;c.fillRect(-width,-3,2*width,3);
    c.fillStyle=white;c.fillRect(-width/2,-2,width,2);
    circle(c,0,-r*k*.65,r*k*.65,color);
    if(!reduced)for(let i=-5;i<=5;i++){
      const h=(r+10)*(.52+.43*Math.sin(i*17+1))*(1-Math.abs(i)*.08);
      const y=2+h*(k*.42+3*u*k);
      const x=i*(1+u*(r*.55+2));
      dot(c,x,-y,Math.ceil(3*k),i%2?color:white);
      if(u<.5)dot(c,x*.65,-y*.55,2,color);
    }
  }
  c.restore();
}
