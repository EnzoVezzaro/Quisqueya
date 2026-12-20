import {fx,loop} from './estampas.js';
import {impact} from './tempestArt.js';
// Chunky pixel flames in the palette of the burning-bohío backdrop. Behind
// the front the land is charred; at the front a wall of tongues and smoke.
const FLAME=['#7a1d12','#c2361b','#f0712a','#ffb347','#ffe08a'];

// A tongue is stacked 3 px rows that narrow and sway toward the tip, coloured
// from deep red at the base to pale gold at the core.
function tongue(c,x,base,h,w,t,seed){
  for(let r=0;r<h;r+=3){
    const k=r/h,ww=Math.max(2,Math.round(w*Math.pow(1-k,.75)));
    const sway=Math.round(Math.sin(r*.16+t*7+seed)*(2+k*5));
    c.fillStyle=FLAME[Math.min(2,Math.floor(k*3.2))];
    c.fillRect(Math.round(x-ww/2+sway),base-r-3,ww,3);
    if(k<.55){
      const core=Math.round(ww*.45);
      c.fillStyle=FLAME[k<.25?4:3];
      c.fillRect(Math.round(x-core/2+sway),base-r-3,core,3);
    }
  }
}

export function quemaArt(c,g,cam,t,reduced){
  const b=g.blaze;
  if(!b||!b.lit)return;
  const fx0=Math.round(b.x-cam);
  if(fx0>-40){
    // Charred land and a smoky sky over everything already burned.
    const w=Math.min(640,fx0-60);
    if(w>0){
      c.fillStyle='#1a0a0cb8';c.fillRect(0,0,w,384);
      c.fillStyle='#2a1410d0';c.fillRect(0,318,w,66);
    }
    // Soft edge where the ash meets the fire, so the burn has no hard seam.
    const ash=c.createLinearGradient(fx0-60,0,fx0+10,0);
    ash.addColorStop(0,'#1a0a0cb8');ash.addColorStop(1,'#1a0a0c00');
    c.fillStyle=ash;c.fillRect(fx0-60,0,70,384);
    const shade=c.createLinearGradient(fx0-120,0,fx0+30,0);
    shade.addColorStop(0,'#1a0a0c00');shade.addColorStop(1,'#ff6a2a33');
    c.fillStyle=shade;c.fillRect(fx0-120,0,150,384);
    // Smoke columns drift up and away from the road.
    for(let i=0;i<6;i++){
      const age=reduced?.5:((t*.45+i/6)%1);
      const sx=fx0-30-i*22+Math.sin(i*2.1+t)*6,sy=300-age*260,r=14+age*28;
      c.globalAlpha=.42*(1-age);c.fillStyle='#2b2228';
      c.beginPath();c.arc(Math.round(sx),Math.round(sy),r,0,Math.PI*2);c.fill();
    }
    c.globalAlpha=1;
    // The wall: overlapping tongues of different heights and rates.
    const glow=c.createRadialGradient(fx0-20,300,10,fx0-20,300,150);
    glow.addColorStop(0,'#ff8a3a55');glow.addColorStop(1,'#ff8a3a00');
    c.fillStyle=glow;c.fillRect(fx0-170,150,300,234);
    for(let i=0;i<11;i++){
      const x=fx0-70+i*9+(i%2)*4,flick=reduced?.5:(Math.sin(t*(5+i*1.3)+i*2.3)+1)/2;
      tongue(c,x,323,40+flick*34+((i*7)%4)*12,18+(i%3)*6,reduced?0:t,i*1.9);
    }
    c.fillStyle='#ffe08a';
    for(let i=0;i<5&&!reduced;i++){
      const sp=(t*1.3+i*.37)%1;
      c.fillRect(Math.round(fx0-20+Math.sin(i*5+t*3)*20),Math.round(300-sp*150),2,2);
    }
  }
  for(const e of b.embers){
    const u=Math.min(1,e.t/e.dur),ex=Math.round(e.x-cam),ey=Math.round(emberY(e));
    // The ring marks where it will strike; there is none over a gap.
    if(e.solid){
      c.strokeStyle=u>.66&&Math.floor(t*14)%2?'#ffe08a':'#ff5b4f';c.lineWidth=2;
      c.beginPath();c.ellipse(ex,e.land,22,5,0,0,Math.PI*2);c.stroke();
      c.fillStyle='#0a0c2360';
      c.beginPath();c.ellipse(ex,e.land,8+u*12,2+u*3,0,0,Math.PI*2);c.fill();
    }
    fx(c,6,loop(t,16),ex,ey,26);
  }
  for(const k of b.sparks||[])impact(c,Math.round(k.x-cam),k.y??320,k.t*.24/.35);
}
// An ember drops from above the frame and speeds up under gravity until its
// 26 px flame (13 px below its centre) touches the plank or ground below.
export function emberY(e){
  const u=e.t/e.dur,land=e.land??320;
  return -20+u*u*(land-13+20);
}
