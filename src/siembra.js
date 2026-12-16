// Planting yuca in chapter I. Conucos were mounds (montones) of loose earth;
// a yuca is planted from a stem cutting about 25 cm long, pushed most of
// the way into the mound. Yaí (48 px ≈ 1.5 m) crouches and pushes the
// cutting in; afterwards it stays standing in its mound.
// Drawn with fillRect only, so tools/siembra.mjs previews the same code.

// Seconds of holding X to plant; the replay route holds it 40 frames.
export const SOW=.55;
// Where the cutting sits relative to Yaí's feet in the crouched frame:
// her front hand is 19 px ahead of her anchor.
export const REACH=19;
const INK='#1a0f1c';
// Loose earth, hue shifted: cool and purple in shade, warm ochre in light.
const EARTH=['#2c1b26','#4f3022','#7a4b2c','#a36e40','#c8955a'];
// Cutting: grey-brown bark, darker leaf-scar nodes, pale cut end.
const BARK=['#4b3b34','#7a6553','#a48d6e'],NODE='#33241f',CUT='#eadfc2';
// The cutting is drawn a little long (14 px) so it reads above her hand.
const LEN=14,CROWN=5;

// Pose for a planting progress k in 0..1: how deep the cutting is pushed
// (px into the earth), whether her body dips onto the push, and whether
// her hand still grips the cutting.
export function sowPose(k){
  const push=Math.max(0,Math.min(1,(k-.25)/.75));
  // Two pushes: ease in, a short rest, ease in again.
  const depth=Math.round(6*(push<.5?ease(push*2)*.55:.55+.45*ease((push-.5)*2)));
  const dip=k>.25&&(push<.45||push>.55&&push<.95)?1:0;
  return {depth,dip,holding:true};
}
const ease=u=>u*u*(3-2*u);

const px=(c,x,y,col)=>{c.fillStyle=col;c.fillRect(x,y,1,1);};

// A mound 23 px wide and 5 px high, centred on x with its base on feet,
// lit from the top left like the rest of the scene.
export function mound(c,x,feet){
  const X=Math.round(x),Y=Math.round(feet);
  const rx=11,ry=CROWN;
  c.fillStyle='#0a0c2355';c.fillRect(X-12,Y-1,25,2);
  for(let j=-CROWN-1;j<=0;j++)for(let i=-12;i<=12;i++){
    const u=i/rx,v=(j+.5)/ry,r=u*u+v*v;
    const out=(i/(rx+1))**2+((j+.5)/(ry+1))**2;
    if(r>1){if(out<=1&&j<0)px(c,X+i,Y+j,INK);continue;}
    // Light from the surface normal of the dome toward the top left.
    const nz=Math.sqrt(Math.max(0,1-r)),lit=(-u*.55-v*.6+nz*.6);
    const band=lit*2.6+1.4+(((i+j)&1)?.18:-.18);
    px(c,X+i,Y+j,EARTH[Math.max(0,Math.min(4,Math.floor(band)))]);
  }
  // Loose clods: a few two-pixel lumps, lit on top, along the crown.
  for(const [i,j] of [[-6,-4],[3,-4],[7,-2],[-8,-2]]){
    px(c,X+i,Y+j,EARTH[4]);px(c,X+i,Y+j+1,EARTH[1]);
  }
}

// The cutting, standing at x, its base pushed depth px below the crown.
// Drawn before mound() so the earth covers the buried part, then entry()
// adds the dark ring of disturbed soil around it.
export function cutting(c,x,feet,depth){
  const X=Math.round(x),top=Math.round(feet)-CROWN-LEN+depth;
  for(let y=top;y<top+LEN;y++){
    const node=(y-top)%3===2;
    px(c,X-1,y,node?NODE:BARK[2]);
    px(c,X,y,node?NODE:BARK[1]);
    px(c,X+1,y,INK);
    px(c,X-2,y,INK);
  }
  px(c,X-1,top,CUT);px(c,X,top,CUT);
  px(c,X-1,top-1,INK);px(c,X,top-1,INK);
}
export function entry(c,x,feet){
  const X=Math.round(x),Y=Math.round(feet)-CROWN;
  px(c,X-3,Y,EARTH[0]);px(c,X+2,Y,EARTH[0]);px(c,X-2,Y,EARTH[1]);px(c,X+1,Y,EARTH[1]);
}

// Earth kicked up by each push: a few clods that fly off and fall back.
export function clods(c,x,feet,k){
  const push=Math.max(0,Math.min(1,(k-.25)/.75));
  const phase=(push*2)%1;
  if(push<=0||phase>.6)return;
  const Y=Math.round(feet)-CROWN;
  for(const [vx,vy] of [[-9,-11],[7,-9],[-4,-14]]){
    const u=phase/.6;
    const cx=Math.round(x+vx*u),cy=Math.round(Y+vy*u+16*u*u);
    px(c,cx,cy,EARTH[4]);px(c,cx+1,cy,EARTH[2]);
  }
}

// One planted mound: earth, the cutting standing in it, its entry ring.
export function planted(c,x,feet){
  cutting(c,x,feet,6);
  mound(c,x,feet);
  entry(c,x,feet);
}
