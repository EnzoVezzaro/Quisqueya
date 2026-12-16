import palette from './paleta.json' with {type:'json'};

// One cycle per 32 world pixels. The ground return runs from -31 to +31.
// A planted paw travels back exactly as far as the body travels forward.
export function paw(distance,front,far){
  const phase=(distance+(front?8:0)+(far?16:0))%32;
  const swing=Math.max(0,(phase-18)/14);
  const lift=Math.sin(Math.PI*swing);
  return {
    x:(front?36:14)+(far?-1:1)+Math.round(phase<=18?9-phase: -9*Math.cos(Math.PI*swing)),
    y:47-Math.round(5*lift),lift
  };
}

// Pixel clusters along the upper leg, shin and pastern. The elbow points
// back and the stifle forward. Far limbs use the shaded side of the coat.
function leg(c,d,front,far,bob){
  const {x,y,lift}=paw(d,front,far);
  const root=(front?36:14)+(far?-1:1);
  const knee=Math.round(root+(x-root)*.42+(front?-3:4));
  const ankle=x+(front?Math.round(3*lift):-3);
  const joints=[[root,31+bob,4],[knee,37+bob-Math.round(lift*2),3],
    [ankle,y-4,2],[x,y,2]];
  function dab(x,y,r,color){
    c.fillStyle=palette[color];
    if(r<2)c.fillRect(x-r,y-r,2*r+1,2*r+1);
    else{
      c.fillRect(x-r,y-r+1,2*r+1,2*r-1);
      c.fillRect(x-r+1,y-r,2*r-1,2*r+1);
    }
  }
  for(const edge of [true,false]){
    for(let i=1;i<joints.length;i++){
      const [a,b,r]=joints[i-1],[u,v,s]=joints[i];
      const n=Math.max(1,Math.abs(u-a),Math.abs(v-b));
      for(let j=0;j<=n;j++){
        const t=j/n,X=Math.round(a+(u-a)*t),Y=Math.round(b+(v-b)*t);
        const size=Math.round(r+(s-r)*t);
        if(edge)dab(X,Y,size,0);
        else{
          dab(X,Y,size-1,far?18:20);
          dab(X+1,Y,size-2,far?19:11);
          if(!far)c.fillRect(X,Y-size+1,1,2*size-1);
        }
      }
    }
    dab(x+2,y,edge?2:1,edge?0:far?20:11);
  }
}

export function walkSheet(cast){
  const sheet=document.createElement('canvas');
  sheet.width=32*64;
  sheet.height=52;
  const c=sheet.getContext('2d');
  for(let d=0;d<32;d++){
    const bob=Math.round(Math.cos(d*Math.PI/8));
    for(const front of [false,true])leg(c,d,front,true,bob);
    // Keep the armored torso, muzzle and tail from the landing cel.
    const copy=(x,w,h)=>c.drawImage(cast,192+x,19*52,w,h,x,bob,w,h);
    copy(0,20,32);
    copy(20,24,35);
    copy(44,20,37);
    for(const front of [false,true])leg(c,d,front,false,bob);
    c.translate(64,0);
  }
  return sheet;
}
