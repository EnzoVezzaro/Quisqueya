import {advance, clipNear, facing, npc, project, room, viewFrame} from './geometry.js';

const $ = id => document.getElementById(id);
const canvas = $('scene'), ctx = canvas.getContext('2d');
const {width: W, height: H} = canvas;
const pal = {ink:'#160e26', dark:'#291939', tan:'#b77b45', skin:'#f68144',
  light:'#ffed77', sea:'#126066', pale:'#96ffdb', boot:'#533731'};
const keys = new Set();
const initial = () => ({x:-.15,z:.75});
let camera = initial(), lamp = false, color = false, yaw = 0, moved = false;
let previous, pending = false, caption = '';

const roomFaces = [];
function face(points, tone, dim) { roomFaces.push({points,tone,dim}); }
const wall = (z,l,r,b,t) => [[l,b,z],[r,b,z],[r,t,z],[l,t,z]];
const {half:a,far:f,height:h} = room;
face(wall(f,-a,a,0,h),'#9c785b','#79736b');
face([[-a,0,0],[-a,0,f],[-a,h,f],[-a,h,0]],'#755443','#58544e');
face([[a,0,f],[a,0,0],[a,h,0],[a,h,f]],'#655057','#555157');
face([[-a,h,0],[-a,h,f],[a,h,f],[a,h,0]],'#4b3940','#46423e');
face([[-a,0,0],[a,0,0],[a,0,f],[-a,0,f]],'#8e624b','#67605a');
for(let i=0;i<12;i++){
  const x=-a+i*a/6, end=x+a/6;
  face([[x,.003,0],[end,.003,0],[end,.003,f],[x,.003,f]],i%2?'#936750':'#7f5747',i%2?'#716b62':'#5f5953');
}
const inset = f - .01;
face(wall(inset,-2.7,-.8,.95,2.68),'#513a3d','#34312f');
face(wall(inset-.01,-2.57,-.93,1.08,2.55),'#b8c6b3','#b5b6a7');
for(const x of [-2.06,-1.48]) face(wall(inset-.02,x,x+.068,1.08,2.55),'#60474a','#605a53');
face(wall(inset-.02,-2.57,-.93,1.77,1.86),'#60474a','#605a53');
face(wall(inset,.98,2.86,1.09,2.41),'#613e34','#433f37');
face(wall(inset-.01,1.06,2.78,1.17,2.33),'#d6b274','#b8ab8a');
face([[1.31,1.63,inset-.02],[1.59,1.91,inset-.02],[1.94,1.89,inset-.02],[2.52,2.06,inset-.02],
  [2.41,1.82,inset-.02],[1.76,1.51,inset-.02]],'#788657','#747763');
face(wall(inset,-a,a,.08,.22),'#644947','#49453f');

function poly(points, fill, stroke, size = 1) {
  if (points.length < 3) return;
  ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1)) ctx.lineTo(...p);
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=size;ctx.lineJoin='round';ctx.stroke();}
}
function ellipse(x,y,rx,ry,fill,stroke,size=4){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=size;ctx.stroke();}
}
function line(points, fill, size){
  ctx.beginPath(); ctx.moveTo(...points[0]); for (const p of points.slice(1)) ctx.lineTo(...p);
  ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=fill;ctx.lineWidth=size;ctx.stroke();
}

// Five original silhouette drawings: front, 3/4 front, profile, 3/4 back, back.
const heads = [
  [0,-104,19,22,0,2], [4,-104,17,22,8,2], [7,-104,13,22,13,1],
  [4,-104,17,22,0,0], [0,-104,19,22,0,0]
];
function archivist(){
  const base=project([npc.x,0,npc.z],camera), top=project([npc.x,1.57,npc.z],camera);
  const frame=viewFrame(facing(camera,yaw)), v=frame.variant;
  const [x,y,rx,ry,eye,count]=heads[v];
  const scale=(base[1]-top[1])/132;
  ctx.save();ctx.translate(...base);
  ellipse(0,1,28*scale,5*scale,'#0005');
  ctx.scale(frame.mirror?-scale:scale,scale);
  const thin=v===2?.68:1; ctx.scale(thin,1);
  for(const side of [-1,1]) {
    line([[side*10,-48],[side*12,-18],[side*15,-6]],pal.ink,12);
    ellipse(side*16,-5,9,4.8,pal.boot,pal.ink,2.5);
  }
  poly([[-19,-82],[14,-83],[21,-63],[18,-39],[-20,-41],[-24,-59]],pal.sea,pal.ink,4);
  poly([[-8,-79],[6,-80],[3,-55],[-4,-55]],v<3?pal.light:pal.sea,pal.ink,2);
  line([[-16,-76],[-31,-59],[-17,-43]],pal.ink,10);
  line([[15,-75],[27,-58],[18,-46]],pal.ink,10);
  ellipse(-17,-45,5,5,pal.skin,pal.ink,2);
  ellipse(17,-46,5,5,pal.skin,pal.ink,2);
  if(v<3) poly([[-12,-59],[12,-62],[15,-44],[-9,-40]],pal.tan,pal.ink,3);
  ellipse(x,y,rx,ry,v<3?pal.skin:pal.dark,pal.ink);
  ellipse(x-1,y-13,rx+2,10,pal.dark);
  poly([[x-rx-5,y-15],[x-rx+1,y-29],[x+rx-6,y-30],[x+rx+2,y-15]],pal.boot,pal.ink,3);
  ellipse(x+1,y-15,rx+9,4.9,pal.tan,pal.ink,2);
  if(count){
    ellipse(eye,y-3,2.1,3.6,pal.ink);
    if(count===2) ellipse(eye-8,y-3,2.1,3.6,pal.ink);
    line([[eye-4,y+9],[eye+2,y+10],[eye+7,y+7]],pal.ink,1.8);
  }
  ctx.restore();
}

function lantern(){
  ctx.save();ctx.translate(W*.82,H*.87);ctx.rotate(-.16);
  const edge=pal.ink;
  poly([[22,39],[105,52],[115,95],[18,85],[-3,60]],pal.sea,edge,6);
  ellipse(18,38,20,14,pal.skin,edge,5);
  line([[5,-15],[5,-35],[25,-35],[25,-15]],edge,7);
  poly([[-12,-12],[40,-12],[35,30],[-7,30]],lamp?pal.light:'#978d75',edge,6);
  line([[-12,-12],[40,-12]],edge,8);line([[-8,30],[36,30]],edge,8);line([[14,-13],[14,30]],edge,4);
  ctx.restore();
}

function publish(){
  const close=Math.hypot(camera.x-npc.x,camera.z-npc.z)<2.05;
  const text=close && lamp?'Mapa encontrado. Prueba apagar la lámpara: el dibujo no pierde su tinta.'
    : close?'Enciende la lámpara para encontrar el mapa.'
    : moved?'Sigue hacia el archivista.':'Acércate al archivista y enciende la lámpara.';
  if(text!==caption){$('status').textContent=text;caption=text;}
  canvas.dataset.view=String(((facing(camera,yaw)%8)+8)%8);
  canvas.dataset.cameraX=camera.x.toFixed(2);canvas.dataset.cameraZ=camera.z.toFixed(2);
}

function render(){
  ctx.fillStyle='#383532'; ctx.fillRect(0,0,W,H);
  if(!color) ctx.filter='grayscale(1)';
  for(const {points,tone,dim} of roomFaces){
    poly(clipNear(points,camera.z).map(p=>project(p,camera)),lamp?tone:dim,'#20181488',1.5);
  }
  if(lamp){
    const g=ctx.createRadialGradient(W*.65,H*.62,20,W*.65,H*.62,W*.52);
    g.addColorStop(0,color?'#ffda8277':'#fff7d477');g.addColorStop(1,'#ffffff00');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  }
  archivist();lantern();
  ctx.filter='none';
  const edge=ctx.createRadialGradient(W/2,H*.5,H*.2,W/2,H*.5,W*.58);
  edge.addColorStop(0,'#0000');edge.addColorStop(1,'#0009');ctx.fillStyle=edge;ctx.fillRect(0,0,W,H);
  publish();
}

function frame(now){
  pending=false;
  const dt=previous===undefined?0:(now-previous)/1000;
  const has=(...k)=>k.some(s=>keys.has(s));
  const x=+has('ArrowRight','d')-has('ArrowLeft','a'), z=+has('ArrowUp','w')-has('ArrowDown','s');
  previous=now;
  if(x||z){camera=advance(camera,x,z,dt); moved=true;}
  render();
  if(keys.size) schedule();else previous=undefined;
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(frame);}}
function toggleLamp(){
  lamp=!lamp;$('lamp').setAttribute('aria-pressed',String(lamp));schedule();
}
const movement=new Set(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','w','a','s','d']);
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.target instanceof HTMLButtonElement)return;
  const key=e.key.length===1?e.key.toLowerCase():e.key;
  if(movement.has(key)){e.preventDefault();keys.add(key);schedule();}
  if(key===' '){e.preventDefault();if(!e.repeat)toggleLamp();}
});
addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
addEventListener('blur',()=>keys.clear());
for(const button of document.querySelectorAll('[data-key]')){
  const key=button.dataset.key;
  button.addEventListener('pointerdown',e=>{button.setPointerCapture(e.pointerId);keys.add(key);schedule();});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
    button.addEventListener(event,()=>keys.delete(key));
  button.addEventListener('click',e=>{
    if(e.detail!==0)return;
    camera=advance(camera,+ (key==='ArrowRight')-(key==='ArrowLeft'),+(key==='ArrowUp')-(key==='ArrowDown'),.05);
    moved=true;schedule();
  });
}
$('lamp').onclick=toggleLamp;
$('color').onclick=()=>{color=!color;$('color').setAttribute('aria-pressed',String(color));schedule();};
$('turn').onclick=()=>{yaw=(yaw+Math.PI/4)%(Math.PI*2);schedule();};
$('reset').onclick=()=>{
  camera=initial();lamp=false;color=false;yaw=0;moved=false;keys.clear();
  $('color').setAttribute('aria-pressed','false');$('lamp').setAttribute('aria-pressed','false');schedule();
};
render();
