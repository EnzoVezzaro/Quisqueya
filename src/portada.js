// Coordinates in the 682 × 384 cover, before the title crop.
// Each strip meets the unchanged painting at both ends.
const {sin,round}=Math;
const clamp=n=>Math.max(0,Math.min(1,n));

function breeze(c,img,t){
  const wind=sin(t*1.8)+.44*sin(t*3.1);
  // The roots, cheek, beads and arm stay fixed. Two parts of each
  // lock catch the same gust at slightly different times.
  for(let x=607;x<664;x++){
    const u=(x-607)/57;
    const phase=t*2.65-u*3.3;
    const top=19,mid=79,low=108+round(u*43),end=123+round(u*61);
    const a=round(u*u*(4.6*sin(phase)+1.8*sin(phase*1.7)+wind));
    const b=round(u*u*(3.8*sin(phase-1.3)+1.7*wind));
    if(!a&&!b)continue;
    c.drawImage(img,x,top,1,mid-top,x,top,1,mid-top+a);
    c.drawImage(img,x,mid,1,low-mid,x,mid+a,1,low-mid+b-a);
    c.drawImage(img,x,low,1,end-low,x,low+b,1,end-low-b);
  }
  // Hanging leaves above the sunset. The outer boundaries fall in open sky.
  for(let y=5;y<60;y++){
    const dx=round((y-5)/57*(3*wind+1.5*sin(t*2.3-y*.063)));
    const start=y<32?354:366;
    if(dx)c.drawImage(img,start,y,416-start,1,start+dx,y,416-start,1);
    if(y<37){
      const drift=round(y/37*(2.4*wind+sin(t*2.7-y*.08)));
      if(drift)c.drawImage(img,416,y,46,1,416+drift,y,46,1);
    }
  }
}

function coast(c,img,t){
  // One-pixel rows along the foam, bounded by the headland and paddle.
  for(let y=190;y<230;y++){
    const left=y<195?458-(y-190)*10:y<201?413-(y-195)*8:360+Math.max(0,y-216)*6;
    const right=y<196?498:482;
    const wave=sin(t*2.6-y*.64)+.58*sin(t*1.6-y*.27);
    const dx=round(2.4*wave*sin(Math.PI*(y-190)/40));
    if(dx)c.drawImage(img,left+dx,y,right-left,1,left,y,right-left,1);
  }
  // Broken bands of sunlight in the shallows, blue water and river bend.
  for(const [x,y,w,h,tint] of [
    [373,194,30,29,'#fff8ad'],[444,197,66,24,'#d0fffa'],[339,249,14,12,'#ffe8a0']
  ]){
    c.fillStyle=tint;
    for(let i=0;i<h;i++){
      const phase=t*2.8+i*4.17+x;
      const light=Math.max(0,sin(phase))**3;
      if(light<.08)continue;
      const center=x+sin(i*17.3)*w*.46+3*sin(t*1.9+i*.3);
      const span=Math.max(1,round((2+w*.16)*light));
      c.globalAlpha=.72*light;
      c.fillRect(round(center-span/2),y+i,span,1);
    }
  }
  c.globalAlpha=1;
}

function sunset(c,t){
  // Long swells of light on the horizon and a short glint on the shell.
  const halo=c.createRadialGradient(378,139,13,378,139,78);
  halo.addColorStop(0,'#ffed8c');
  halo.addColorStop(1,'#ff963000');
  c.globalAlpha=.16+.085*sin(t*1.32)+.035*sin(t*2.42);
  c.fillStyle=halo;
  c.fillRect(300,61,156,156);
  const shine=Math.max(0,Math.cos(t*1.14-2))**32;
  c.globalAlpha=shine*.78;
  c.fillStyle='#fff9c9';
  c.fillRect(580,83,1,5);
  c.fillRect(578,85,5,1);
  c.globalAlpha=1;
}

function flock(c,t){
  // The flock disappears into the distance before it reaches Yaí.
  for(let i=0;i<3;i++){
    const u=((t+3.8-i*.85)%15)/10;
    if(u>=1)continue;
    const x=round(325+189*u),y=round(112-37*u+sin(u*7+i)*5+i*4);
    const beat=sin(t*9-i*2)*clamp(2*sin(t*1.8+i));
    const spread=i===1?4:5;
    c.globalAlpha=.88*clamp(Math.min(u,1-u)*7);
    c.fillStyle='#372038';
    c.fillRect(x-1,y,3,1);
    for(let j=1;j<=spread;j++){
      const lift=round(1.7*sin(j*Math.PI/spread)+beat*j*.55);
      c.fillRect(x-j,y-lift,1,2);
      c.fillRect(x+j,y-lift,1,2);
    }
  }
}

// Render behind the menu gradient. Reduced motion uses the exact original.
export function drawCover(c,img,time,reduced){
  const width=img.width*384/img.height;
  c.save();
  c.translate(-round((width-640)*.56),0);
  c.imageSmoothingEnabled=false;
  c.drawImage(img,0,0,width,384);
  if(!reduced){
    const t=Math.floor(time*20)/20;
    breeze(c,img,t);
    coast(c,img,t);
    sunset(c,t);
    flock(c,t);
  }
  c.restore();
}
