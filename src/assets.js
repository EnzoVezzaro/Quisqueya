import {spriteSheet} from './tintas.js';
// Loads the sprite atlas and stage backdrops, and draws atlas frames.
import atlasMeta from './atlas.json';

const BASE = './assets/';
const images = {};
let ready = false;

function loadImage(name, file) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      images[name] = img;
      resolve();
    };
    img.onerror = () => {
      console.error(`No se pudo cargar ${file}`);
      resolve(); // the renderer falls back to shapes when an image is missing
    };
    img.src = BASE + file;
  });
}

function clearMagenta(c, art) {
  const pixels=c.getImageData(0,0,art.width,art.height);
  const a=pixels.data;
  for(let k=0;k<a.length;k+=4) {
    if(a[k]>155 && a[k+1]<100 && a[k+2]>150) a[k+3]=0;
  }
  c.putImageData(pixels,0,0);
}

export function loadAssets() {
  return Promise.all([
    ...['batey','llegada','colonia','patria','mill','palace','tower','robots','guardians'].map(name=>loadImage(name,name+'.png')),
    loadImage('terrain', 'terrain.png'),
    loadImage('ledges', 'ledges.png'),
    loadImage('motion','motion.png'),
    loadImage('charge', 'charge.png'),
    loadImage('titleHero', 'hero-vs.png'),
    loadImage('cast', 'rivales.png'),
    loadImage('atlas', 'atlas.png'),
    loadImage('bg_sea', 'bg_sea.jpg'),
    loadImage('bg_city', 'bg_city.jpg'),
    loadImage('bg_hills', 'bg_hills.jpg'),
    loadImage('eagle', 'eagle.png'),
  ]).then(() => {
    // Key the sprite once and pack two sizes into the existing atlas slots.
    if (images.eagle && images.atlas) {
      const sheet = document.createElement('canvas');
      sheet.width = images.atlas.width;
      sheet.height = images.atlas.height;
      const c = sheet.getContext('2d', { willReadFrequently: true });
      c.drawImage(images.atlas, 0, 0);
      for (const name of ['boss_eagle', 'eagle1']) {
        const { x, y, w, h } = atlasMeta[name];
        c.clearRect(x, y, w, h);
        c.imageSmoothingEnabled = false;
        c.drawImage(images.eagle, 105, 12, 1326, 990, x, y, w, h);
        const pixels = c.getImageData(x, y, w, h);
        const a = pixels.data;
        for (let i = 0; i < a.length; i += 4) {
          if (a[i] > 170 && a[i+1] < 95 && a[i+2] > 165) a[i+3] = 0;
        }
        c.putImageData(pixels, x, y);
      }
      images.atlas = sheet;
    }
    for (const key of ['titleHero', 'charge', 'ledges', 'motion', 'robots', 'guardians']) {
      if (!images[key]) continue;
      const art = document.createElement('canvas');
      art.width = images[key].width;
      art.height = images[key].height;
      const c = art.getContext('2d');
      c.drawImage(images[key], 0, 0);
      clearMagenta(c, art);
      images[key] = ['motion','robots','guardians','charge'].includes(key)?spriteSheet(art):art;
    }
    if (images.cast) {
      for (let i=0;i<6;i++) {
        const art = document.createElement('canvas');
        art.width = 512;
        art.height = i<3 ? 494 : 530;
        const c = art.getContext('2d');
        c.drawImage(images.cast,-512*(i%3),i<3 ? 0 : -494);
        clearMagenta(c, art);
        images['rival'+i]=spriteSheet(art);
      }
    }
    if(images.atlas)images.atlas=spriteSheet(images.atlas);
    ready = true;
  });
}

// Both introductions use the same full-detail artwork, anchored at the feet.
export function drawHeroIntro(ctx, x, feet, height) {
  const art = images.titleHero;
  if (!art) return sprite(ctx, 'p_idle', x, feet, { scale: height / 46 });
  const width = Math.round(height * art.width / art.height);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(art, Math.round(x - width / 2), feet - height, width, height);
  ctx.restore();
}

export function assetsReady() {
  return ready;
}

export function image(name) {
  return images[name] || null;
}

export function frameSize(name) {
  return atlasMeta[name] || { w: 0, h: 0 };
}

// Draws an atlas frame anchored at its bottom-centre (x = centre, y = feet).
// flip mirrors horizontally; source art faces right for the player, left for enemies.
export function sprite(ctx, name, x, y, { flip = false, scale = 1, alpha = 1, rot = 0 } = {}) {
  const f = atlasMeta[name];
  const atlas = images.atlas;
  if (!f || !atlas) return;
  const w = f.w * scale;
  const h = f.h * scale;
  ctx.save();
  if (alpha !== 1) ctx.globalAlpha = alpha;
  ctx.translate(Math.round(x), Math.round(y));
  if (rot) {
    ctx.translate(0, -h / 2);
    ctx.rotate(rot);
    ctx.translate(0, h / 2);
  }
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(atlas, f.x, f.y, f.w, f.h, -Math.round(w / 2), -Math.round(h), Math.round(w), Math.round(h));
  ctx.restore();
}

// White silhouette flash used when something takes a hit.
const flashCanvas = document.createElement('canvas');
const flashCtx = flashCanvas.getContext('2d');
export function spriteFlash(ctx, name, x, y, opts = {}) {
  const f = atlasMeta[name];
  const atlas = images.atlas;
  if (!f || !atlas) return;
  if (flashCanvas.width < f.w || flashCanvas.height < f.h) {
    flashCanvas.width = Math.max(flashCanvas.width, f.w);
    flashCanvas.height = Math.max(flashCanvas.height, f.h);
  }
  flashCtx.clearRect(0, 0, flashCanvas.width, flashCanvas.height);
  flashCtx.globalCompositeOperation = 'source-over';
  flashCtx.drawImage(atlas, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
  flashCtx.globalCompositeOperation = 'source-in';
  flashCtx.fillStyle = '#ffffff';
  flashCtx.fillRect(0, 0, f.w, f.h);
  const scale = opts.scale ?? 1;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (opts.flip) ctx.scale(-1, 1);
  ctx.drawImage(flashCanvas, 0, 0, f.w, f.h, -Math.round((f.w * scale) / 2), -Math.round(f.h * scale), Math.round(f.w * scale), Math.round(f.h * scale));
  ctx.restore();
}
