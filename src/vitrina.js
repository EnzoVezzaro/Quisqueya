import {collection} from './museo.js';
import {memoryArt} from './estampas.js';

// The motion is tied to how each piece is handled. Time is local to
// discovery or the opening of a case, so a revisit can replay the reveal.
const coins=[8,13,15,16,46,47,50];
const folded=[7,10,11,32,33,36,53];
// One authored path per 64 px tile. The highlight follows a carved face,
// a rim, an island, the title, a signature or the stroke of a scraper.
export const details=[
  [38,16,31,31,22,53],[13,41,20,14,42,12],[23,24,37,31,47,36],[31,12,28,24,39,24],[10,19,26,32,49,33],
  [23,24,32,33,41,24],[18,20,20,27,42,27],[16,27,22,34,32,44],[22,24,33,20,40,38],[22,19,41,28,43,44],
  [12,24,30,32,48,29],[16,27,45,28,47,41],[16,14,42,14,31,45],[21,31,35,29,40,22],[17,13,31,13,45,19],
  [22,28,32,16,43,26],[32,15,31,24,32,36],[17,48,27,51,40,48],[26,13,44,24,43,44],[19,28,32,34,48,30],
  [42,13,26,25,21,44],[30,15,18,47,42,47],[10,50,23,55,48,51],[22,12,23,39,43,48],[39,23,55,28,50,42],
  [34,15,18,47,46,47],[11,18,29,30,53,41],[21,11,44,12,22,51],[20,9,33,29,32,50],[25,39,36,29,43,23],
  [32,13,32,34,28,51],[23,30,33,23,43,31],[31,15,40,24,30,43],[48,42,33,28,16,21],[27,15,39,32,42,44],
  [25,24,41,23,36,44],[14,40,22,26,50,29],[19,17,40,15,40,44],[22,13,32,18,42,13],[35,14,26,32,21,44],
  [17,13,34,13,27,40],[32,14,34,33,41,32],[42,14,24,24,20,45],[25,27,32,21,28,39],[18,13,25,47,41,50],
  [38,21,32,29,35,42],[28,17,42,20,37,33],[24,25,33,32,33,43],[18,49,32,48,43,44],[18,32,32,42,44,49],
  [18,22,37,19,34,44],[12,31,26,44,39,35],[36,17,26,31,20,46],[44,40,32,20,11,23],[16,26,49,22,51,38]
];
function trace(c,id,size,t){
  const path=details[id],p=Math.max(0,Math.min(1,(t-.39)/.61));
  if(!p||p===1)return;
  const i=p<.5?0:2,u=p*2-i/2;
  const at=j=>Math.round((path[i+j]*(1-u)+path[i+j+2]*u-32)*size/64);
  const x=at(0),y=at(1),r=Math.ceil(Math.sin(p*Math.PI)*size/16);
  c.fillStyle='#ffbc52';c.fillRect(x-r,y-1,r*2+1,3);
  c.fillStyle='#ffffdc';c.fillRect(x-r,y,r*2+1,1);c.fillRect(x,y-r,1,r*2+1);
}
export function present(c,id,x,y,size,elapsed,reduced){
  const t=reduced?1:Math.max(0,Math.min(1,elapsed/(.73+.055*(id%7))));
  const lift=Math.sin(Math.PI*t),rest=(1-t)**3;
  const direction=id%2?1:-1;
  c.save();c.translate(Math.round(x),Math.round(y-5*lift));
  if(t<1){
    if(coins.includes(id)){
      c.scale(Math.max(.08,Math.abs(Math.cos(t*Math.PI*(2+id%3)))),1);
    }else if(folded.includes(id)){
      c.scale(1-.9*rest,1-.4*rest);
    }else if(id===26){
      c.scale(1-.27*lift*(1+Math.cos(t*Math.PI*5)),1);
    }else if(id===27){
      const beat=lift*Math.sin(t*Math.PI*7);
      c.rotate(beat*.1);c.scale(1+beat*.07,1-beat*.13);
    }else if(id===52){
      c.rotate(-.14*lift);c.translate(0,3*lift*Math.sin(t*Math.PI*8));
    }else if(id===24||id===51){
      c.rotate(lift*(id===24?-.12:.14));c.translate(-size*.27*rest,0);
    }else if(id===19){
      c.rotate(-.4*lift);c.translate(0,-size*.11*lift);
    }else if(id<6||id===30||id===22){
      c.rotate(direction*lift*Math.cos(t*Math.PI*2)*.18);
      c.scale(1-.4*rest,1-.4*rest);
    }else{
      c.rotate(direction*rest*.32);
      c.beginPath();c.rect(-size/2,-size/2,size,size*(1-rest));c.clip();
    }
  }
  memoryArt(c,id,0,0,size);
  if(t<1)trace(c,id,size,t);
  c.restore();
  if(t<1){
    const a=id*2.4+direction*t*3.2,r=size*.52;
    const u=Math.round(x+Math.cos(a)*r),v=Math.round(y+Math.sin(a)*r),n=Math.round(lift*5);
    c.fillStyle='#fff0ab';c.fillRect(u-n,v,n*2+1,1);c.fillRect(u,v-n,1,n*2+1);
  }
}

export function discoveryCard(s){
  const g=s.g,d=g.discovery;
  if(!d||g.clock-d.start>2.7)return;
  return {x:g.p.x-s.cam>320?16:332,y:g.p.y<146?256:50};
}
export function reveal(h,s){
  const card=discoveryCard(s);
  if(!card)return;
  const {x,y}=card,g=s.g,d=g.discovery;
  const {c,rect,text}=h,t=g.clock-d.start;
  const item=collection[d.id],title=item.title[s.lang];
  // Keep the player and the next ledge clear, even near the top platforms.
  rect(x,y,292,62,'#04182bf2');rect(x,y,3,62,'#ffc65c');
  present(c,d.id,x+35,y+31,49,t,s.reduced);
  text((s.lang?'MUSEUM':'MUSEO')+'  ·  '+item.date,x+68,y+12,8,'#82fce3','left');
  text(title,x+68,y+30,Math.min(10,Math.floor(218/title.length)),'#fff4d3','left');
  text(s.lang?'I  View entry':'I  Ver ficha',x+68,y+46,7,'#ffcf59','left');
}
