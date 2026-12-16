import {tintPixels} from './tintas.js';
import {artFile} from './artFiles.js';
import {cascade} from './molinos.js';
import {backdropLife} from './fondos.js';

// All paths are in the painting's coordinates, before the camera transform.
// [left, right, feet at left, feet at right, midspan sag, townsfolk row,
//  time offset, figure height, local light]. Heights follow the painted doors
// and posts beside each path; the light is the average colour of the
// painting behind the walker, so distant people share its haze.
const paths={
  batey:[[422,537,235,238,0,0,3,22,'#cfa24b'],[579,663,230,231,0,1,9,20,'#a98944']],
  court:[[404,604,247,244,0,1,5,22,'#efa64c'],[553,725,231,235,0,0,16,20,'#e5a545']],
  bg_bahoruco:[[741,987,237,228,30,1,8,16,'#56737c'],[288,387,278,280,0,0,4,24,'#9f8354']],
  bg_azucar:[[538,670,275,274,0,2,2,24,'#9e754b']],
  colonia:[[265,382,250,250,0,3,6,13,'#955a46']],
  bg_puerto:[[493,687,274,274,0,2,4,24,'#a2826e'],[639,802,277,278,0,3,12,24,'#ba8b71']],
  bg_plaza:[[518,847,308,308,0,3,6,30,'#b17a55'],[383,488,307,304,0,2,9,20,'#907f70']],
  bg_aldea:[[614,688,275,264,-3,2,3,22,'#b1924a']],
  patria:[[327,550,302,298,0,3,3,24,'#806248'],[606,830,298,302,0,2,11,24,'#886c3e']],
  bg_sierra:[[375,530,267,268,-5,2,7,16,'#598476']],
  bg_aduana:[[304,378,257,256,0,3,2,17,'#ba8e6f'],[482,598,256,256,0,2,8,17,'#a87c4f']],
  mill:[[519,627,204,204,0,2,4,17,'#a4653b']],
  bg_calle:[[507,645,318,314,0,4,4,34,'#a38b69']],
  bg_poder:[[368,483,314,312,0,4,6,22,'#866c82']],
  bg_imprenta:[[609,731,318,316,0,4,3,30,'#997f72']],
  bg_puente:[[577,751,241,240,0,4,4,11,'#624037'],[410,488,302,291,0,3,3,26,'#9a685a']],
  bg_escuela:[[598,873,319,319,0,5,10,34,'#90764c']],
  bg_justicia:[[558,788,305,305,0,4,8,30,'#a39087']],
  bg_malecon:[[596,796,205,211,0,5,2,12,'#a47054']],
};
// Stop and look around before turning. Derive the stride from distance
// traveled so feet also stop while the walker waits.
export function route([left,right,y0,y1,sag,style,offset],t,speed=12){
  const distance=right-left, duration=distance/speed, leg=duration+2;
  const phase=(t+offset)%(leg*2);
  const face=phase<leg?1:-1;
  const travel=Math.min(duration,phase%leg)*speed;
  const u=face===1?travel/distance:1-travel/distance;
  return {x:Math.round(left+distance*u),y:Math.round(y0+(y1-y0)*u+4*sag*u*(1-u)),
    face,moving:phase%leg<duration,stride:phase%leg>=duration?0:Math.sin(travel*Math.PI/6),style};
}

// vecinos.png: six townsfolk in the encounter sheet's style, one per row:
// Taíno man, Taíno woman, farmer, woman of the 1800s, townsman of the 1940s
// and a present-day student. Column 0 stands, 1-4 walk. Cells are 48 × 64
// with the feet on the bottom row and the head on the centre line.
const CELL_W=48,CELL_H=64,STRIDE=[1,4,2,3];
let townsfolk;
function sheet(){
  if(townsfolk===undefined)townsfolk=typeof Image==='undefined'?null:
    Object.assign(new Image(),{src:'./assets/'+artFile('vecinos')});
  return townsfolk?.complete&&townsfolk.naturalWidth?townsfolk:null;
}

// Each pose is reduced once to its painted size with smooth filtering, then
// given hard pixel edges and a wash of the scene's light. Smaller, more
// distant figures take more of the haze.
const poses=new Map();
function pose(img,row,col,height,light){
  const id=row+'/'+col+'/'+height+'/'+light;
  if(poses.has(id))return poses.get(id);
  const scale=height/(CELL_H-2);
  const w=Math.ceil(CELL_W*scale),h=Math.ceil(CELL_H*scale);
  const out=document.createElement('canvas');
  out.width=w;out.height=h;
  const g=out.getContext('2d',{willReadFrequently:true});
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(img,col*CELL_W,row*CELL_H,CELL_W,CELL_H,0,0,CELL_W*scale,CELL_H*scale);
  const px=g.getImageData(0,0,w,h);
  for(let i=3;i<px.data.length;i+=4)px.data[i]=px.data[i]>96?255:0;
  tintPixels(px.data);
  g.putImageData(px,0,0);
  g.globalCompositeOperation='source-atop';
  g.globalAlpha=Math.max(.1,Math.min(.34,.44-height/90));
  g.fillStyle=light;g.fillRect(0,0,w,h);
  const made={canvas:out,x:Math.round(w/2),y:h};
  poses.set(id,made);
  return made;
}

function walker(c,path,t){
  const height=path[7]??18;
  const {x,y,face,moving}=route(path,t,height*.62);
  c.save();
  c.translate(x,y);c.scale(face,1);
  const img=sheet();
  if(img){
    // The stride follows distance walked, so feet stop with the walker.
    const [left,right]=path;
    const walked=face>0?x-left:2*right-left-x;
    const col=moving?STRIDE[Math.floor(walked/(height*.2))%4]:0;
    const {canvas,x:ax,y:ay}=pose(img,path[5],col,height,path[8]??'#a08060');
    c.fillStyle='#1a102844';
    c.fillRect(-Math.round(height*.22),0,Math.round(height*.44),1);
    c.drawImage(canvas,-ax,-ay+1);
  }
  c.restore();
}

function cat(c,path,t){
  const {x,y,face,stride}=route(path,t,15);
  c.save();c.translate(x,y);c.scale(face,1);
  c.fillStyle='#281e32';
  c.fillRect(-5,-6,10,4);c.fillRect(3,-9,5,5);
  c.fillRect(3,-10,1,2);c.fillRect(6,-10,1,2);
  for(const i of [-4,3]){
    c.fillRect(i,-3,2,2);c.fillRect(i+Math.round(stride),-2,1,2);
    c.fillRect(i-Math.round(stride),-2,1,2);
  }
  for(let i=0;i<7;i++)c.fillRect(-5-i,-6-Math.round(3*Math.sin(i*.48+t*1.6)),2,2);
  c.restore();
}

// A few wing beats followed by a glide. White waders fly low, bats dart
// higher and faster, and the more distant birds stay small against the sky.
export function flight(c,key,t,scroll){
  const kind=flights[key];
  if(!kind)return;
  const bat=kind==='bat',white=kind==='heron';
  const speed=bat?52:white?26:28+key.length%8;
  // Cross the full viewport even where the opening panoramas are mirrored.
  const period=bat?850:1010;
  for(let i=0;i<(white?2:3);i++){
    const u=t*speed+491+i*(23+key.length);
    const x=Math.round(((u-scroll+30)%period+period)%period)-30;
    if(x>660)continue;
    const y=Math.round((bat?146:white?173:98)+i*8+
      Math.sin(t*(bat?2.1:.65)+i)*(bat?24:7)+9*Math.sin(u*.018));
    const phase=t+i*.52;
    const beat=bat?Math.sin(phase*19):Math.sin(phase*9)*Math.max(0,Math.sin(phase*1.7));
    c.save();c.translate(x,y);c.globalAlpha*=.82;
    c.fillStyle=white?'#fff3ce':'#231e38';
    c.fillRect(-4,0,8,2);
    if(white){
      c.fillRect(2,-2,2,3);c.fillRect(3,-3,4,2);
      c.fillStyle='#d98636';c.fillRect(7,-2,4,1);
      c.fillStyle='#30263a';c.fillRect(-9,1,6,1);
    }
    for(const side of [-1,1]){
      for(let j=0;j<(white?10:7);j++){
        const lift=beat*j*.86-Math.sin(j*.45)*1.8;
        c.fillStyle=white?(side===1?'#fff7df':'#b8c7d2'):'#231e38';
        c.fillRect(side*j-1,Math.round(lift),2,bat?4-j%3:j<4?3:1);
      }
    }
    c.restore();
  }
}

function skiff(c,t,left,right,y){
  const {x,face,moving}=route([left,right,y,y,0,0,12],t,9);
  c.save();c.translate(x,y+Math.round(Math.sin(t*2)));c.scale(face,1);
  c.fillStyle='#2a2034';c.fillRect(-14,-3,28,2);c.fillRect(-11,-1,22,2);
  c.fillRect(-4,-9,3,6);c.fillRect(-4,-12,3,3);
  c.fillStyle='#d39257';c.fillRect(-14,-3,28,1);
  const pull=moving?Math.cos(t*2.5):0;
  const lift=moving?Math.max(0,-Math.sin(t*2.5)):0;
  c.fillStyle='#492239';c.fillRect(-4,-9,5,2);
  c.fillStyle='#e8ae67';
  for(let i=-3;i<=9;i++){
    c.fillRect(Math.round(i*pull),-8+i-Math.round(4*lift),i>6?2:1,1);
  }
  c.fillStyle='#fffcd78a';
  for(let i=0;i<(moving?4:1);i++)c.fillRect(-11-i*4+Math.round(Math.sin(t*3+i)*2),2+i%2,5,1);
  c.restore();
}

function glow(c,t,x,y,size,color){
  const halo=c.createRadialGradient(x,y,0,x,y,size);
  halo.addColorStop(0,color);halo.addColorStop(1,'transparent');
  c.save();c.globalAlpha*=.13+.065*Math.sin(t*3)+.035*Math.cos(t*7);
  c.fillStyle=halo;c.fillRect(x-size,y-size,2*size,2*size);c.restore();
}

const flights={
  batey:'bird',court:'bird',falls:'heron',cave:'bat',mangle:'heron',
  storm:'heron',llegada:'bird',colonia:'bird',bg_bahoruco:'bird',
  bg_puerto:'bird',bg_aldea:'bird',bg_calle:'bird',bg_poder:'bat',
  bg_imprenta:'bird',bg_escuela:'bird',bg_barrio:'bird',bg_malecon:'bird',
  bg_prensa:'bat',bg_sierra:'bird',bg_justicia:'bird',bg_azucar:'bird',
  bg_revolucion:'bat',bg_osorio:'bird',
};

export function distantLife(c,key,t,img){
  if(paths[key])for(const path of paths[key])walker(c,path,t);
  c.save();
  c.globalAlpha*=.86;
  switch(key){
    case 'falls':
      cascade(c,t,288,97,26,54,15);
      cascade(c,t,302,151,35,105,12);
      break;
    case 'bg_bahoruco':cascade(c,t,516,288,27,29,8);break;
    case 'mangle':skiff(c,t,468,893,237);break;
    case 'colonia':skiff(c,t,413,825,285);break;
    case 'tower':
      for(const [x,y] of [[409,69],[508,17],[595,107],[665,118]]){
        const light=c.createRadialGradient(x,y,1,x,y,18);
        const dim=.38+.32*Math.sin(t*1.45+x);
        light.addColorStop(0,'rgba(13,10,51,'+dim+')');
        light.addColorStop(1,'transparent');
        c.fillStyle=light;c.fillRect(x-18,y-18,36,36);
      }
      c.save();c.translate(800,173);c.scale(.4,.4);
      skiff(c,t,0,740,0);
      c.restore();break;
    case 'bg_malecon':skiff(c,t,109,431,232);break;
    case 'bg_barrio':cat(c,[578,697,296,294,0,0,4],t);break;
    case 'bg_osorio':
      glow(c,t,158,103,64,'#ffad26');
      glow(c,t+.5,374,167,35,'#ff9930');break;
    case 'bg_revolucion':
      glow(c,t,868,144,74,'#ffba39');
      glow(c,t+.4,835,204,44,'#ff8025');break;
  }
  c.restore();
  backdropLife(c,key,t,img);
}
