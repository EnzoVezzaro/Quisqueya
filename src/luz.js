// Warm glass, amber scatter and a hot core. Only the pool on the pavement
// represents the reach of a searchlight. Airborne flecks never extend it.
const amber=['#ff9136','#ffcf63','#fff8be'];
const coral=['#ff231e','#ff572e','#ffce86'];

function bloom(c,x,y,w,h,palette,alpha){
  c.save();
  c.translate(x,y);c.scale(w,h);
  const glow=c.createRadialGradient(0,0,0,0,0,1);
  glow.addColorStop(0,palette[2]);
  glow.addColorStop(.24,palette[1]+'bd');
  glow.addColorStop(.6,palette[0]+'4d');
  glow.addColorStop(1,palette[0]+'00');
  c.globalAlpha*=alpha;
  c.fillStyle=glow;c.fillRect(-1,-1,2,2);
  c.restore();
}

export function lens(c,x,y,alarm=false){
  const palette=alarm?coral:amber;
  bloom(c,x,y,18,15,palette,.72);
  bloom(c,x,y,23,3,palette,.48);
  c.fillStyle=palette[1];c.fillRect(x-4,y-2,9,3);
  c.fillStyle=palette[2];c.fillRect(x-3,y-2,7,4);
  c.fillStyle='#fffdea';c.fillRect(x-2,y-1,5,2);
}

// Overlapping feathered shafts. A transverse aperture keeps even a nearly
// horizontal hand lamp visible. The ends follow the gameplay coordinates.
export function searchlight(c,x,y,target,floor,radius,t,alarm=false){
  const palette=alarm?coral:amber;
  const dx=target-x,dy=floor-y;
  const tilt=dx/Math.hypot(dx,dy);
  c.save();
  const light=c.createLinearGradient(x,y,target,floor);
  light.addColorStop(0,palette[2]);
  light.addColorStop(.28,alarm?palette[1]:'#fff7cc');
  light.addColorStop(.8,alarm?palette[0]:'#ffe49b');
  light.addColorStop(1,palette[1]);
  c.fillStyle=light;
  for(let i=12;i>0;i--){
    const f=i/12,r=radius*f,aperture=5*f;
    c.globalAlpha=.032+.079*(1-f);
    c.beginPath();
    c.moveTo(x-aperture,y+aperture*tilt);
    c.lineTo(x+aperture,y-aperture*tilt);
    c.lineTo(target+r,floor-1);c.lineTo(target-r,floor-1);
    c.closePath();c.fill();
  }
  c.globalAlpha=1;
  // A warm secondary reflection at the foot of the beam.
  bloom(c,target,floor-4,radius*1.6,17,palette,.35);
  // A few flecks of dust drift independently of the sweep.
  if(t!==null)for(let i=0;i<15;i++){
    const u=.12+.85*((i*.618+t*(.09+.015*(i%4)))%1);
    const v=Math.sin(i*43+t*.85)*.72;
    const px=x+dx*u+radius*v*u,py=y+dy*u-v*tilt*4;
    c.globalAlpha=Math.sin(Math.PI*u)*(.52+.34*Math.sin(i*17+t*3));
    c.fillStyle=palette[2];c.fillRect(Math.round(px),Math.round(py),i%4?1:2,1);
  }
  c.globalAlpha=1;
  bloom(c,target,floor-2,radius*1.25,14,palette,.66);
  // Shallow reflected arcs and broken highlights on the tile lip.
  for(let j=0;j<5;j++){
    const w=Math.round(radius*Math.sqrt(1-j*j/25));
    c.fillStyle=palette[1]+['87','98','79','56','32'][j];
    c.fillRect(target-w,floor-1-j,w*2,1);
  }
  c.fillStyle=palette[2];
  c.fillRect(target-radius,floor-1,2*radius,1);
  for(const side of [-1,1]){
    const edge=target+side*(radius-1);
    c.fillRect(edge-1,floor-3,2,2);
    c.fillRect(target+side*13-3,floor+1,6,1);
  }
  c.restore();
}

// The guard covers the near end. Shorter outer layers round off the light
// before the center fades at the limit of the guard's vision.
export function sightLight(c,reach,seen,t=0){
  c.save();
  const palette=seen?coral:amber;
  const tint=c.createLinearGradient(6,0,reach,0);
  tint.addColorStop(0,palette[2]);
  tint.addColorStop(.32,seen?'#ff7748':'#fff5ae');
  tint.addColorStop(.72,seen?'#ff3721':'#ffc54a');
  tint.addColorStop(.91,palette[1]+'99');
  tint.addColorStop(1,palette[1]+'00');
  c.fillStyle=tint;
  for(let i=12;i>0;i--){
    const f=i/12;
    const end=reach-16*f*f;
    c.globalAlpha=(seen?.16:.13)*(1-.55*f);
    c.beginPath();c.moveTo(6,-4*f);c.lineTo(end,6-31*f);
    c.lineTo(end,6+27*f);c.lineTo(6,4*f);c.fill();
  }
  c.globalAlpha=1;
  bloom(c,13,0,22,9,palette,.94);
  bloom(c,reach-36,17,36,20,palette,.32);
  bloom(c,reach-40,31,40,6,palette,.75);
  bloom(c,reach-31,32,31,2,palette,.85);
  if(t){
    c.fillStyle=palette[2];
    for(let i=0;i<10;i++){
      const u=(i*.618+t*(.07+i%3*.02))%1;
      const y=6*u+Math.sin(i*31+t*.9)*u*21;
      c.globalAlpha=.8*Math.sin(u*Math.PI);
      c.fillRect(Math.round(15+(reach-15)*u),Math.round(y),i%4?1:2,1);
    }
  }
  c.restore();
}
