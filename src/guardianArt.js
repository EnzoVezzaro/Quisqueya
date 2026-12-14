import {fx,loop,stamp,figure,bead} from './estampas.js';
import {rows} from './pasos.js';
import {guarded,needed} from './guardian.js';

// The leader and every prop come from the approved era cast (pasos.png) and
// object stamps (objetos.png), at the protagonists' own 64 × 52 frame scale.
const red='#ff5b4f',teal='#4ff7e0';
const floor=320;
const SCALE=1;

function lane(c,x,t){
  c.fillStyle='#ff4a3c30';c.fillRect(x-22,40,44,280);
  c.fillStyle=red;
  c.fillRect(x-22,316,44,4);
  if(Math.floor(t*10)%2){c.fillRect(x-3,300,6,10);c.fillRect(x-3,313,6,3);}
}
function chevrons(c,x,y,t){
  for(let i=0;i<3;i++){
    const ax=x-i*14-(Math.floor(t*12)%2)*3;
    c.fillStyle=i?'#ff5b4f99':red;
    c.beginPath();c.moveTo(ax,y-7);c.lineTo(ax-9,y);c.lineTo(ax,y+7);c.lineTo(ax-3,y);c.closePath();c.fill();
  }
}
function shadow(c,x,w=26){c.fillStyle='#0a0c2355';c.fillRect(Math.round(x-w/2),floor-2,w,3);}

function hazard(c,h,cam,t,b){
  const x=Math.round(h.x-cam);
  switch(h.look){
    case 'barrel':
      shadow(c,x);figure(c,rows.barrel*4+((Math.floor(h.x/9)%4)+4)%4,x,floor,1);break;
    case 'bale':
      lane(c,x,t);stamp(c,2,x,h.y+16,34);break;
    case 'letter':
      lane(c,x,t);stamp(c,9,x,h.y+14,30);break;
    case 'ball':
      if(h.kind==='drop')lane(c,x,t);
      {
        const r=h.kind==='drop'?10:6;
        c.fillStyle='#1b1440';c.beginPath();c.arc(x,h.y,r+1,0,7);c.fill();
        c.fillStyle='#4b5272';c.beginPath();c.arc(x,h.y,r,0,7);c.fill();
        c.fillStyle='#c9d1ef';c.fillRect(x-r/2,h.y-r/2,2,2);
        if(h.kind==='shot'){c.fillStyle='#ffffff55';c.fillRect(x+r,h.y-1,14,2);}
      }
      break;
    case 'flyer':
      c.fillStyle='#ff5b4f2e';c.fillRect(Math.round(h.x0-cam)-52,40,104,280);
      figure(c,rows.paper*4+loop(t+h.x0,8,4),x,h.y+24,1);break;
    case 'caravan':
      shadow(c,x,44);figure(c,rows.moto*4+loop(t,12,4),x,floor,-1);break;
    case 'rush':break;
    case 'ring':
      c.lineWidth=3;
      for(const [i,r] of [8,15,22].entries()){
        c.strokeStyle=['#ffffff','#9ffcf0','#4ff7e0aa'][i];
        c.beginPath();c.arc(x+r,floor-2,r,Math.PI*.98,Math.PI*1.5);c.stroke();
      }
      break;
    case 'wave':
      c.strokeStyle='#ffe2a8';c.lineWidth=3;
      for(const r of [8,14,20]){c.beginPath();c.arc(x+r,h.y,r,2.2,4.1);c.stroke();}
      break;
    case 'beam':{
      // The hand lamp's light falls on the floor in a soft cone.
      const hx=b.x-cam-14,hy=floor-30;
      c.fillStyle='#fff2a066';
      c.beginPath();c.moveTo(hx,hy-3);c.lineTo(x-30,floor);c.lineTo(x+30,floor);c.lineTo(hx,hy+3);c.closePath();c.fill();
      c.fillStyle='#fffbe0aa';
      c.beginPath();c.moveTo(hx,hy-1);c.lineTo(x-12,floor);c.lineTo(x+12,floor);c.lineTo(hx,hy+1);c.closePath();c.fill();
      c.fillStyle='#fff6c0';c.fillRect(x-30,floor-4,60,4);
      c.fillStyle='#ffe066';c.fillRect(hx-4,hy-3,6,6);
      break;
    }
  }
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
  let frame=Math.floor(b.stride/11)%4;
  if(state==='warn'||state==='open')frame=1;
  shadow(c,x,30*SCALE);
  if(state==='warn'&&!reduced&&Math.floor(t*12)%2)fx(c,15,1,x,floor-58*SCALE,44);
  if(state==='down'){
    // Knocked flat: a quarter turn keeps the pixel grid intact.
    c.save();c.globalAlpha=Math.max(0,1-Math.max(0,b.age-1.2)/.7);
    c.translate(x,floor-12);c.rotate(Math.PI/2);figure(c,row*4+1,0,0,1,SCALE);c.restore();
    if(!reduced)fx(c,10,Math.min(7,Math.floor(b.age*6)),x,floor-30,56);
  }else{
    const jitter=b.flash>0&&!reduced?Math.round(3*Math.sin(b.flash*70)):0;
    const knock=state==='open'?3:0;
    if(state==='open'&&Math.floor(t*8)%2){c.save();c.shadowColor=teal;c.shadowBlur=10;}
    figure(c,row*4+frame,x+jitter+knock,floor,b.face,SCALE);
    if(state==='open'&&Math.floor(t*8)%2)c.restore();
    if(state==='open'){
      if(!reduced)fx(c,10,loop(t,10),x,floor-58,40);
      const need=needed[g.difficulty??1];
      for(let i=0;i<need;i++)bead(c,x+(i-(need-1)/2)*10,floor-66,'#d0543a',i>=b.hits);
    }
    if(state==='break'&&!reduced)fx(c,10,Math.min(7,Math.floor(b.age*7)),x,floor-28,60);
  }
  // Warnings first, then live hazards on top.
  if(state==='warn')for(const h of b.pending){
    if(h.kind==='roll')chevrons(c,x-30,floor-16,t);
    if(h.kind==='shot')chevrons(c,x-30,h.y,t);
    if(h.kind==='sweep'){
      const end=g.area.cols*32;
      c.fillStyle=Math.floor(t*10)%2?'#ff4a3c50':'#ff4a3c20';c.fillRect(end-604-cam,floor-48,450,48);
      c.fillStyle=teal;
      for(const lx of [end-480-cam,end-304-cam]){c.beginPath();c.moveTo(lx-7,240);c.lineTo(lx+7,240);c.lineTo(lx,232);c.fill();}
    }
    if(h.kind==='drop'&&h.x!==undefined)lane(c,Math.round(h.x-cam),t);
    if(h.kind==='beam'){c.fillStyle='#fff2a0aa';c.fillRect(x-24,floor-32,10,4);}
    if(h.kind==='flutter'){c.fillStyle=red;c.fillRect(Math.round(h.x0-cam)-3,44,6,6);}
  }
  for(const h of b.hazards)hazard(c,h,cam,t,b);
  healthBar(c,g,b);
}
