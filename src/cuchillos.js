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
// The contact key stays inside the existing 160 ms game event.
export const strokes={
  0:[[0,-2,-.55,-1],[.16,-4,-.96,-1.62],[.46,4,.16,.02],[.69,4,.75,.88],[1,0,.42,-.46]], // macana
  1:[[0,-3,-.67,-1.38],[.26,-5,-1.1,-1.88],[.54,5,.31,.22],[.74,5,1,1.15],[1,0,.58,.28]], // hacha
  3:[[0,-2,.36,.42],[.14,-3,.79,.88],[.43,4,.15,0],[.68,3,-.68,-1.2],[1,0,.1,-.72]], // espada
  6:[[0,-2,-.35,-.92],[.17,-4,-.92,-1.55],[.42,4,.12,0],[.64,5,.86,1.02],[1,0,.45,-.24]], // machete
  8:[[0,-3,.5,.13],[.15,-5,.73,.09],[.41,6,.16,0],[.6,6,.16,0],[1,-1,.64,.14]], // lanza
  10:[[0,-2,.51,.55],[.18,-4,.93,1.05],[.48,4,.12,0],[.74,2,-.84,-1.49],[1,0,.26,-.44]], // sable
  15:[[0,-3,-.73,-1.23],[.12,-5,-1.02,-1.76],[.33,5,.1,0],[.51,4,.75,.83],[1,0,.32,-.73]] // katana
};
// Clip length, peak frame, shoulder travel, elbow and sprite angles.
// Every costume uses the same timeline with its own elbow and palm.
export const ranged={
  2: [.36,.27, 3,.34,.12], // arco
  4: [.32,.22,-2,-.08,-.07], // ballesta
  5: [.46,.24,-5,-.32,-.28], // arcabuz
  7: [.42,.20,-4,-.23,-.19], // mosquete
  9: [.40,.19,-5,-.39,-.36], // trabuco
  11:[.28,.23,-3,-.38,-.42], // revólver
  12:[.34,.17,-3,-.17,-.13], // carabina
  13:[.52,.28,-5,-.14,-.08], // bazuca
  14:[.24,.19,-2,-.23,-.27] // pistola
};
const shotKeys=Object.fromEntries(Object.entries(ranged).map(([id,[,peak,x,arm,rotation]])=>[
  id,[[0,1,.17,0],[peak,x,arm,rotation],[.58,1,.19,0],[.78,0,.26,.04],[1,-2,.66,.33]]
]));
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
