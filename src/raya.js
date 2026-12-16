import {tintPixels} from './tintas.js';
import {artFile} from './artFiles.js';
// Small depth buffer at the game's native pixel scale. This lets the ray turn
// and flex in depth without requiring WebGL in the editor's Canvas2D view.
const width=364,height=256,cx=182,cy=171;
export function decodeRay(buffer){
  const header=new DataView(buffer),size=header.getUint32(12,true);
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)));
  const base=28+size,count=doc.accessors[0].count;
  if(header.getUint32(0,true)!==0x46546c67||doc.asset.generator!=='Quisqueya'
    ||doc.accessors[1].count!==count)throw Error('Invalid temporal.glb');
  // This specific GLB stores unindexed triangles and RGBA8 face colours.
  const pos=new Float32Array(buffer,base,count*3),col=new Uint8Array(buffer,base+doc.bufferViews[1].byteOffset,count*4);
  const points=new Float32Array(pos.length),depth=new Float32Array(width*height);
  const flex=new Float32Array(count),tail=new Float32Array(count);
  for(let i=0;i<count;i++){
    const x=pos[3*i]*50,z=pos[3*i+2]*50;
    flex[i]=Math.max(0,(Math.abs(x)-45)/93);
    tail[i]=Math.max(0,(-z-58)/104);
  }
  return function render(pixels,phase,yaw,pitch,roll){
    const {sin,cos,min,max,ceil,floor}=Math;
    const sy=sin(yaw),hy=cos(yaw),sp=sin(pitch),hp=cos(pitch),sr=sin(roll),hr=cos(roll);
    pixels.fill(0);depth.fill(-1000);
    for(let i=0,j=0;i<count;i++,j+=3){
      const k=flex[i],l=tail[i],a=sin(phase-k*1.42);
      const x=pos[j]*50*(1-k*a*a*.12)+l*44*sin(phase*.6-l);
      const y=pos[j+1]*50+16+k*52*a+l*16*cos(phase*.6-l);
      const z=pos[j+2]*50-49;
      const u=x*hy+z*sy,w=z*hy-x*sy,v=y*hp-w*sp;
      const d=w*hp+y*sp,zoom=470/(470-d);
      points[j]=cx+(u*hr+v*sr)*zoom;
      points[j+1]=cy+(u*sr-v*hr)*zoom;
      points[j+2]=d;
    }
    for(let j=0,i=0;j<points.length;j+=9,i+=12){
      const x=points[j],y=points[j+1],z=points[j+2];
      const a=points[j+3]-x,b=points[j+4]-y,h=points[j+5]-z;
      const d=points[j+6]-x,e=points[j+7]-y,k=points[j+8]-z;
      const det=a*e-b*d;
      if(Math.abs(det)<.025)continue;
      const left=max(1,ceil(x+min(0,a,d))),right=min(width-2,floor(x+max(0,a,d)));
      const top=max(1,ceil(y+min(0,b,e))),bottom=min(height-2,floor(y+max(0,b,e)));
      const nx=b*k-h*e,ny=h*d-a*k;
      const diffuse=(-nx*.36-ny*.7+det*.58)*Math.sign(det)/Math.sqrt(nx*nx+ny*ny+det*det);
      const light=col[i+1]>220?1:diffuse>.73?1.12:diffuse>.22?.94:diffuse>-.22?.79:.58;
      const r=min(255,col[i]*light),g=min(255,col[i+1]*light),blue=min(255,col[i+2]*light+5);
      for(let py=top;py<=bottom;py++){
        for(let px=left;px<=right;px++){
          const u=((px-x)*e-(py-y)*d)/det,v=((py-y)*a-(px-x)*b)/det;
          if(u<-.0001||v<-.0001||u+v>1.0001)continue;
          const off=py*width+px,dist=z+u*h+v*k;
          if(dist<=depth[off])continue;
          depth[off]=dist;
          pixels[4*off]=r;pixels[off*4+1]=g;pixels[off*4+2]=blue;pixels[off*4+3]=255;
        }
      }
    }
    for(let j=width;j<depth.length-width;j++){
      if(depth[j]!==-1000)continue;
      if(depth[j-1]===-1000&&depth[j+1]===-1000&&depth[j-width]===-1000&&depth[j+width]===-1000)continue;
      pixels[j*4]=9;pixels[j*4+1]=9;pixels[j*4+2]=30;pixels[j*4+3]=255;
    }
  };
}

let sky,sprite,ctx,image,render,last;
export async function loadRay(){
  sky=new Image();
  sky.src='./assets/'+artFile('vortice');
  const [buffer]=await Promise.all([fetch('./assets/temporal.glb').then(r=>r.arrayBuffer()),sky.decode()]);
  render=decodeRay(buffer);
  sprite=document.createElement('canvas');
  sprite.width=width;sprite.height=height;
  ctx=sprite.getContext('2d');
  image=ctx.createImageData(width,height);
}
export function hurricane(c,amount){
  c.save();c.globalAlpha=Math.min(1,amount);c.drawImage(sky,0,0);c.restore();
}
export function drawRay(c,x,y,t,scale,turn,dive,reduced){
  const tick=Math.floor(t*(reduced?8:24));
  if(last!==tick){
    const clock=tick/(reduced?8:24);
    render(image.data,clock*(reduced?2:4.6),turn*.44,.36+.095*Math.sin(clock*2)+dive*.34,turn*.21);
    tintPixels(image.data);
    ctx.putImageData(image,0,0);
    last=tick;
  }
  c.save();c.imageSmoothingEnabled=false;
  c.drawImage(sprite,Math.round(x-cx*scale),Math.round(y-cy*scale),Math.round(width*scale),Math.round(height*scale));
  c.restore();
}
