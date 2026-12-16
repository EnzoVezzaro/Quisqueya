import {generations} from './generaciones.js';
import {drop} from './agacharse.js';

// Forearm hinge, top/bottom of the moving band and palm in the 64×52
// release cel of each costume. Keep hats, hair and sleeves on the torso.
const rigs=[
  [44,22,17,25,54,21], // Yaí
  [46,21,15,25,54,19], // Aroa
  [46,22,16,25,54,20], // Inés
  [47,22,16,26,56,20], // Tomás
  [44,21,16,24,51,19], // Catalina
  [44,21,16,25,53,20], // Simón
  [44,21,15,24,53,19], // Solange
  [48,24,19,28,57,23], // Jacinto
  [46,21,15,25,58,19], // Clara
  [47,24,18,28,57,22], // Julián
  [43,21,15,25,51,19], // Ana
  [45,22,16,26,55,20], // Berto
  [45,21,15,26,53,20], // Elena
  [47,22,16,25,57,20], // Luz
  [46,25,19,29,55,23]  // Mar
];
export function fanPose(zone,s,frame,duck,reduced){
  const hero=generations[zone],rig=rigs[hero];
  const [px,py,,,hx,hy]=rig;
  const [ax,ay]=s.aim,u=Math.min(1,s.age/s.duration);
  const moving=frame>=17&&!duck;
  const bob=moving?(frame-17)%2:0;
  const reach=reduced?0:Math.round(2*Math.sin(Math.min(1,u/.64)*Math.PI));
  const lift=drop[duck]-bob;
  const sweep=reduced?0:u<.34?.68*(1-(1-u/.34)**2)-.38:.30+.49*((u-.34)/.66)**2;
  const aim=Math.atan2(ay,Math.abs(ax));
  const angle=Math.max(-1.06,Math.min(1.28,aim+sweep+.17));
  const cos=Math.cos(angle),sin=Math.sin(angle);
  return {hero,rig,angle,reach,lift,tuck:u>=.70,
    hand:[s.face*(reach+px-32+(hx-px)*cos-(hy-py)*sin),
          lift+py-50+(hx-px)*sin+(hy-py)*cos]};
}

// Animation keys: fraction of the clip, torso lean in pixels, elbow
// rotation and sprite rotation. Angles are local to the facing direction.
// Key 1 is the wind-up, key 2 the contact (inside the 160 ms hit event)
// and key 3 the end of the cut, where the trail stops.
export const strokes={
  // Macana: a two-handed overhead smash that bounces off what it hits.
  0:[[0,-2,-.6,-1.1],[.18,-5,-1.05,-1.9],[.46,5,.3,.35],[.62,6,.86,1.06],[.78,4,.62,.74],[1,0,.42,-.3]],
  // Hacha: a slow, high wind-up and a chop that ends pointing at the ground.
  1:[[0,-3,-.7,-1.4],[.3,-6,-1.15,-2.02],[.44,5,.35,.3],[.66,6,1.05,1.3],[1,0,.6,.3]],
  // Espada: a lunge with the point first, then a short flick upward.
  3:[[0,-1,.25,.1],[.14,-3,.45,.05],[.4,7,0,0],[.66,5,-.35,-.55],[1,0,.15,-.2]],
  // Machete: a quick flat sweep at waist height, the way cane is cut.
  6:[[0,-2,-.2,-.6],[.16,-4,-.45,-1],[.42,5,.05,.05],[.62,5,.35,.6],[1,0,.25,.1]],
  // Lanza: drawn back along the shaft and driven straight out at full reach.
  8:[[0,-3,.45,.1],[.16,-6,.6,.06],[.38,8,.12,0],[.58,7,.12,0],[1,-1,.55,.12]],
  // Sable: a rising diagonal cut from below, the cavalry draw.
  10:[[0,-2,.51,.55],[.18,-4,.93,1.05],[.48,4,.12,0],[.74,2,-.84,-1.49],[1,0,.26,-.44]],
  // Katana: a fast, wide diagonal from high over the shoulder to low in front.
  15:[[0,-3,-.85,-1.5],[.1,-5,-1.08,-2.1],[.3,6,.1,0],[.5,5,.85,1.3],[1,0,.35,.5]]
};
// How long each blade's stroke lasts: the heavy ones take longer.
export const swingTime={0:.3,1:.34,3:.24,6:.2,8:.28,10:.26,15:.22};
// Clip length and the key of the shot (the recoil peak).
export const ranged={
  2: [.36,.27], // arco
  4: [.32,.22], // ballesta
  5: [.46,.24], // arcabuz
  7: [.42,.20], // mosquete
  9: [.40,.19], // trabuco
  11:[.28,.23], // revólver
  12:[.34,.17], // carabina
  13:[.52,.28], // bazuca
  14:[.24,.19] // pistola
};
// Each firearm and bow moves its own way: [fraction, shoulder travel,
// elbow, sprite]. The key at the shot fraction is the recoil.
const shotKeys={
  // Bow: already drawn to the cheek, the bow arm pushes out on the loose.
  2:[[0,-3,.04,-.06],[.27,3,0,0],[.5,1,.08,0],[1,-1,.55,.3]],
  // Crossbow: held level and still, then tipped down to span the string.
  4:[[0,0,.05,0],[.22,-1,-.04,-.05],[.45,0,.05,0],[.75,-1,.6,.7],[1,-1,.5,.55]],
  // Arquebus: braced, a heavy kick up and back and a slow recovery.
  5:[[0,1,.1,0],[.12,1,.08,0],[.24,-6,-.35,-.45],[.55,-3,-.1,-.15],[1,-1,.5,.35]],
  // Musket: the same powder kick, held on the aim a little longer.
  7:[[0,1,.05,0],[.2,-5,-.28,-.3],[.5,-2,-.05,-.05],[.8,0,.2,.1],[1,-1,.55,.4]],
  // Blunderbuss: fired from the hip, the bell kicks high to lob the charge.
  9:[[0,0,.3,-.2],[.19,-6,-.45,-.6],[.45,-3,-.2,-.3],[1,-2,.6,.3]],
  // Revolver: one hand, a sharp flip of the wrist.
  11:[[0,1,.1,0],[.23,-2,-.45,-.6],[.5,0,-.05,-.05],[1,-1,.5,.4]],
  // Carbine: a short kick, then a dip while the bolt is worked.
  12:[[0,1,.1,0],[.17,-3,-.18,-.14],[.42,0,.02,0],[.6,-1,.18,.12],[.72,0,.05,0],[1,-1,.55,.35]],
  // Bazooka: on the shoulder, level; the whole body rocks back.
  13:[[0,0,-.25,0],[.28,-5,-.3,-.08],[.6,-3,-.25,-.03],[1,-1,.4,.25]],
  // Pistol: a crisp snap and straight back on target.
  14:[[0,1,.1,0],[.19,-2,-.22,-.3],[.4,1,.05,0],[1,-1,.5,.35]]
};
function sample(keys,u){
  let i=1;
  while(i<keys.length-1&&keys[i][0]<u)i++;
  const a=keys[i-1],b=keys[i],t=(u-a[0])/(b[0]-a[0]);
  const mix=j=>a[j]+(b[j]-a[j])*t*t*(3-2*t);
  return [mix(1),mix(2),mix(3)];
}
export function weaponPose(zone,s,frame,duck,reduced){
  if(!s)return null;
  if(s.id===16)return fanPose(zone,s,frame,duck,reduced);
  const keys=strokes[s.id]??shotKeys[s.id];
  if(!keys)return null;
  const hero=generations[zone],rig=rigs[hero];
  const [px,py,,,hx,hy]=rig;
  const [ax,ay]=s.aim,aim=Math.atan2(ay,Math.abs(ax));
  const lift=drop[duck]-(frame>=17&&!duck?(frame-17)%2:0);
  const [lean,arm,blade]=sample(keys,Math.min(1,s.age/s.duration));
  const reach=reduced?0:Math.round(lean*(duck ? .55 : frame===8 ? .65 : 1));
  const angle=Math.max(-1.08,Math.min(duck ? .54 : 1.32,aim+arm*(reduced ? .48 : 1)));
  const cos=Math.cos(angle),sin=Math.sin(angle);
  const gripX=px-32+reach+(hx-px)*cos-(hy-py)*sin;
  const gripY=lift+py-50+(hx-px)*sin+(hy-py)*cos;
  const rotation=shotKeys[s.id]&&reduced ? aim : aim+blade;
  return {hero,rig,angle,reach,lift,blade:duck ? Math.min(.19,rotation) : rotation,
    hand:[s.face*gripX,gripY]};
}
