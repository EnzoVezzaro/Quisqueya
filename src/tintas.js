// Yaí's ink, violet hair, warm skin, vermilion cloth and turquoise accents.
// Extra ramps retain the different uniforms, metal, leather and foliage.
import palette from './paleta.json' with {type:'json'};
const tones=palette.map(hex=>parseInt(hex.slice(1),16));
const lookup=new Uint32Array(32768);
function ink(r,g,b){
  const key=(r>>3)<<10|(g>>3)<<5|(b>>3);
  if(lookup[key])return lookup[key];
  // Compare bin centres so loading order never affects a colour.
  r=(r&248)+4;g=(g&248)+4;b=(b&248)+4;
  let best=Infinity,colour;
  for(const t of tones){
    const dr=r-(t>>16),dg=g-((t>>8)&255),db=b-(t&255);
    const distance=3*dr*dr+4*dg*dg+2*db*db;
    if(distance<best){best=distance;colour=t;}
  }
  return lookup[key]=colour;
}

// Index once on decode. Never expand a silhouette into adjacent cells.
export function tintPixels(data){
  for(let i=0;i<data.length;i+=4){
    if(!data[i+3])continue;
    const t=ink(data[i],data[i+1],data[i+2]);
    data[i]=t>>16;data[i+1]=(t>>8)&255;data[i+2]=t&255;
  }
}
export function spriteSheet(source,regions){
  const canvas=document.createElement('canvas');
  canvas.width=source.width;canvas.height=source.height;
  const c=canvas.getContext('2d');
  c.drawImage(source,0,0);
  for(const {x,y,w,h} of regions??[{x:0,y:0,w:canvas.width,h:canvas.height}]){
    const pixels=c.getImageData(x,y,w,h);
    tintPixels(pixels.data);
    c.putImageData(pixels,x,y);
  }
  return canvas;
}
