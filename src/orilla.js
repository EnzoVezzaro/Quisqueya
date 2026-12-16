import palette from './paleta.json' with {type:'json'};
import {groundY} from './temporal.js';

// The shore is still walkable. Only a few pixels of water cover the feet.
// Both passes sample the same world coordinates, including during camera pan.
const clamp=x=>Math.min(1,Math.max(0,x));
const noise=n=>{const k=Math.sin(n*17.371)*4193;return k-Math.floor(k);};
function surface(g,x,t){
  const bed=groundY(g,x),b=g.boss;
  const front=g.wave?.x??(b?.state==='sweep'?b.x:g.scales?.wave);
  const surge=front==null?0:clamp(1-Math.abs(front-x)/106);
  const curl=b?.state==='open'?clamp(1-Math.abs(b.x-x)/85):0;
  const phase=x*.047+t*3;
  const h=5+Math.sin(phase)*1.6+Math.sin(x*.13-t*5)+surge*7+curl*11;
  return bed-Math.round(h);
}

export function wash(c,g,cam,t){
  const scroll=Math.round(cam),tick=Math.floor(t*12);
  c.save();
  for(let i=0;i<640;i+=2){
    const x=i+scroll,bed=groundY(g,x),y=surface(g,x,t);
    const n=noise(x+tick),deep=bed+11+Math.round(2*Math.sin(x*.09+t*4));
    c.fillStyle=palette[28];c.fillRect(i,y,2,deep-y);
    c.fillStyle=palette[29];c.fillRect(i,y,2,bed-y+2);
    c.fillStyle=palette[30];c.fillRect(i,y,2,2);
    if(n>.57){c.fillStyle=palette[n>.93?42:32];c.fillRect(i,y,2,1);}
    // Strands of foam slide over the edge of the rock shelf.
    if(n>.72){c.fillStyle=palette[29];c.fillRect(i,deep,2,Math.round(6*n));}
  }
  for(let i=0;i<104;i++){
    const wx=Math.floor(i*71+13*Math.sin(t*2+i)),x=((wx-scroll)%640+640)%640;
    const y=surface(g,x+scroll,t)+2+Math.floor(noise(i)*10);
    c.fillStyle=palette[i%7===0?32:i%3?30:28];
    c.fillRect(x,y,2+Math.round(noise(i+5)*9),1);
  }
  // A sheet pours over the exposed face of the upper terrace. Its
  // horizontal velocity is constant, so the fall curves with gravity.
  for(let edge=32-scroll%32;edge<640;edge+=32){
    const wx=scroll+edge;
    if(groundY(g,wx)<=groundY(g,wx-1))continue;
    const top=surface(g,wx-1,t),bottom=surface(g,wx,t);
    const span=Math.round(11+2*Math.sin(t*4));
    for(let d=0;d<=span;d++){
      const start=top+Math.round((bottom-top)*(d/span)**2);
      c.fillStyle=palette[d<4?28:29];
      c.fillRect(edge+d,start,1,bottom-start+3);
      c.fillStyle=palette[d%4===0?32:30];c.fillRect(edge+d,start,1,2);
    }
    for(let j=0;j<13;j++){
      const u=(t*2+j*.37)%1;
      const x=edge+Math.round(u*span*(.45+.53*noise(j)));
      c.fillStyle=palette[j%3?30:32];
      c.fillRect(x,top+Math.round((bottom-top)*u*u),1,2+Math.round(u*3));
      c.fillStyle=palette[j%3?32:42];
      c.fillRect(edge+Math.round(24*u),bottom-Math.round(16*u*(1-u)*noise(j)),2,1);
    }
  }
  c.restore();
}

// Rewet the silhouette in front of the ankles. Wake stays behind the
// moving foot while the soles are in the shallows.
export function wade(c,g,cam,t){
  const p=g.p,wx=p.x+9,x=Math.round(wx-cam),feet=p.y+40;
  const y=surface(g,wx,t),bed=groundY(g,wx);
  if(feet<y)return;
  c.save();
  c.globalAlpha=.75;c.fillStyle=palette[29];
  c.fillRect(x-12,y,24,bed-y+1);
  c.globalAlpha=1;
  const speed=Math.min(1,Math.abs(p.vx)/140);
  for(let i=0;i<14;i++){
    const u=(t*3+i/14)%1;
    const dx=(i%2?1:-1)*(4+u*13)-Math.sign(p.vx)*speed*u*12;
    c.fillStyle=palette[i%3?32:42];
    c.fillRect(x+Math.round(dx),y-Math.round(4*u*(1-u)*speed*(3+i%6)),i%3+1,1);
  }
  c.restore();
}
