// Ambient vehicle animation. All coordinates are in the native pixel grid.
export function roadDust(c,x,y,face,half,distance){
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(face,1);
  for(let i=0;i<4;i++){
    const u=(Math.abs(distance)/36+i*.25)%1;
    c.fillStyle=i%2?'#dfb485':'#b9aca8';
    c.globalAlpha=.62*(1-u);
    c.fillRect(-half-Math.round(19*u),-2-Math.round(u*u*7),3+Math.round(u*3),2);
  }
  c.restore();
}
export function bikeLights(c,x,y,face,distance,moving){
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(face,1);
  if(moving){
    c.fillStyle='#ffe79536';
    for(let i=0;i<6;i++)c.fillRect(14+4*i,-16+i,4,2+i);
    for(const hub of [-13,14]){
      const a=distance/6;
      for(const d of [-1,1]){
        c.fillStyle='#c8d4eb';
        c.fillRect(hub+Math.round(d*4*Math.cos(a)),-7+Math.round(d*4*Math.sin(a)),1,1);
      }
    }
  }
  c.fillStyle='#fff5b2';c.fillRect(12,-16,3,2);
  c.fillStyle=moving?'#ff7344':'#ff352b';c.fillRect(-21,-15,moving?2:4,2);
  c.restore();
  if(moving)roadDust(c,x,y,face,19,distance);
}

// A distant loop along the bridge in the painted panorama. Fade behind
// the trusses at the two ends, keeping the player layer unobstructed.
export function bridgeVehicle(c,img,t){
  const travel=(t*23+328)%638,x=Math.round(1172-travel);
  const y=Math.round(243-(x-550)*.009);
  c.save();c.translate(x,y);c.imageSmoothingEnabled=false;
  c.globalAlpha*=Math.max(0,Math.min(1,travel/45,(638-travel)/48));
  c.fillStyle='#261935';c.fillRect(-14,-1,29,2);
  c.drawImage(img,-16,-25+(Math.floor(travel/7)%2),32,29);
  c.fillStyle='#bd9369';
  for(let i=0;i<5;i++)c.fillRect(-11+i*5+Math.floor(travel)%5,-2,2,1);
  if(t)for(let i=0;i<4;i++){
    const u=(travel/37+i*.25)%1;
    c.fillStyle='#b9947677';
    c.fillRect(14+Math.floor(14*u),-3-Math.floor(u*6),4,2);
  }
  c.restore();
}
