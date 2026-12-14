import {beams,SWEEP,REACH} from './vigilancia.js';
// A reflector bolted under each balcony sweeps the sidewalk. It cannot light
// the balcony above it, and the doorway right below is its blind spot.
const HEAD=268,FLOOR=320;

export function lampArt(c,g,cam,t,reduced,lang){
  const lamps=g.area.lamps;
  if(!lamps)return;
  lamps.forEach((l,i)=>{
    const x=Math.round(l.x-cam);
    if(x<-SWEEP-60||x>640+SWEEP+60)return;
    // Doorway (zaguán): dark arch with a stone frame.
    c.fillStyle='#6b5a4a';c.fillRect(x-17,FLOOR-54,34,54);
    c.fillStyle='#120c16';c.fillRect(x-13,FLOOR-46,26,46);
    c.fillRect(x-9,FLOOR-50,18,4);
    if(g.hidden&&Math.abs(g.p.x+9-l.x)<20){c.fillStyle='#04060cb0';c.fillRect(x-13,FLOOR-46,26,46);}
    // Iron railing on the balcony above.
    c.fillStyle='#2a2630';
    c.fillRect(x-72,256-14,144,2);
    for(let r=-70;r<=70;r+=10)c.fillRect(x+r,256-14,2,14);
    // Reflector housing.
    c.fillStyle='#3a3440';c.fillRect(x-6,HEAD-8,12,8);
    c.fillStyle='#fffbe0';c.fillRect(x-4,HEAD-2,8,3);
    const alarm=(g.seen?.[i]||0)>0;
    const sweepT=g.clock; // always where the hitbox is, even with reduced motion
    for(const b of beams(l,sweepT)){
      const bx=Math.round(b-cam);
      const cone=c.createLinearGradient(0,HEAD,0,FLOOR);
      cone.addColorStop(0,alarm?'#ff5b4fd0':'#fffbe0d0');
      cone.addColorStop(1,alarm?'#ff5b4f70':'#fff3c470');
      c.fillStyle=cone;
      c.beginPath();c.moveTo(x-3,HEAD);c.lineTo(x+3,HEAD);
      c.lineTo(bx+REACH,FLOOR);c.lineTo(bx-REACH,FLOOR);c.closePath();c.fill();
      // Hard pixel edges on the cone so it reads as light, not haze.
      c.strokeStyle=alarm?'#ff5b4f':'#fffbe0';c.lineWidth=1;
      c.beginPath();c.moveTo(x-3,HEAD);c.lineTo(bx-REACH,FLOOR);c.moveTo(x+3,HEAD);c.lineTo(bx+REACH,FLOOR);c.stroke();
      c.fillStyle=alarm?'#ff5b4fc0':'#fffbe0c0';
      c.beginPath();c.ellipse(bx,FLOOR-1,REACH,5,0,0,Math.PI*2);c.fill();
    }
    // The arch repeats the courier's down gesture. When the player
    // takes cover the marker turns into a closed eye.
    const safe=g.hidden&&Math.abs(g.p.x+9-l.x)<20;
    const y=HEAD+15+(reduced||safe?0:Math.round(3*Math.sin(t*5)));
    c.fillStyle='#061726';c.fillRect(x-9,y-8,18,16);
    c.fillStyle='#82fce3';
    if(safe){
      c.fillRect(x-6,y,12,2);
      for(const k of [-6,0,6])c.fillRect(x+k-1,y+2,2,3);
    }else{
      c.fillRect(x-1,y-6,3,7);
      for(let j=0;j<6;j++)c.fillRect(x-j,y+5-j,1+2*j,1);
    }
  });
}
