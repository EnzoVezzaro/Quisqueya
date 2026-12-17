import { CELL, CLIPS, TINTS, sample } from './rig.js';

const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const unit=v=>mul(v,1/(Math.hypot(...v)||1));
const light=unit([-.35,.7,.62]);
const makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});

function prism(faces,a,b,ra,rb,colors,sides=8){
  const axis=unit(sub(b,a)), u=unit(cross(axis,Math.abs(axis[2])<.85?[0,0,1]:[1,0,0]));
  const v=cross(axis,u);
  const ring=(p,r)=>Array.from({length:sides},(_,i)=>{
    const t=2*Math.PI*i/sides;
    return add(p,add(mul(u,r*Math.cos(t)),mul(v,r*Math.sin(t))));
  });
  const low=ring(a,ra),high=ring(b,rb);
  const face=(pts,normal)=>{
    const n=dot(normal,light);
    faces.push({points:pts,fill:colors[n>.55?2:n>-.12?1:0]});
  };
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides;
    face([low[i],low[j],high[j],high[i]],unit(sub(mul(add(low[i],low[j]),.5),a)));
  }
  face(low,mul(axis,-1));face(high,axis);
}

const skin=[TINTS.skinDark,TINTS.skin,TINTS.skinLight], red=[TINTS.redDark,TINTS.red,TINTS.red],
  teal=[TINTS.tealDark,TINTS.teal,TINTS.teal],hair=[TINTS.ink,TINTS.hair,TINTS.hairLight];

function mesh(pose){
  const fs=[],{hip,shoulder,head,limbs,phase}=pose;
  for(const leg of limbs){
    prism(fs,leg.hipAt,leg.knee,.087,.073,skin);
    prism(fs,leg.knee,add(leg.foot,[0,.04,0]),.063,.047,skin);
    prism(fs,add(leg.foot,[-.055,.043,0]),add(leg.foot,[.113,.043,0]),.051,.042,skin);
    prism(fs,leg.shoulderAt,leg.elbow,.06,.048,skin);
    prism(fs,leg.elbow,leg.hand,.048,.039,skin);
    prism(fs,leg.hand,add(leg.hand,[.046,.025,0]),.046,.039,skin);
  }
  prism(fs,add(hip,[.016,-.19,0]),add(hip,[0,.07,0]),.246,.165,red);
  prism(fs,add(hip,[.016,-.171,0]),add(hip,[.016,-.125,0]),.24,.232,[TINTS.redDark,TINTS.light,TINTS.light]);
  prism(fs,add(hip,[0,.071,0]),add(hip,[.024,.15,0]),.176,.172,teal);
  prism(fs,add(hip,[.024,.15,0]),shoulder,.158,.191,red);
  prism(fs,shoulder,add(head,[-.02,-.055,0]),.068,.073,skin);
  prism(fs,add(head,[.009,-.087,0]),add(head,[.027,.123,0]),.11,.128,skin);
  prism(fs,add(head,[-.068,.057,0]),add(head,[-.042,.164,0]),.141,.087,hair);
  prism(fs,add(head,[-.047,.038,0]),add(head,[-.034,.087,0]),.138,.135,red);
  const tail=add(head,[-.21,.074,.024]),drift=Math.sin(phase)*.046;
  prism(fs,add(head,[-.102,.069,0]),tail,.094,.083,hair);
  prism(fs,tail,add(tail,[-.21,-.075+drift,.04]),.083,.03,hair);
  for(const s of [-1,1]){
    const eye=add(head,[.091,.007,.087*s]);
    prism(fs,eye,add(eye,[0,.04,.025*s]),.014,.013,[TINTS.ink,TINTS.ink,TINTS.ink],4);
    const bead=add(head,[-.032,-.049,.112*s]);
    prism(fs,bead,add(bead,[0,.035,.014*s]),.019,.015,teal,5);
  }
  return fs;
}

function renderPose(canvas,pose,angle){
  const ctx=canvas.getContext('2d',{willReadFrequently:true}), zoom=canvas.width/64;
  const c=Math.cos(angle),s=Math.sin(angle);
  const view=([x,y,z])=>[x*c-z*s,y,x*s+z*c];
  const faces=mesh(pose).map(f=>{
    const pts=f.points.map(view);
    return {pts,fill:f.fill,depth:pts.reduce((sum,p)=>sum+p[2],0)/pts.length};
  }).sort((a,b)=>a.depth-b.depth);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.lineJoin='round';
  function path(pts){
    ctx.beginPath();pts.forEach(([x,y],i)=>{
      const X=(32+x*28)*zoom,Y=(61.35-(y+pose.rise)*28)*zoom;
      if(i)ctx.lineTo(X,Y);else ctx.moveTo(X,Y);
    });
    ctx.closePath();
  }
  // Stroke the silhouette first, then cover the internal mesh edges with ink fills.
  ctx.lineWidth=zoom;ctx.strokeStyle=TINTS.ink;ctx.fillStyle=TINTS.ink;
  for(const {pts} of faces){path(pts);ctx.fill();ctx.stroke();}
  ctx.lineWidth=.24*zoom;
  for(const {pts,fill} of faces){
    path(pts);ctx.fillStyle=fill;ctx.strokeStyle=fill;ctx.fill();ctx.stroke();
  }
}

const rgb=Object.values(TINTS).map(hex=>hex.slice(1).match(/../g).map(c=>parseInt(c,16)));
function snap(canvas){
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const image=ctx.getImageData(0,0,CELL.width,CELL.height),p=image.data;
  for(let i=0;i<p.length;i+=4){
    if(p[i+3]<128){p.fill(0,i,i+4);continue;}
    let d=Infinity,chosen;
    for(const c of rgb){const n=(c[0]-p[i])**2+(c[1]-p[i+1])**2+(c[2]-p[i+2])**2;if(n<d){d=n;chosen=c;}}
    p.set([...chosen,255],i);
  }
  ctx.putImageData(image,0,0);
}

export function bake(clip,angle){
  const {frames}=CLIPS[clip];
  const atlas=makeCanvas(frames*CELL.width,CELL.height),low=makeCanvas(CELL.width,CELL.height);
  for(let i=0;i<frames;i++){
    renderPose(low,sample(clip,i),angle);snap(low);
    atlas.getContext('2d').drawImage(low,i*CELL.width,0);
  }
  return atlas;
}
export function highPreview(canvas,clip,index,angle){
  renderPose(canvas,sample(clip,index),angle);
}
