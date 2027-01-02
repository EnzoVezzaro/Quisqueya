import {sceneryPlan} from './generaciones.js';
import {beams,REACH} from './vigilancia.js';
import {surface,surfaceBelow} from './travesia.js';

// Light follows the simulated actor position, not the viewport. Source-atop
// bands affect only existing sprite pixels, never the transparent silhouette.
export function actorLight(g){
  const p=g.p,x=p.x+9,feet=p.y+40;
  const rain=g.zone===5||sceneryPlan[g.zone-6]?.[3]==='rain';
  const ambient=p.swim?'#397eab':g.zone===3?'#305b75':rain?'#486985':null;
  let direct=null;
  if(g.blaze?.lit){
    const distance=Math.abs(x-g.blaze.x),strength=Math.max(0,1-distance/370);
    if(strength>0)direct={color:'#ffb056',strength:Math.round(strength*5)/5,side:g.blaze.x>x?1:-1};
  }
  // Match the searchlight collision strip. A doorway or an elevated actor
  // cannot be lit merely because the beam passes below the sprite on screen.
  if(feet>=296&&!g.hidden)for(const [i,lamp] of (g.area.lamps||[]).entries()){
    for(const target of beams(lamp,g.clock)){
      const strength=1-Math.abs(x-target)/REACH;
      if(strength>0&&strength>(direct?.strength||0))direct={color:g.seen?.[i]?'#ffab79':'#fff2bc',strength:Math.round(strength*5)/5,side:lamp.x>x?1:-1};
    }
  }
  return ambient||direct?.strength?{ambient,direct}:null;
}
export function tintActor(c,light){
  if(!light)return;
  c.save();c.globalCompositeOperation='source-atop';
  if(light.ambient){c.fillStyle=light.ambient;c.globalAlpha=.11;c.fillRect(0,0,128,112);}
  if(light.direct?.strength){
    const {side,strength,color}=light.direct;
    c.fillStyle=color;
    // The sheet uses a fixed 64px foot pivot within the 128px layer.
    for(let band=0;band<4;band++){
      c.globalAlpha=strength*(.28-band*.055);
      c.fillRect(side<0?band*32:96-band*32,0,32,112);
    }
  }
  c.restore();
}

// Project a short pixel-stepped contact shadow onto the actual first solid
// surface under the body. No shadow floats in pits or under a boat/swimmer.
export function shadowSpans(g){
  const p=g.p;if(p.swim||p.boat)return [];
  const center=Math.round(p.x+9),feet=p.y+40;
  const floor=surfaceBelow(g.area,center,feet-3);
  if(floor===null||surface(g.area,center)<floor)return [];
  const gap=Math.max(0,floor-feet);if(gap>112)return [];
  const half=Math.round(13+gap/14),spans=[];
  for(const [row,width,opacity] of [[0,half-3,.27],[1,half,.35],[2,half-3,.20]]){
    // Clip each band at real supporting tiles so a platform edge never
    // paints a floating strip outside its collision geometry.
    const left=center-width,right=center+width+1;
    for(let x=left;x<right;){
      const end=Math.min(right,(Math.floor(x/32)+1)*32);
      if(surfaceBelow(g.area,x,feet-3)===floor&&surface(g.area,x)>=floor)
        spans.push({x,y:floor+row,w:end-x,alpha:opacity*(1-gap/120)});
      x=end;
    }
  }
  return spans;
}
export function contactShadow(c,g,cam){
  c.save();c.fillStyle='#100e25';
  for(const {x,y,w,alpha} of shadowSpans(g)) {c.globalAlpha=alpha;c.fillRect(x-cam,y,w,1);}
  c.restore();
}
