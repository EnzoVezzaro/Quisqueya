// Authoring mesh for La Raya del Temporal. +Y up, +Z towards the player.
// One colour per face, vertex positions in metres. Run with node tools/raya.mjs.
import {writeFileSync} from 'node:fs';
const positions=[],colors=[];
const {sin,cos,PI,abs}=Math,TAU=2*PI;
const ink='10102b',sea='0c3960',indigo='20235b',aqua='00a7af',mint='64ffdb',ice='d3ffef',gold='ffbb36',sun='ffed88',rust='a04326',coral='ff482a',fire='ff7621';
function tri(a,b,c,col){
  const v=parseInt(col,16);
  for(const point of [a,b,c]){
    positions.push(...point.map(x=>x*.02));
    colors.push(v>>16,v>>8&255,v&255,255);
  }
}
function grid(m,n,point,color){
  let prev;
  for(let j=0;j<=n;j++){
    const row=Array.from({length:m+1},(_,i)=>point(i/m,j/n));
    if(j)for(let i=0;i<m;i++){
      const tint=typeof color==='function'?color(i,j-1):color;
      tri(prev[i],prev[i+1],row[i],tint);
      tri(prev[i+1],row[i+1],row[i],tint);
    }
    prev=row;
  }
}
function oval(x,y,z,a,b,c,col,slant=0,m=12,n=7){
  grid(m,n,(u,v)=>{
    const h=sin(PI*v),xx=a*h*cos(u*TAU);
    return [x+xx,y-b*cos(PI*v)+slant*xx,z+c*h*sin(u*TAU)];
  },col);
}
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
function unit(v){const l=Math.hypot(...v);return v.map(a=>a/l);}
function tube(path,col,sides=7){
  grid(sides,path.length-1,(u,v)=>{
    const j=Math.round(v*(path.length-1)),p=path[j];
    const dir=unit(path[Math.min(j+1,path.length-1)].slice(0,3).map((a,i)=>a-path[Math.max(0,j-1)][i]));
    const side=unit(cross(dir,abs(dir[1])>.9?[1,0,0]:[0,1,0])),up=cross(dir,side);
    return p.slice(0,3).map((a,i)=>a+p[3]*(side[i]*cos(TAU*u)+up[i]*sin(TAU*u)));
  },(_,j)=>Array.isArray(col)?col[j]:col);
}
// The trailing tail, dorsal crest and paired swept fins.
tube([[0,0,-30,12],[0,2,-61,8],[0,10,-96,5],[0,19,-119,3],[0,29,-145,2],[0,44,-162,.1]],[sea,indigo,aqua,gold,mint]);
for(let k=0;k<4;k++)tube([[0,17-k,-k*18,12-k*2],[0,36-k*3,-16-k*19,6-k],[0,52-k*5,-21-k*20,.2]],[aqua,k?mint:gold]);
for(const side of [-1,1]){
  const at=(u,v,dy=0)=>{
    const width=(1-u**1.5)*96+1;
    const z=31-44*u-9*sin(PI*u)-v*width;
    return [side*(23+u*115),3+u*16-12*sin(PI*u)+13*sin(v*PI)*(1-u)+dy,z];
  };
  const palette=[gold,sun,ink,mint,aqua,sea,indigo,sea,sea,indigo,indigo,ink,indigo,ink,aqua,mint];
  grid(20,16,(u,v)=>at(u,v),(i,j)=>i>17?[aqua,mint][i%2]:palette[j]);
  grid(20,10,(u,v)=>at(u,v,-(1-u)*sin(v*PI)*21),(_,j)=>[gold,sea,aqua,ice,ice,mint,sea,sea,indigo,ink][j]);
  for(let i=0;i<4;i++){
    let u=.22+.176*i;
    const p=at(u,.48,1);
    for(const [k,col] of [[1,gold],[.73,ink],[.39,mint]]){
      const corners=[[.074,0],[0,.27],[-.074,0],[0,-.27]].map(([x,z])=>at(u+x*k,.48+z*k,2-k));
      for(let j=0;j<4;j++)tri(...[corners[j],corners[(j+1)%4],[p[0],p[1]+3-k,p[2]]],col);
    }
    const back=at(u,.98);
    tube([[...back,6-i],[back[0]+side*9,back[1]+4,back[2]-16,3],[back[0]+side*23,back[1]+10,back[2]-25,.2]],[sea,mint]);
  }
  // Cephalic fins curl forward, sweeping around the eye.
  const reflect=path=>path.map(([x,...rest])=>[x*side,...rest]);
  tube(reflect([[26,0,12,14],[41,-3,30,10],[52,1,36,8],[61,12,39,5],[64,29,38,.1]]),[sea,aqua,gold,sun]);
  tube(reflect([[18,17,15,10],[32,30,18,7],[46,31,13,5],[55,50,4,.2]]),[rust,gold,sun]);
  tube(reflect([[31,28,16,5],[35,47,11,.1]]),coral);
  for(let k=0;k<3;k++){
    const y=2-k*6;
    tube(reflect([[27,y,26,2],[34,y-3,25,2],[40,y,22,.2]]),k===0?sun:mint,5);
  }
}
oval(0,1,-9,40,25,57,(_,j)=>[ink,sea,aqua,sea,indigo,sea,indigo,sea,aqua,mint][j],0,22,10);
oval(0,-11,20,30,15,26,sea);
oval(0,-9,30,28,12,19,ink);
for(let i=-3;i<=3;i++){
  const x=i*6;
  tube([[x,-3-x*x*.015,47-x*x*.011,2.8],[x,-9-x*x*.012,49-x*x*.011,.1]],ice,5);
}
for(const side of [-1,1]){
  for(const [z,a,b,col] of [[34,16,9,ink],[37,12,6,coral],[39,9,4,sun],[41,2,4,ink]]){
    oval(side*19,7,z,a,b,3,col,side*.42);
  }
  oval(side*17,9,45,1.4,1.4,1,ice);
  tube([[side*4,6,43,3],[side*18,16,36,4],[side*35,22,26,3],[side*44,29,22,.1]],[gold,sun,mint]);
}
// Forehead pearl and the faceted storm core under the jaw.
for(const [y,z,w,h,col] of [[20,34,10,13,gold],[20,36,7,10,ink],[20,38,5,8,mint],[-16,39,17,16,rust],[-16,41,16,15,gold],[-16,44,13,12,ink],[-16,46,10,10,coral],[-16,49,7,7,fire]]){
  oval(0,y,z,w,h,3,col,0,10,5);
}
const pos=Buffer.from(new Float32Array(positions).buffer),color=Buffer.from(colors);
const count=positions.length/3;
const bounds=fn=>[0,1,2].map(i=>fn(...positions.filter((_,k)=>k%3===i).map(Math.fround)));
const doc={asset:{version:'2.0',generator:'Quisqueya'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'Raya del Temporal',mesh:0}],
 meshes:[{primitives:[{attributes:{POSITION:0,COLOR_0:1},material:0}]}],materials:[{doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.85}}],
 buffers:[{byteLength:pos.length+color.length}],bufferViews:[{buffer:0,byteOffset:0,byteLength:pos.length,target:34962},{buffer:0,byteOffset:pos.length,byteLength:color.length,target:34962}],
 accessors:[{bufferView:0,componentType:5126,count,type:'VEC3',min:bounds(Math.min),max:bounds(Math.max)},{bufferView:1,componentType:5121,count,type:'VEC4',normalized:true}]};
const json=Buffer.from(JSON.stringify(doc)),pad=Buffer.alloc((4-json.length%4)%4,32);
const words=(...a)=>Buffer.from(new Uint32Array(a).buffer);
const total=28+json.length+pad.length+pos.length+color.length;
const glb=Buffer.concat([words(0x46546c67,2,total,json.length+pad.length,0x4e4f534a),json,pad,words(pos.length+color.length,0x004e4942),pos,color]);
writeFileSync('public/assets/temporal.glb',glb);
console.log(count/3,'triangles',total,'bytes');
