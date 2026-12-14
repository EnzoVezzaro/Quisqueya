// Key poses on the cast's 1 px grid. The actor faces right in local space.
// Coordinates are relative to the planted foot line. No warping of walk cels.
import {actorHead} from './estampas.js';
import {rows} from './pasos.js';

const ink='#180f26',skin=['#88362a','#e67942','#ffbe70'];
const cloth={
  agent:[['#b58080','#ffe0bb','#fff9df'],['#28203d','#453363','#715383'],['#392343','#6e466c','#ca877b']],
  patrol:[['#844026','#cb7840','#ffce78'],['#76361f','#ae5832','#f59a54'],['#884124','#d58c42','#ffdb76']],
  rider:[['#191642','#33316c','#5768ac'],['#716083','#d8bbad','#fff6d8'],['#a75520','#f5b442','#fff688']]
};

// Hip, shoulder, throwing elbow and hand, far elbow and hand, front knee
// and boot, rear knee and boot. Bent knees absorb both landing and catch.
const poses={
  ready:  [0,-21,1,-33, -6,-25,0,-21, 8,-26,11,-30, 7,-13,9,-3,-5,-12,-8,-3],
  reach:  [0,-20,2,-32, 12,-33,11,-42, 8,-24,6,-20, 8,-12,9,-3,-5,-11,-9,-3],
  lift:   [-1,-21,0,-34, -9,-43,-4,-51, 8,-28,13,-24, 7,-13,9,-3,-6,-12,-9,-3],
  coil:   [-5,-18,-7,-30,-17,-32,-20,-41, 4,-29,13,-31, 5,-15,11,-3,-10,-12,-11,-3],
  pivot:  [-2,-20,-1,-33,-10,-41,-7,-51, 7,-27,10,-22, 7,-14,11,-3,-8,-12,-12,-3],
  swing:  [1,-18,5,-31, 6,-42,16,-45, -6,-27,-12,-21, 11,-12,13,-3,-7,-12,-12,-3],
  cast:   [5,-16,11,-28,19,-29,27,-34, 0,-25,-9,-26, 15,-14,16,-3,-6,-10,-15,-3],
  follow: [4,-16,10,-27,18,-26,22,-21, -2,-28,-11,-33, 14,-14,16,-3,-6,-10,-15,-3],
  sink:   [-6,-13,-9,-24,-18,-22,-22,-14, 1,-23,10,-26, 5,-11,12,-3,-14,-9,-13,-3],
  sweep:  [-2,-10,4,-19,-5,-13,-12,-8, 12,-20,18,-26, 10,-11,15,-3,-9,-6,-15,-3],
  skim:   [4,-10,10,-18,18,-11,26,-9, 0,-19,-10,-25, 15,-12,17,-3,-7,-6,-16,-3],
  recoil: [-3,-17,-10,-29,0,-31,5,-40, -17,-24,-22,-29, 8,-12,12,-3,-11,-12,-12,-3],
  watch:  [1,-19,4,-31, -4,-24,2,-20, 12,-26,16,-30, 10,-12,12,-3,-6,-12,-11,-3],
  catch:  [3,-18,7,-30, 15,-32,23,-34, 13,-24,20,-28, 12,-12,14,-3,-5,-11,-12,-3],
  scoop:  [0,-10,9,-18, 17,-13,23,-9, 12,-11,17,-8, 13,-10,14,-3,-7,-5,-13,-3],
  raise:  [1,-16,5,-28, 14,-23,20,-27, 11,-23,17,-23, 12,-12,14,-3,-6,-10,-11,-3],
  step:   [-4,-22,-6,-35,-13,-27,-10,-20, 4,-32,7,-38, 7,-21,12,-12,-6,-13,-7,-3],
  high:   [-5,-22,-8,-35,-16,-31,-20,-38, 1,-30,9,-34, 6,-25,12,-16,-7,-13,-7,-3],
  stomp:  [4,-13,10,-24,16,-18,18,-11, 0,-24,-9,-30, 15,-13,17,-3,-6,-9,-11,-3],
  gather: [-2,-16,3,-28, 0,-18,10,-19, 11,-21,14,-17, 9,-12,10,-3,-8,-9,-10,-3],
  toss:   [0,-22,1,-35, 10,-41,14,-51, -8,-31,-13,-26, 7,-13,10,-3,-5,-12,-9,-3],
  dazed:  [-3,-15,4,-25,-2,-17,5,-13, 13,-20,14,-12, 9,-12,12,-3,-9,-10,-12,-3]
};
function rect(c,color,x,y,w,h){
  c.fillStyle=color;c.fillRect(x,y,w,h);
}
// Stepped, shaded fabric and a continuous dark outline at the joints.
function limb(c,x,y,u,v,w,pal,far=false){
  const n=Math.max(Math.abs(u-x),Math.abs(v-y),1),r=w>>1;
  for(let layer=0;layer<2;layer++)for(let i=0;i<=n;i++){
    const a=Math.round(x+(u-x)*i/n)-r,b=Math.round(y+(v-y)*i/n)-r;
    if(!layer)rect(c,ink,a-1,b-1,w+2,w+2);
    else{
      rect(c,pal[0],a,b,w,w);
      rect(c,pal[1],a+1,b,w-1,w-1);
      if(!far){
        rect(c,pal[2],a+w-2,b,2,1);
        if(w>3)rect(c,pal[2],a+w-2,b+1,1,2);
      }
    }
  }
}

// Bare heads keep the same profile, brow, cheek and hairline as the cast.
const hair=[
  '...#####....',
  '.##mmm###...',
  '#mbbmmm###..',
  '#mmmmm####..',
  '####mm#sss#.',
  '#mm##shhhs#.',
  '##ms#sh####.',
  '.#shsshh#w#.',
  '.#ss#shhhsh#',
  '..##sshhss#.',
  '...#rssrr#..',
  '...#rsssh#..',
  '....#rrr#...'
];
function bareHead(c,role,x,y){
  const colors={'#':ink,m:'#382037',b:'#69333b',h:skin[2],s:skin[1],r:skin[0],w:'#fff4c1'};
  hair.forEach((row,j)=>{
    for(let i=0;i<row.length;i++)if(row[i]!=='.')rect(c,colors[row[i]],x+i,y+j,1,1);
  });
  if(role==='agent')rect(c,ink,x+6,y+7,5,1);
  if(role==='rider'){
    rect(c,ink,x+6,y+10,5,1);rect(c,ink,x+4,y+12,5,2);
  }
}

function actor(c,role,key,bare){
  const [shirt,pants]=cloth[role];
  const [x,y,s,t,e,f,h,k,a,b,d,l,q,r,u,v,m,n,i,j]=poses[key];
  function leg(kx,ky,bx,by,far){
    limb(c,x,y,kx,ky,5,pants,far);
    limb(c,kx,ky,bx,by,4,pants,far);
    rect(c,pants[0],kx-1,ky,3,1);
    rect(c,pants[2],kx,ky-2,2,1);
    rect(c,pants[0],bx-2,by-3,4,1);
    rect(c,ink,bx-3,by-1,7,4);rect(c,ink,bx,by,7,3);
    rect(c,'#694045',bx-2,by,5,1);rect(c,'#bc7152',bx+3,by+1,2,1);
  }
  function arm(ex,ey,hx,hy,far){
    limb(c,s,t,ex,ey,4,shirt,far);
    limb(c,ex,ey,hx,hy,3,role==='rider'?shirt:skin,far);
    rect(c,ink,hx-2,hy-2,5,5);rect(c,skin[0],hx-1,hy-1,3,3);
    rect(c,skin[1],hx-1,hy-1,3,2);rect(c,skin[2],hx,hy-1,2,1);
    rect(c,skin[1],hx+2,hy,1,1);
  }
  leg(m,n,i,j,true);leg(q,r,u,v,false);
  arm(a,b,d,l,true);
  limb(c,x,y-3,s,t,10,shirt);
  rect(c,ink,x-6,y-2,13,3);rect(c,'#fcb258',x+3,y-2,3,2);
  rect(c,shirt[0],x-4,y-4,7,1);rect(c,shirt[0],x-2,y-5,3,1);
  rect(c,shirt[2],x+2,y-6,3,2);
  for(let i=0;i<3;i++)rect(c,shirt[0],Math.round(s+(x-s)*i/3)+3,t+i*3,1,1);
  arm(e,f,h,k,false);
  rect(c,shirt[1],s-3,t-3,5,6);rect(c,shirt[2],s-3,t-3,4,2);
  rect(c,shirt[0],s-3,t+1,2,1);rect(c,shirt[0],s-2,t+2,3,1);
  rect(c,'#992032',s+2,t-2,3,5);rect(c,'#f8402c',s+3,t,2,3);
  if(bare)bareHead(c,role,s-3,t-15);
  else actorHead(c,rows[role],s+1,t-15);
}

// The band and its buckle travel round the crown. A bright edge on the
// leading brim makes the dangerous part visible on both dark and light art.
function hat(c,role,x,y,frame){
  const [dark,mid,light]=cloth[role][2];
  const tilt=[0,1,1,0,0,-1,-1,0][frame];
  rect(c,ink,x-7,y-5,14,7);rect(c,ink,x-5,y-7,10,2);
  rect(c,dark,x-6,y-4,12,5);rect(c,mid,x-5,y-5,10,4);
  rect(c,light,x-4,y-6,8,1);rect(c,light,x-5,y-5,2,2);
  rect(c,'#ac1a2e',x-6,y-2,12,2);rect(c,'#ff6043',x-4,y-2,9,1);
  rect(c,'#fff6a0',x-6+(frame*2)%12,y-2,2,2);
  rect(c,dark,x-3,y-5,6,1);rect(c,light,x-4,y-4,3,1);
  for(let i=-12;i<=12;i++){
    const r=Math.abs(i),dy=y+Math.round(tilt*i/7)-(r>=10?1:0);
    rect(c,ink,x+i,dy,1,r===12?3:5);
    if(r===12)continue;
    rect(c,r>6?light:mid,x+i,dy+1,1,1);
    rect(c,dark,x+i,dy+2,1,1);rect(c,r<7?'#fc5234':mid,x+i,dy+3,1,1);
  }
  rect(c,'#ffd55a',x-3,y+1,6,1);
}
export function flyingHat(c,b,h,x,reduced){
  const y=Math.round(h.y),frame=reduced?0:Math.floor((h.time+(h.deflected||0))*22)%8;
  const dir=h.returning||h.deflected?1:-1;
  if(!reduced){
    for(let i=0;i<5;i++){
      const d=13+(frame*3+i*7)%22,w=10-i;
      rect(c,i%2?(h.deflected?'#4ff7e0':'#ff8155'):'#fff8c1',x-dir*d-(dir>0?w:0),y-4+i*2,w,1);
    }
    if(h.deflected&&h.deflected<.16){
      for(let i=0;i<8;i++){
        const r=15+Math.round(h.deflected*95);
        rect(c,'#8cffe1',x+Math.round(r*Math.cos(i*.785)),y+Math.round(r*Math.sin(i*.785)),3,3);
      }
    }
  }
  hat(c,b.role,x,y,frame);
  // Keep the leading edge readable against the shaded ground, even without trails.
  const rim=h.deflected?'#8cffe1':'#fff4a4';
  rect(c,rim,x-5,y-7,10,1);
  rect(c,rim,x+dir*11-1,y,3,2);
  rect(c,rim,x+(dir>0?3:-10),y+2,8,1);
}

export function dustFront(c,x,y,t){
  const f=Math.floor(t*14)%4;
  for(let j=0;j<7;j++){
    const dx=x-14+[9,16,23,4,12,20,6][j],dy=y-[11,17,8,4,6,4,9][j];
    const w=4+(j+f)%3;
    for(let k=-w;k<=w;k++){
      const r=Math.round(Math.sqrt(w*w-k*k)),left=dx-r;
      rect(c,'#6a2c31',left-1,dy+k,2*r+3,1);
      rect(c,k>1?'#ab4631':'#f78234',left,dy+k,2*r+1,1);
      if(k<1)rect(c,k<-w+2?'#fff6b0':'#ffc566',left,dy+k,r+1,1);
    }
    rect(c,'#ffd276',dx-w+2,dy+1,2,1);
    rect(c,'#763339',x-20+(j*11+f*4)%43,y-12-(j*13+f*5)%16,3,3);
  }
  rect(c,'#fff4a4',x-17,y-2,23,2);
}

export function guardPose(c,b,x,y){
  const {age,state,attack,role}=b;
  const warn=state==='warn',progress=age/b.windup;
  let key='ready',bare=false,prop;
  if(state==='open'){
    key='dazed';bare=b.countered;
    if(bare&&age<.18)key='recoil';
    if(!bare&&age<.32){
      key=age<.12?(b.phase===1?'scoop':'catch'):age<.22?'raise':'reach';
      bare=true;
      prop=poses[key].slice(6,8);
    }
  }else if(attack==='hat'){
    if(warn){
      key=progress<.16?'ready':progress<.35?'reach':progress<.52?'lift':progress<.78?'coil':progress<.90?'pivot':'swing';
      if(b.phase===2&&progress>=.52)key=progress<.85?'sink':'sweep';
      bare=progress>=.35;
      if(bare)prop=poses[key].slice(6,8);
    }else{
      const h=b.hazards[0];
      bare=true;
      key=age<.13?'cast':age<.32?'follow':'watch';
      if(b.phase===2&&age<.32)key=age<.16?'skim':'gather';
      if(h?.returning)key=h.lowCatch?'gather':'ready';
      if(h?.returning&&h.from-h.x<100)key=h.lowCatch?'scoop':'catch';
      if(h?.deflected)key='ready';
      if(b.countered)key='recoil';
      else if(!h){key=b.phase===1?'scoop':'catch';prop=poses[key].slice(6,8);}
    }
  }else if(attack==='stomp'){
    const next=b.pending[0];
    const until=warn?b.windup-age:next?next.delay-age:Infinity;
    key=!warn&&age-b.stompAt<.23?'stomp':until<.44?'high':until<.66?'step':'ready';
  }else if(attack==='letters'){
    key=warn?(progress<.62?'gather':'reach'):age<.4?'toss':'watch';
  }
  c.save();c.translate(x,y);c.scale(-1,1);c.imageSmoothingEnabled=false;
  actor(c,role,key,bare);
  if(prop)hat(c,role,prop[0],prop[1]-2,0);
  if(attack==='letters'&&(warn||age<.32)){
    const [hx,hy]=poses[key].slice(6,8);
    for(let i=0;i<3;i++){
      const dx=hx+2+i*3+(warn?0:Math.round(age*(180+100*i)));
      const dy=hy-8+i*2-(warn?0:Math.round(age*840));
      rect(c,ink,dx-1,dy-1,13,10);rect(c,'#fff3bf',dx,dy,11,8);
      rect(c,'#c29a73',dx,dy+1,10,1);rect(c,'#d32929',dx+4,dy+2,3,3);
    }
  }
  c.restore();
}
