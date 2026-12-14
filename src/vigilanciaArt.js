import {lens,searchlight} from './luz.js';
import {beams,SWEEP,REACH,inDoor} from './vigilancia.js';
// A reflector bolted under each balcony sweeps the sidewalk. It cannot light
// the balcony above it, and the doorway right below is its blind spot.
const HEAD=268,FLOOR=320;

export function lampArt(c,g,cam,t,reduced,lang){
  const lamps=g.area.lamps;
  if(!lamps)return;
  lamps.forEach((l,i)=>{
    const x=Math.round(l.x-cam);
    if(x<-SWEEP-60||x>640+SWEEP+60)return;
    const safe=g.hidden&&inDoor(l,g.p.x+9);
    const alarm=(g.seen?.[i]||0)>0;
    const rect=(u,v,w,h,ink)=>{c.fillStyle=ink;c.fillRect(x+u,v,w,h);};
    // Recessed shutters, dressed masonry and a wrought iron balcony.
    rect(-21,275,42,45,'#21172b');
    rect(-16,274,32,46,safe?'#103d42':'#101123');
    for(let j=-14;j<15;j+=4)rect(j,278,2,40,safe?'#155354':'#211d34');
    rect(-1,275,2,45,'#080e1e');
    for(const side of [-1,1]){
      const u=side<0?-21:15;
      for(let v=279;v<317;v+=7){
        rect(u,v,6,6,'#79535a');rect(u+1,v,4,5,'#ad7961');
        rect(u+1,v,4,1,'#e2ac78');
      }
      rect(u-1,275,8,4,'#593748');rect(u-1,275,8,2,'#efba77');
      rect(u-1,314,8,6,'#604056');rect(u-1,314,8,1,'#da9873');
    }
    for(let j=0;j<7;j++){
      const w=[10,13,16,18,20,21,21][j];
      rect(-w,268+j,2*w,2,'#513244');
      rect(-w+1,268+j,2*w-2,1,j<2?'#e2a76c':'#b47756');
      if(j>=3)rect(6-w,268+j,2*w-12,1,'#171326');
    }
    rect(-15,318,30,2,safe?'#53ecd1':'#5e4254');
    rect(-72,242,144,2,'#20192d');rect(-72,241,144,1,'#986047');
    rect(-72,252,144,1,'#25213b');
    for(let r=-70;r<=70;r+=10){
      rect(r,243,2,13,'#251c35');rect(r,244,1,7,'#695067');
      rect(r-1,247,4,3,'#33233a');rect(r,247,2,1,'#c28759');
      if(r%20){rect(r-1,239,4,4,'#24172d');rect(r,239,2,2,'#f4bb68');}
    }
    const targets=beams(l,g.clock);
    const aim=l.twin?0:Math.round((targets[0]-l.x)*4/SWEEP);
    for(const b of targets){
      searchlight(c,x+aim,HEAD,Math.round(b-cam),FLOOR,REACH,reduced?null:t,alarm);
    }
    rect(-8,261,16,3,'#171327');
    rect(-6,262,12,1,'#9a7356');
    rect(aim-6,264,13,5,'#191729');
    rect(aim-5,264,11,2,'#96604a');
    lens(c,x+aim,HEAD,alarm);
    // The arch repeats the courier's down gesture. When the player
    // takes cover the marker turns into a closed eye.
    const y=HEAD+15+(reduced||safe?0:Math.round(3*Math.sin(t*5)));
    rect(-8,y-7,17,15,'#06172694');
    c.fillStyle='#82fce3';
    if(safe){
      c.fillRect(x-6,y,12,2);
      for(const k of [-6,0,6])c.fillRect(x+k-1,y+2,2,3);
    }else{
      c.fillRect(x-1,y-6,3,7);
      for(let j=0;j<6;j++)c.fillRect(x-j,y+5-j,1+2*j,1);
    }
  });
}
