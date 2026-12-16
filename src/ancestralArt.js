import {spriteSheet,tintPixels} from './tintas.js';
import {artFile} from './artFiles.js';
// Dedicated source sheets for Chapter I. Source rectangles are anchored to the
// soles (object base for props), independently of transparent cell padding.
const pages = [];
let ready;

async function loadPage(file) {
  const image = new Image();
  image.src = './assets/' + file;
  await image.decode();
  if(file===artFile('yai-poses'))return spriteSheet(image);
  const page = document.createElement('canvas');
  page.width = image.naturalWidth;
  page.height = image.naturalHeight;
  const context = page.getContext('2d');
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, page.width, page.height);
  const data = pixels.data;
  // Chroma-key once, before filtering down to logical pixels. Magenta is
  // excluded from the sprites' vermilion, teal, ochre and indigo palette.
  for (let i = 0; i < data.length; i += 4) {
    const pink = Math.min(data[i], data[i+2]) - data[i+1];
    if (pink > 85) data[i+3] = 0;
  }
  context.putImageData(pixels, 0, 0);
  return page;
}

// Palette swap only the gold parts of the fish. Keep the ink, bright eye
// and pearly belly the same as the catchable fish.
function coralVariant(sheet) {
  const [sx,sy,w,h]=frames[1][6];
  const page=document.createElement('canvas');
  page.width=w;page.height=h;
  const context=page.getContext('2d');
  const pixels=sheet.getContext('2d').getImageData(sx,sy,w,h);
  const data=pixels.data;
  for(let i=0;i<data.length;i+=4){
    const gold=Math.max(0,Math.min(data[i]-data[i+2],data[i+1]-data[i+2]));
    data[i]+=gold*.24;
    data[i+1]-=gold*.72;
    data[i+2]+=gold*.19;
  }
  context.putImageData(pixels,0,0);
  return page;
}

export function loadArt() {
  return ready ??= Promise.all(['yai', 'yucayeque', 'yai-poses'].map(name => loadPage(artFile(name))))
    .then(sheets => { pages.push(sheets[0], sheets[1], coralVariant(sheets[1]), sheets[2]); });
}

export function drawArt(ctx, key, x, feet, height, face = 1, timeSeconds = 0) {
  const clip = animations[key];
  if (!clip || !pages.length || height <= 0) return;
  const [page, fps, cycle] = clip;
  const frame = cycle[Math.floor(Math.max(0, timeSeconds) * fps) % cycle.length];
  const [sx, sy, w, h, anchor = .5, scale = 1] = frames[page][frame];
  const dh = Math.round(height * scale);
  const dw = Math.round(dh * w / h);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(feet));
  if (face < 0) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(reduced(page, frame, dw, dh), -Math.round(dw * anchor), -dh);
  ctx.restore();
}

// Each frame is filtered down once to the size it is drawn at, then given
// hard, binary alpha edges like the painted 64 × 52 cast, instead of a
// half-transparent fringe from smoothing at every draw.
const reductions = new Map();
function reduced(page, frame, dw, dh) {
  const id = page + '/' + frame + '/' + dw + '/' + dh;
  let tile = reductions.get(id);
  if (tile) return tile;
  const [sx, sy, w, h] = frames[page][frame];
  tile = document.createElement('canvas');
  tile.width = dw; tile.height = dh;
  const k = tile.getContext('2d', {willReadFrequently: true});
  k.imageSmoothingEnabled = true;
  k.imageSmoothingQuality = 'medium';
  k.drawImage(pages[page], sx, sy, w, h, 0, 0, dw, dh);
  const pixels = k.getImageData(0, 0, dw, dh), data = pixels.data;
  for (let i = 3; i < data.length; i += 4) data[i] = data[i] >= 128 ? 255 : 0;
  tintPixels(data);
  k.putImageData(pixels, 0, 0);
  if (reductions.size > 400) reductions.delete(reductions.keys().next().value);
  reductions.set(id, tile);
  return tile;
}

// Crop x, y, width, height, horizontal foot anchor, pose height multiplier.
// Swimming and running keep the torso registered while limbs and hair swing.
const frames = [
  [
    [67,26,155,275,.61], [378,26,152,275,.62],
    [680,18,195,269,.49,.98], [963,81,268,193,.56,.71],
    [52,353,208,248,.49,.94], [389,353,152,248,.56,.93],
    [684,349,197,260,.49,.96], [1011,351,171,258,.53,.96],
    [52,662,187,269,.52,.95], [367,646,174,286,.53],
    [675,659,188,195,.47,.74], [989,703,219,225,.48,.84],
    [18,1031,279,126,.5,.46], [338,1031,241,141,.58,.51],
    [644,1033,278,120,.5,.44], [963,1032,268,123,.52,.45],
    [52,353,170,70,.75]
  ], [
    [195,13,139,314], [675,11,198,316,.37], [1192,13,157,314,.38],
    [117,367,308,203], [641,356,238,220], [1149,365,247,211],
    [111,636,303,145], [610,595,264,193], [1114,659,294,144,.5,.67],
    [93,840,333,173], [571,845,915,151]
  ],
  [[0,0,303,145]],
  // Google Flow poses of Yaí on a 64 x 64 grid (public/assets/yai-poses.png),
  // drawn at the standing height. Scale keeps her body the same size in every
  // pose, since each crop is the pose's own bounding box.
  [
    [16,14,27,48], [66,20,36,42,.5,.875], [152,15,34,47,.5,.979],
    [210,29,46,33,.5,.688], [270,4,32,58,.5,1.208], [336,14,33,48],
    [398,18,29,44,.5,.917], [468,15,29,47,.5,.979]
  ]
];

// Atlas page, frames per second, indices. Jump phases are also selectable
// from vertical velocity, so a long fall never loops into takeoff.
const animations = {
  idle:[0,1.5,[0,1]], run:[0,12,[4,5,6,7]], jump:[3,0,[2]],
  fall:[0,0,[10]], land:[0,0,[11]], dash:[3,0,[3]],
  climb:[0,6,[8,9]], swim:[0,8,[12,13,14,15]],
  focus:[3,0,[5]],
  hurt:[3,0,[6]], talk:[3,0,[7]], macana:[3,0,[4]],
  elder:[1,0,[0]], farmer:[1,0,[1]], paddler:[1,0,[2]],
  yuca:[1,0,[3]], stone:[1,0,[4]], pot:[1,0,[5]], fish:[1,0,[6]],
  coralFish:[2,0,[0]],
  bird:[1,8,[7,8]], turtle:[1,0,[9]], canoe:[1,0,[10]]
};
