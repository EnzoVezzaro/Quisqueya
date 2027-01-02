// The two crest bands occupy disjoint integer pixel columns. Batch each
// opaque band to a single Canvas fill. Translucent reflections preserve their
// original per-column order since they may overlap each other.
export function drawWaterCrest(c,x,y,w,time,storm,view=640){
  const first=Math.max(0,Math.floor(-x/4)*4);
  const columns=[];
  for(let i=first;i<w&&x+i<view;i+=4){
    const wave=3+Math.round(2*Math.sin(i*.085+time*3)+Math.sin(i*.17-time*4));
    columns.push(i,wave);
  }
  if(!columns.length)return;
  c.fillStyle=storm?'#1b829f':'#26bfcd';c.beginPath();
  for(let k=0;k<columns.length;k+=2)c.rect(x+columns[k],y+columns[k+1],4,7-columns[k+1]);
  c.fill();
  c.fillStyle='#c5fffb';c.beginPath();
  for(let k=0;k<columns.length;k+=2)c.rect(x+columns[k],y+columns[k+1],4,2);
  c.fill();
  for(let k=0;k<columns.length;k+=2){
    const i=columns[k];
    if(i%16!==0)continue;
    c.fillStyle='#aaf6ff6b';
    c.fillRect(x+i+Math.round(Math.sin(time*3+i)*3),y+9+(i*7)%43,7+i%11,2);
    c.fillStyle='#03235372';c.fillRect(x+i,y+30+(i*31)%53,8,2);
  }
}
