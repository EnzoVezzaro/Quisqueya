import {roadDust} from './vehiculos.js';
import { TILE, VIEW_W, VIEW_H } from './levels.js';
import { drawHeroIntro, image, sprite, spriteFlash } from './assets.js';
import { ENEMY } from './enemies.js';
import { fx } from './fx.js';

export const FONT = '"Press Start 2P", "Courier New", monospace';

// Dominican flag palette plus tropical accents.
export const PAL = {
  azul: '#002d62',
  azulVivo: '#1f5fbf',
  rojo: '#ce1126',
  blanco: '#ffffff',
  oro: '#ffd23f',
  ink: '#14091a',
  mar: '#1a8fc4',
  marClaro: '#7fd8f0',
  verde: '#3fbf4f',
};

// ---------- text ----------
// Press Start 2P draws accented capitals as small lowercase glyphs, so capitals lose their accent.
const PLAIN = { Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U' };
export function text(ctx, raw, x, y, { size = 8, color = PAL.blanco, align = 'left', base = 'top', outline = PAL.ink } = {}) {
  const s = String(raw).replace(/[ÁÉÍÓÚ]/g, (c) => PLAIN[c]);
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = base;
  const o = Math.max(1, Math.round(size / 8));
  ctx.fillStyle = outline;
  for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o], [o, o + 1]]) ctx.fillText(s, x + dx, y + dy);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

// ---------- backdrop ----------
const BG = { sea: 'bg_sea', city: 'bg_city', hills: 'bg_hills' };

export function drawBackdrop(ctx, theme, camX) {
  const img = image(BG[theme] || theme);
  if (!img) {
    ctx.fillStyle = '#4fc3f7';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    return;
  }
  const w = Math.round(img.width*VIEW_H/img.height);
  const scroll = camX * 0.3 + Math.max(0,(w-VIEW_W)/2);
  const k0 = Math.floor(scroll / w);
  // alternate mirrored copies so the panorama repeats without a seam
  for (let k = k0; k * w - scroll < VIEW_W; k++) {
    const x = Math.round(k * w - scroll);
    if (k % 2 === 0) ctx.drawImage(img, x, 0,w,VIEW_H);
    else {
      ctx.save();
      ctx.translate(x + w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0,w,VIEW_H);
      ctx.restore();
    }
  }
  // soften the painted backdrop so sprites read clearly in front of it
  ctx.fillStyle = 'rgba(20,9,26,0.18)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// Cache complete runs, so a ledge keeps both end caps as the camera scrolls.
const terrainCache = new WeakMap();
export function invalidateTerrain(level) { terrainCache.delete(level); }

export function drawReceiver(ctx,box,cam,t) {
  const obj=box.live?box.disc:box;
  const x=Math.round(obj.x+obj.w/2-cam), y=Math.round(obj.y+obj.h/2);
  if(x<-40 || x>VIEW_W+40) return;
  ctx.save();
  ctx.translate(x,y);
  if(box.live) {
    ctx.translate(0,Math.round(Math.sin(t*4)*3));
    ctx.scale(.3+.7*Math.abs(Math.cos(t*3)),1);
    for(const [r,color] of [[14,PAL.ink],[12,PAL.oro],[10,'#d67816'],[9,PAL.oro],[6,PAL.ink],[3,PAL.blanco]]) {
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
    }
  } else {
    ctx.fillStyle=PAL.ink;ctx.fillRect(-14,-15,28,30);
    ctx.fillStyle=PAL.oro;ctx.fillRect(-12,-13,24,26);
    ctx.fillStyle=PAL.azul;ctx.fillRect(-10,-11,20,21);
    for(let i=-2;i<=2;i++) {
      const h=4+Math.round(11*Math.abs(Math.cos(t*6+i)));
      ctx.fillStyle=i===0?PAL.oro:PAL.marClaro;ctx.fillRect(i*4-1,7-h,2,h);
    }
    text(ctx,'CARGA AL MÁX.',0,-30,{size:8,align:'center',color:PAL.oro});
  }
  ctx.restore();
}
function terrainRuns(level) {
  if (terrainCache.has(level)) return terrainCache.get(level);
  const runs = [];
  for (let r = 0; r < level.rows; r++) {
    const row = level.tiles[r];
    for (let c = 0; c < row.length;) {
      const ch = row[c];
      const start = c++;
      if (ch === ' ' || (ch === '#' && r > 10) || (ch === '~' && r !== 10)) continue;
      if (ch === '#' && r < 10 && level.tiles[r-1]?.[start] === '#') continue;
      while (row[c] === ch && !(ch === '#' && r < 10 && level.tiles[r-1]?.[c] === '#')) c++;
      runs.push({ch, x:start*TILE, y:r*TILE, width:(c-start)*TILE});
    }
  }
  terrainCache.set(level,runs);
  return runs;
}

function drawWater(ctx,x,y,width,t) {
  const gradient = ctx.createLinearGradient(0,y,0,y+64);
  gradient.addColorStop(0,'#54e7ed');
  gradient.addColorStop(.34,'#0986bb');
  gradient.addColorStop(1,'#0c235c');
  ctx.fillStyle=gradient;
  ctx.fillRect(x,y+10,width,54);
  for(let i=0;i<width;i+=4) {
    const crest = y+3+Math.round(2*Math.sin(i*.14+t*4)+Math.sin(i*.24-t*3));
    ctx.fillStyle='#32c9df';
    ctx.fillRect(x+i,crest,4,y+13-crest);
    ctx.fillStyle='#d2ffff';
    ctx.fillRect(x+i,crest,4,2);
  }
  for(let i=0;i<width/4;i++) {
    ctx.fillStyle=i%3?'#63ecfa88':'#00296877';
    ctx.fillRect(x+Math.floor((i*37+t*(8+i%5))%(width-12)),y+16+(i*17)%45,4+i%9,2);
  }
}

// Source rectangles in the terrain and ledge sheets.
const scenery = {
  hills: {wall:[0,237], bridge:[66,158], light:'#d3ff72'},
  sea: {wall:[240,230], bridge:[289,164], light:'#ffe5a3'},
  city: {wall:[477,247], bridge:[520,191], light:'#fff1c4'},
};

function drawLedge(ctx,x,y,width,style,variant) {
  const art=image('ledges');
  const [sy,sh]=style.bridge;
  const height=Math.min(27,Math.round(width*.24));
  if (art) {
    // Preserve tied ends and one central motif even on two-tile bridges.
    const cap=Math.min(23,Math.round(width*.23));
    const center=width-2*cap;
    const sourceWidth=Math.round(center*sh/height);
    const motif=style===scenery.sea && variant%3 ? 1242 : 842;
    ctx.drawImage(art,18,sy,143,sh,x,y,cap,height);
    ctx.drawImage(art,motif-Math.floor(sourceWidth/2),sy,sourceWidth,sh,x+cap,y,center,height);
    ctx.drawImage(art,2011,sy,143,sh,x+width-cap,y,cap,height);
  } else {
    ctx.fillStyle=PAL.ink;
    ctx.fillRect(x,y,width,9);
  }
  ctx.fillStyle=style.light;
  ctx.fillRect(x+2,y,width-4,1);
}

function drawWall(ctx,x,y,width,height,style) {
  const art=image('terrain');
  const [sy,sh]=style.wall;
  const span=Math.round(Math.max(64,height)*2172/sh);
  if(art) {
    const first=Math.max(0,Math.floor(-x/span));
    for(let i=first;i*span<width && x+i*span<VIEW_W;i++) {
      const w=Math.min(span,width-i*span);
      ctx.drawImage(art,0,sy,Math.round(w*2172/span),Math.round(sh*height/Math.max(height,64)),
        x+i*span,y,w,height);
    }
  } else {
    ctx.fillStyle=PAL.azul;
    ctx.fillRect(x,y,width,height);
  }
  ctx.fillStyle='#170d2b88';
  ctx.fillRect(x+width-3,y,3,height);
  ctx.fillStyle=style.light;
  ctx.fillRect(x,y,width,1);
}

// The street uses the paving and masonry strips without the harbor emblems.
function drawStreet(ctx,x,y,width) {
  const art=image('terrain');
  if (!art) return drawWall(ctx,x,y,width,64,scenery.city);
  for (let offset=Math.max(0,Math.floor(-x/48))*48;offset<width && x+offset<VIEW_W;offset+=48) {
    const w=Math.min(48,width-offset);
    ctx.drawImage(art,0,240,w*3,53,x+offset,y,w,14);
    for(let i=0;i<2;i++) {
      ctx.drawImage(art,5+i*445,349,w*3,88,x+offset,y+14+i*25,w,25);
    }
  }
  const shade=ctx.createLinearGradient(0,y,0,y+64);
  shade.addColorStop(0,'#b6362922');
  shade.addColorStop(1,'#200e3ad9');
  ctx.fillStyle=shade;
  ctx.fillRect(x,y,width,64);
}

export function drawTiles(ctx,level,theme,camX,t) {
  for (const run of terrainRuns(level)) {
    const {ch,y,width}=run;
    const x=Math.round(run.x-camX);
    if (x>=VIEW_W || x+width<=0) continue;
    if (ch==='~') drawWater(ctx,x,y,width,t);
    else if (ch==='=') drawLedge(ctx,x,y,width,scenery[theme],run.x/TILE);
    else {
      const street=y===10*TILE;
      if (street && theme==='city') drawStreet(ctx,x,y,width);
      else drawWall(ctx,x,y,width,street ? TILE*2 : 10*TILE-y,scenery[theme]);
    }
  }
}

const ITEM_SPRITE = { M:'mango', H:'mangu', R:'pw_r', C:'pw_c', U:'platano', V:'habichuelas' };

export function drawItems(ctx, items, camX, t) {
  for (const it of items) {
    if (it.taken) continue;
    const x = it.x - camX + it.w / 2;
    if (x < -30 || x > VIEW_W + 30) continue;
    const bob = Math.round(Math.sin(t * 4 + it.x * 0.05) * 2);
    if ('RCUV'.includes(it.type)) {
      // power-ups glow so they read as special
      ctx.fillStyle = `rgba(255,210,63,${0.25 + Math.sin(t * 8) * 0.15})`;
      ctx.beginPath();
      ctx.arc(x, it.y + it.h / 2 + bob, 17, 0, Math.PI * 2);
      ctx.fill();
    }
    sprite(ctx, ITEM_SPRITE[it.type], x, it.y + it.h + bob);
  }
}

export function drawCheckpoint(ctx, cp, camX, t) {
  if (!cp) return;
  const x = cp.x - camX + cp.w / 2;
  if (x < -40 || x > VIEW_W + 40) return;
  // the compadre at his domino table keeps your progress
  sprite(ctx, 'compadre', x, cp.y + cp.h + 1);
  if (cp.on) sprite(ctx, 'checkpoint', x + 30, cp.y + cp.h + 1, { scale: 0.6 });
  else if (Math.floor(t * 2) % 2 === 0) text(ctx, '?', x, cp.y - 14, { size: 10, color: PAL.oro, align: 'center' });
}

const FRIEND_SPRITE = { D: 'dog_sit', A: 'abuela', N: 'vecino' };

export function drawFriends(ctx, friends, camX, t) {
  for (const f of friends) {
    const x = f.x - camX + f.w / 2;
    if (x < -120 || x > VIEW_W + 120) continue;
    if (f.type === 'N') sprite(ctx, 'colmado', x - 40, f.y + f.h + 1);
    if (f.type === 'D' && f.used) continue; // Firulay now follows the player
    const bob = f.type === 'A' ? Math.round(Math.sin(t * 2.5) * 1) : 0; // the rocking chair rocks
    sprite(ctx, FRIEND_SPRITE[f.type], x, f.y + f.h + 1 + bob);
    if (!f.used && Math.floor(t * 2) % 2 === 0) {
      const label = { D: 'FIRULAY', A: 'ABUELA', N: 'VECINO' }[f.type];
      text(ctx, label, x, f.y - 14, { size: 8, color: '#7dff7a', align: 'center' });
    }
  }
}

export function drawDog(ctx, dog, camX) {
  if (!dog) return;
  const name = dog.bite > 0 || !dog.onGround ? 'dog_bite' : Math.abs(dog.vx) > 20 ? (Math.floor(dog.anim * 10) % 2 ? 'dog2' : 'dog1') : 'dog_sit';
  sprite(ctx, name, dog.x - camX + dog.w / 2, dog.y + dog.h + 2, { flip: dog.facing < 0 });
}

export function drawPatana(ctx, tr, camX, t) {
  if (!tr) return;
  if (tr.warn > 0) {
    // flashing warning on the right edge of the screen
    if (Math.floor(t * 8) % 2 === 0) {
      sprite(ctx, 'warning', VIEW_W - 34, 10 * TILE - 30);
      text(ctx, '¡PATANA!', VIEW_W - 60, 10 * TILE - 80, { size: 12, color: PAL.rojo, align: 'center', outline: PAL.blanco });
    }
    return;
  }
  roadDust(ctx,tr.x-camX+tr.w/2,tr.y+tr.h,-1,tr.w/2-12,tr.x);
  sprite(ctx, 'patana', tr.x - camX + tr.w / 2, tr.y + tr.h + 4 + (Math.floor(t * 20) % 2));
}

export function drawGoal(ctx, goal, camX, t, early) {
  if (!goal) return;
  const x = goal.x - camX + goal.w / 2;
  if(early) {
    const y=goal.y+goal.h-42;
    ctx.save();
    ctx.translate(x,y);
    for(let j=0;j<4;j++) {
      ctx.strokeStyle=j%2?PAL.oro:PAL.marClaro;
      ctx.lineWidth=3;
      ctx.beginPath();ctx.ellipse(0,0,12+j*6+2*Math.sin(t*4),22+j*6,0,0,Math.PI*2);ctx.stroke();
    }
    text(ctx,'¡SALTO EN EL TIEMPO!',0,-59,{size:8,color:PAL.oro,align:'center'});
    ctx.restore();
    return;
  }
  sprite(ctx, 'goal', x, goal.y + goal.h + Math.round(Math.sin(t * 3) * 1));
  if (Math.floor(t * 3) % 2 === 0) text(ctx, '¡BANDERA!', x, goal.y - 14, { size: 8, color: PAL.oro, align: 'center' });
}

import { guards, signals } from './arsenal.js';
const guardFrames=[[6,61,502,398],[508,8,501,457],[1018,47,514,423],[8,488,501,512],[550,491,390,503],[994,475,515,531]];
const robotFrames=[[52,65,552,470],[658,58,500,500],[15,581,550,653],[625,572,590,666]];
function drawMachine(ctx,e,d,x) {
  const guard=e.type==='Y';
  const art=image(guard?'guardians':'robots');
  const crop=guard?guardFrames[e.rank]:robotFrames[d.robot];
  const warn=e.cooldown<.42 && e.cooldown>0 && (e.type!=='Y'||e.engaged);
  const feet=e.y+e.h;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(feet));
  ctx.scale(e.facing>0?-1:1,1);
  if(e.dying) ctx.rotate(Math.PI);
  const h=e.h+(warn?-3:Math.round(1.4*Math.sin(e.anim*8)));
  if(e.flash>0) ctx.filter='brightness(240%)';
  if(art) ctx.drawImage(art,...crop,-d.w/2,-h,d.w,h);
  else sprite(ctx,'moto1',0,0);
  ctx.restore();
  if(e.dying) return;
  if(warn) text(ctx,'!',x,feet-e.h-15,{size:13,color:PAL.oro,align:'center'});
  if(e.type==='Y' && e.engaged) {
    text(ctx,guards[e.rank],x,feet-e.h-40,{size:9,color:PAL.oro,align:'center'});
    ctx.fillStyle=PAL.ink; ctx.fillRect(x-48,feet-e.h-28,96,9);
    ctx.fillStyle=PAL.rojo; ctx.fillRect(x-46,feet-e.h-26,92*e.hp/e.maxHp,5);
  }
}

export function drawBarrier(ctx,x,t,rank) {
  ctx.fillStyle='#201535cc';
  ctx.fillRect(x-10,38,10,282);
  for(let y=40;y<319;y+=8) {
    const pulse=Math.sin(y*.08+t*6);
    ctx.fillStyle=pulse>0 ? '#ff4862' : '#aa1645';
    ctx.fillRect(x-8,y,6,6);
    if(pulse>.68) {
      ctx.fillStyle=PAL.blanco;
      ctx.fillRect(x-6,y,2,5);
    }
  }
  text(ctx,rank ? 'DÉBIL A '+signals[rank][0]+' · Q / TOCA LA SEÑAL' : '¡MANTÉN Y SUELTA PARA ATACAR!',x-320,56,{size:10,color:PAL.oro,align:'center'});
}

export function drawEnemies(ctx, enemies, camX, t) {
  for (const e of enemies) {
    if (!e.alive || !e.active) continue;
    const x = e.x - camX + e.w / 2;
    if (x < -60 || x > VIEW_W + 60) continue;
    const d = ENEMY[e.type];
    if(d.robot!=null) { drawMachine(ctx,e,d,x); continue; }
    const name = d.frames[Math.floor(e.anim * d.fps) % d.frames.length];
    const opts = { flip: e.facing > 0, rot: e.dying > 0 ? Math.PI : 0 };
    const feet = (e.type === 'S' ? -4 + 4*Math.sin(e.anim*9) : 0) + e.y + e.h + (d.feet ?? 1) + (d.vehicle ? Math.floor(e.anim * 8) % 2 : 0); // vehicles rattle
    if((d.vehicle||e.type==='T')&&!e.dying&&e.vx)
      roadDust(ctx,x,e.y+e.h,e.facing,e.w/2-5,e.x);
    sprite(ctx, name, x, feet, opts);
    if (e.flash > 0) spriteFlash(ctx, name, x, feet, opts);
  }
}

export function drawEnemyShots(ctx, shots, camX, t) {
  for (const s of shots) {
    const x = s.x - camX + s.w / 2;
    const y = s.y + s.h / 2;
    if (s.kind === 'coconut') {
      sprite(ctx, 'coconut', x, y + 7, { rot: s.spin });
    } else if (s.kind === 'bubble') {
      ctx.fillStyle = 'rgba(190,240,255,0.75)';
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(x - 3), Math.round(y - 4), 3, 3);
    } else if (s.kind === 'bottle') {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(s.spin);
      ctx.fillStyle = '#2f8f4e';
      ctx.fillRect(-3, -7, 7, 14);
      ctx.fillStyle = '#9ef0b8';
      ctx.fillRect(-2, -6, 2, 8);
      ctx.fillStyle = '#e8d070';
      ctx.fillRect(-1, -10, 3, 3);
      ctx.restore();
    } else if (s.kind === 'dollar') {
      ctx.fillStyle = 'rgba(156,255,58,0.35)';
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8ef03a';
      ctx.fillRect(Math.round(x - 5), Math.round(y - 5), 10, 10);
      ctx.fillStyle = '#e8ffd0';
      text(ctx, '$', x, y-4, {align:'center'});
    } else if (s.kind === 'wave') {
      const bx = Math.round(s.x - camX);
      const by = Math.round(s.y);
      ctx.fillStyle = '#e9f8ff';
      ctx.fillRect(bx, by + 6, s.w, s.h - 6);
      ctx.fillStyle = '#7fd8f0';
      ctx.fillRect(bx + 2, by + (Math.floor(t * 20) % 2 ? 0 : 3), s.w - 4, 8);
    }
  }
}

function energy(ctx, x, y, radius, phase) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  for (const [scale, color] of [[1.55,'#008fff55'],[1.12,'#146aff'],[.92,'#46edff'],[.65,'#fff']]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0,0,radius*scale,0,Math.PI*2);
    ctx.fill();
  }
  ctx.rotate(phase);
  ctx.fillStyle = '#d2ffff';
  for (let i=0;i<6;i++) {
    ctx.rotate(Math.PI/3);
    ctx.fillRect(radius+2,0,2+radius*.25,1.5);
  }
  ctx.restore();
}

export function drawPlayerShots(ctx, shots, camX) {
  for (const p of shots) {
    const x = p.x - camX + p.w / 2;
    const y = p.y + p.h;
    if(p.slot) {
      ctx.save();
      ctx.strokeStyle=signals[p.slot][1];ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(x,y-p.h/2,p.h*.62+2*Math.sin(p.spin),0,Math.PI*2);ctx.stroke();
      ctx.restore();
    }
    if (p.tier) {
      ctx.save();
      ctx.translate(x,y-p.h/2);
      ctx.rotate(Math.atan2(p.vy,p.vx));
      const length = p.tier===2 ? 56 : 29;
      for (let n=0;n<3;n++) {
        const r=p.h*(.42-n*.13);
        ctx.fillStyle=['#146affaa','#44ecff','#fff'][n];
        ctx.beginPath();
        ctx.moveTo(-length+n*8,0);
        ctx.lineTo(0,-r);ctx.lineTo(0,r);ctx.fill();
      }
      ctx.restore();
      energy(ctx,x,y-p.h/2,p.h/2,p.spin);
    }
    else if (p.kind === 'coco') sprite(ctx, 'coconut', x, y + 2, { rot: p.spin, scale: 1.3 });
    else sprite(ctx, 'mango_small', x, y, { rot: p.spin });
  }
}

export function playerFrame(p, t) {
  if (p.hurtTime > 0) return 'p_hurt';
  if (p.throwAnim > 0) return p.aimY < 0 ? 'p_throwup' : 'p_throw';
  if (p.crouch || !p.onGround) return 'p_jump';
  if (Math.abs(p.vx) > 20) return ['p_run1', 'p_run2', 'p_run3', 'p_run2'][Math.floor(t * 11) % 4];
  return 'p_idle';
}

// Leading hand offsets from the feet in each right-facing movement frame.
const chargeHand = {
  p_run1: [14, -25],
  p_run2: [10, -21],
  p_run3: [16, -26],
  p_jump: [11, -21],
};

// Layered pixel flames rise from the feet, behind every movement pose.
function drawChargeAura(ctx, x, feet, charge, t) {
  const full = charge === 1;
  const pulse = Math.sin(t * 10);
  const height = 15 + charge * 42 + (full ? 5 + pulse * 2 : 0);
  const width = 14 + charge * 10;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(feet));
  ctx.globalAlpha = .28 + charge * .65;
  const glow = ctx.createRadialGradient(0,-height/2,3,0,-height/2,width+15);
  glow.addColorStop(0,'#b4ffff');
  glow.addColorStop(.55,'#00ccff99');
  glow.addColorStop(1,'#1260ff00');
  ctx.fillStyle = glow;
  ctx.fillRect(-40,-height-10,80,height+14);

  for (let dx=-width; dx<=width; dx+=2) {
    const u = dx / width;
    const curve = Math.sqrt(Math.max(0,1-u*u));
    const flicker = Math.sin(dx*1.6+t*12) + Math.sin(dx*.67-t*9);
    const top = Math.round((height*(.3+.7*curve) + flicker*charge*5)/2)*2;
    const base = Math.round(14*(1-curve));
    const left = Math.round(dx);
    ctx.fillStyle='#1857f0aa';
    ctx.fillRect(left,-top,2,top-base);
    ctx.fillStyle=charge>=.4 ? '#2feaffce' : '#1fa9ffac';
    ctx.fillRect(left,-top+4,2,Math.max(0,top-base-5));
    if (full) {
      ctx.fillStyle='#edffff';
      ctx.fillRect(left,-top+5,2,3);
    }
  }
  for(let i=0;i<Math.floor(5+charge*12);i++) {
    const rise=(t*1.35+i*.618)%1;
    const offset=(i%2?1:-1)*(width+3+Math.sin(i*7+t*5)*4)*(1-rise*.34);
    ctx.fillStyle=full || i%3===0 ? '#ffffff' : '#40ecff';
    ctx.fillRect(Math.round(offset),-Math.round(rise*(height+10)),2,full?4:2);
  }
  ctx.restore();
}

export function drawPlayer(ctx, p, camX, t, platano = 0) {
  if(p.shield>0) {
    ctx.save();
    ctx.translate(p.x+9-camX,p.y+p.h/2);
    ctx.rotate(3*t);
    ctx.globalAlpha=Math.min(1,p.shield*3);
    ctx.strokeStyle=signals[5][1];ctx.lineWidth=2;
    ctx.fillStyle='#8e7bfc44';
    ctx.beginPath();ctx.arc(0,0,35,0,Math.PI*2);ctx.fill();ctx.stroke();
    for(let i=0;i<4;i++) {energy(ctx,35,0,4,t);ctx.rotate(Math.PI/2);}
    ctx.restore();
  }
  if (p.gone) return;
  if (!p.dead && p.charge>0) drawChargeAura(ctx,p.x+p.w/2-camX,p.y+p.h,p.charge,t);
  const motion=image('motion');
  if (motion && !p.dead && !p.hurtTime && (p.dash>0 || p.wall)) {
    ctx.save();
    ctx.translate(Math.round(p.x+9-camX),Math.round(p.y+p.h));
    ctx.scale(p.wall || p.facing,1);
    if(p.wall) {
      ctx.drawImage(motion,770,330,450,590,-24,-44,34,44);
    } else {
      for(let i=3;i>=0;i--) {
        ctx.globalAlpha=i ? .48-i*.1 : 1;
        ctx.drawImage(motion,30,375,595,545,-21-i*11,-38,42,38);
      }
    }
    if(p.charge>.1) energy(ctx,-13,-19,2+6*p.charge,t*7);
    ctx.restore();
    return;
  }
  const charging = p.charge >= .1;
  const firing = p.blast && p.throwAnim > 0 && !charging;
  const poses = image('charge');
  if (poses && !p.dead && !p.hurtTime && (charging || firing)) {
    ctx.save();
    ctx.translate(Math.round(p.x+p.w/2-camX),Math.round(p.y+p.h));
    ctx.scale(p.facing,1);
    if (platano > 0) {
      ctx.fillStyle = '#ffdc5266';
      ctx.beginPath();
      ctx.ellipse(0,-21,23+Math.sin(t*16)*2,28,0,0,Math.PI*2);
      ctx.fill();
    }
    const frame = playerFrame(p, t);
    const hand = charging && chargeHand[frame];
    if (hand) {
      sprite(ctx, frame, 0, 1);
    } else {
      ctx.drawImage(poses,charging ? 0 : 626,300,586,680,-19,-44,38,44);
    }
    if (charging) {
      const radius = 2+7*p.charge+Math.sin(t*19)*.65;
      ctx.save();
      ctx.translate(...(hand || [-11, -21]));
      energy(ctx,0,0,radius,t*7);
      for(let i=0;i<7;i++) {
        const a=i*2.4+t*3;
        const d=radius+20*(1-((t*2+i/7)%1));
        ctx.fillStyle=i%2 ? PAL.blanco : '#49edff';
        ctx.fillRect(Math.round(Math.cos(a)*d),Math.round(Math.sin(a)*d),2,2);
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }
  if (platano > 0 && !p.dead) {
    // plátano power: golden aura, blinking faster in its last two seconds
    const x = p.x - camX + p.w / 2;
    const blink = platano < 2 ? Math.floor(t * 12) % 2 : 0;
    if (!blink) {
      ctx.fillStyle = `rgba(255,210,63,${0.3 + Math.sin(t * 14) * 0.15})`;
      ctx.beginPath();
      ctx.ellipse(x, p.y + p.h / 2, 22, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const name = playerFrame(p, t);
    sprite(ctx, name, x, p.y + p.h + 1, { flip: p.facing < 0 });
    if (Math.floor(t * 10) % 2 === 0) spriteFlash(ctx, name, x, p.y + p.h + 1, { flip: p.facing < 0 });
    return;
  }
  if (p.invul > 0 && !p.dead && Math.floor(p.invul * 18) % 2 === 0) return;
  const name = p.dead ? 'p_hurt' : playerFrame(p, t);
  const x = p.x - camX + p.w / 2;
  sprite(ctx, name, x, p.y + p.h + 1, { flip: p.facing < 0, rot: p.dead ? Math.min(Math.PI, p.deadTime * 6) : 0 });
  if (p.power && !p.dead) {
    // a tiny power badge above the cap
    sprite(ctx, p.power === 'R' ? 'pw_r' : 'pw_c', x, p.y - 6, { scale: 0.5 });
  }
}

export function drawFx(ctx, camX) {
  for (const p of fx.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / (p.max * 0.5)));
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x - camX), Math.round(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;
  // bubbles that would overlap get stacked upward instead
  const placed = [];
  for (const b of fx.bubbles) placed.push(drawBubble(ctx, b, camX, placed));
  for (const p of fx.popups) {
    const y = p.y - (0.9 - p.life) * 36;
    text(ctx, p.text, p.x - camX, y, { size: 8, color: p.color, align: 'center' });
  }
}

function drawBubble(ctx, b, camX, placed) {
  ctx.font = `8px ${FONT}`;
  const plain = b.text.replace(/[ÁÉÍÓÚ]/g, (c) => PLAIN[c]);
  const w = Math.ceil(ctx.measureText(plain).width) + 12;
  const h = 18;
  let x = Math.round(b.x - camX - w / 2);
  x = Math.max(4, Math.min(VIEW_W - w - 4, x));
  let y = Math.round(b.y - h - 8);
  for (let tries = 0; tries < 6; tries++) {
    const hit = placed.find((r) => x < r.x + r.w + 4 && x + w + 4 > r.x && y < r.y + r.h + 4 && y + h + 4 > r.y);
    if (!hit) break;
    y = hit.y - h - 8;
  }
  ctx.globalAlpha = Math.min(1, b.life * 4);
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = PAL.blanco;
  ctx.fillRect(x, y, w, h);
  // tail
  const tx = Math.round(Math.max(x + 6, Math.min(x + w - 10, b.x - camX - 3)));
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(tx - 1, y + h, 8, 6);
  ctx.fillStyle = PAL.blanco;
  ctx.fillRect(tx, y + h, 6, 4);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PAL.ink;
  ctx.fillText(plain, x + 6, y + 5);
  ctx.globalAlpha = 1;
  return { x, y, w, h };
}

// ---------- HUD ----------
export function drawHUD(ctx, game, level) {
  // top strip for legibility over busy art
  ctx.fillStyle = 'rgba(20,9,26,0.45)';
  ctx.fillRect(0, 0, VIEW_W, 34);
  ctx.fillStyle = PAL.azul;
  ctx.fillRect(0, 34, VIEW_W, 2);
  ctx.fillStyle = PAL.rojo;
  ctx.fillRect(0, 36, VIEW_W, 1);

  text(ctx, String(game.score).padStart(7, '0'), 10, 7, { size: 10, color: PAL.blanco });
  sprite(ctx, 'mango', 16, 32, { scale: 0.6 });
  text(ctx, `×${game.mangos}`, 24, 21, { size: 8, color: PAL.oro });
  if (game.power) {
    sprite(ctx, game.power === 'R' ? 'pw_r' : 'pw_c', 86, 32, { scale: 0.7 });
    text(ctx, game.power === 'R' ? 'RÁFAGA' : 'COCO', 98, 21, { size: 8, color: PAL.oro });
  }

  if(game.rank) {
    const [name,color]=signals[game.slot];
    text(ctx,'Q '+name+' '+game.energy,91,7,{size:9,color});
  }
  text(ctx, level.def.name, VIEW_W / 2, 7, { size: 10, color: PAL.oro, align: 'center' });
  text(ctx, `${level.date}  ${game.levelIndex + 1}/6`, VIEW_W / 2, 21, { size: 8, color: PAL.blanco, align: 'center' });

  if (game.platano > 0) {
    // plátano power timer under the score strip
    const w = 120;
    const x = VIEW_W / 2 - w / 2;
    sprite(ctx, 'platano', x - 16, 58, { scale: 0.7 });
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(x - 1, 44, w + 2, 9);
    ctx.fillStyle = PAL.oro;
    ctx.fillRect(x, 45, Math.round((w * game.platano) / 8), 7);
    text(ctx, '¡PLÁTANO POWER!', VIEW_W / 2, 56, { size: 8, color: PAL.oro, align: 'center' });
  }

  // Keep the health meter clear of the life counter at all upgrade tiers.
  for (let i = 0; i < game.maxHealth; i++) {
    sprite(ctx, 'mangu', VIEW_W - 18 - i * 26, 22, { scale: 0.75, alpha: i < game.health ? 1 : 0.25 });
  }
  sprite(ctx, 'p_idle', VIEW_W - 124, 31, { scale: 0.55 });
  text(ctx, `×${game.lives}`, VIEW_W - 114, 18, { size: 8, color: PAL.blanco });


}

// ---------- screens ----------
export function dim(ctx, a = 0.55) {
  ctx.fillStyle = `rgba(20,9,26,${a})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function drawLines(ctx, lines, cy = VIEW_H / 2) {
  const gap = 10;
  const total = lines.reduce((s, l) => s + l.size + gap, -gap);
  let y = cy - total / 2;
  for (const l of lines) {
    if (l.text) text(ctx, l.text, VIEW_W / 2, y, { size: l.size, color: l.color || PAL.blanco, align: 'center' });
    y += l.size + gap;
  }
}

export function drawTitle(ctx, t, { best, touch, musicOn, focused = true }) {
  drawBackdrop(ctx, 'batey', 0);
  drawHeroIntro(ctx, 133, 307, 164);
  const rival=image('rival'+(Math.floor(t/3)+5)%6);
  if(rival) ctx.drawImage(rival,399,139+Math.sin(t*3)*4,168,168);
  text(ctx, 'VS', 320, 210 + Math.round(Math.sin(t*3)*2), {size:24, color:PAL.oro, align:'center', outline:PAL.ink});
  const g = ctx.createLinearGradient(0, 0, 0, 150);
  g.addColorStop(0, 'rgba(20,9,26,0.85)');
  g.addColorStop(1, 'rgba(20,9,26,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 150);

  // flag bunting
  const colors = [PAL.azul, PAL.blanco, PAL.rojo, PAL.blanco];
  for (let i = 0; i < 22; i++) {
    const sway = Math.round(Math.sin(t * 2 + i * 0.6) * 1.5);
    ctx.fillStyle = colors[i % 4];
    ctx.beginPath();
    ctx.moveTo(i * 30, 0);
    ctx.lineTo(i * 30 + 28, 0);
    ctx.lineTo(i * 30 + 14 + sway, 16);
    ctx.fill();
  }

  const bounce = Math.round(Math.sin(t * 3) * 2);
  text(ctx, 'QUISQUEYA', VIEW_W / 2, 30 + bounce, { size: 40, color: PAL.oro, align: 'center', outline: PAL.azul });
  text(ctx, 'EN EL AIRE', VIEW_W / 2, 76 + bounce, { size: 40, color: PAL.rojo, align: 'center', outline: PAL.blanco });
  text(ctx, 'DE LOS TAÍNOS A 2026  ·  18 MOMENTOS DE LA ISLA', VIEW_W / 2, 126, { size: 8, color: PAL.blanco, align: 'center' });

  ctx.fillStyle = 'rgba(20,9,26,0.72)';
  ctx.fillRect(0, VIEW_H - 74, VIEW_W, 74);
  {
    const prompt = touch ? 'TOCA PARA JUGAR' : focused ? 'PRESIONA ENTER' : 'HAZ CLIC PARA JUGAR';
    text(ctx, prompt, VIEW_W / 2, VIEW_H - 64, { size: 12, color: PAL.oro, align: 'center' });
  }
  text(
    ctx,
    touch ? 'CRUCETA MOVER Y APUNTAR · A SALTAR · B CARGAR · C IMPULSO' : 'FLECHAS MOVER · Z SALTAR · X CARGAR · C IMPULSO · P PAUSA',
    VIEW_W / 2,
    VIEW_H - 40,
    { size: 8, align: 'center' }
  );
  text(ctx, `RÉCORD ${String(best).padStart(7, '0')}`, 12, VIEW_H - 18, { size: 8, color: PAL.oro });
  text(ctx, `MÚSICA ${musicOn ? 'SÍ' : 'NO'} (M)`, VIEW_W - 12, VIEW_H - 18, { size: 8, align: 'right' });
}

import { warnings } from './bosses.js';

export function drawSector(ctx,sector,cam,t) {
  const gate=sector.gate-cam;
  for(const c of sector.cores) {
    if(!c.hp) continue;
    const x=Math.round(c.x+16-cam),y=Math.round(c.y+17);
    ctx.save();
    ctx.translate(x,y);
    const accent=c.flash?'#fff':c.pulse && c.timer<.5?'#ff4755':c.armored?PAL.oro:'#6affef';
    ctx.fillStyle=PAL.ink;
    ctx.fillRect(-18,-14,36,28);ctx.fillRect(-14,-18,28,36);
    ctx.fillStyle=accent;
    for(let j=0;j<4;j++) {
      ctx.fillRect(-16,-12,4,24);
      ctx.fillRect(-13,-16,8,4);
      ctx.rotate(Math.PI/2);
    }
    energy(ctx,0,0,7+Math.sin(t*7),t*3);
    if(c.armored) {
      ctx.fillStyle=PAL.oro;
      ctx.fillRect(-10,-4,20,12);
      ctx.strokeStyle=PAL.oro;ctx.lineWidth=3;
      ctx.strokeRect(-5,-11,10,9);
      ctx.fillStyle=PAL.ink;ctx.fillRect(-2,-1,4,6);
    }
    for(let j=0;j<c.hp;j++) {
      ctx.fillStyle=accent;ctx.fillRect(-10+7*j,-25,5,3);
    }
    ctx.restore();
  }
  ctx.fillStyle='#170d27df';ctx.fillRect(gate,39,13,281);
  for(let y=40;y<320;y+=10) {
    ctx.fillStyle=Math.sin(y*.07+t*7)>0?'#ff315d':'#ff9d53';
    ctx.fillRect(gate+2,y,9,8);
  }
}
export function sectorHUD(ctx,s,cam,touch) {
  const remaining=s.cores.filter(c=>c.hp);
  const nearest=remaining.sort((a,b)=>Math.abs(a.x-cam-320)-Math.abs(b.x-cam-320))[0];
  if(!nearest) return;
  const dir=nearest.x<cam?'< ':nearest.x>cam+608?'> ':'';
  const hint=s.index===2?'IMPULSO CONTRA EL NÚCLEO PARA REBOTAR':nearest.armored?'CARGA AL MÁXIMO O IMPULSO':nearest.pulse?'ESQUIVA Y DESTRUYE LOS NÚCLEOS':touch?'MANTÉN B Y SUELTA · C IMPULSO':'MANTÉN X Y SUELTA · C IMPULSO';
  ctx.fillStyle='#07162bed';ctx.fillRect(99,43,442,34);
  text(ctx,s.name.toUpperCase()+'   '+dir+(s.cores.length-remaining.length)+'/'+s.cores.length,320,48,{align:'center',color:PAL.oro,size:10});
  text(ctx,hint,320,64,{align:'center',size:8});
}
export function drawRival(ctx,b,cam) {
  const art=image('rival'+b.index);
  const x=Math.round(b.x-cam+29),y=Math.round(b.y+b.h);
  const wind=b.state==='warn';
  ctx.save();
  ctx.fillStyle='#08091977';ctx.beginPath();ctx.ellipse(x,318,34,6,0,0,Math.PI*2);ctx.fill();
  if(wind && b.attack==='lluvia') {
    for(let j=-2;j<=2;j++) {
      ctx.fillStyle='#ff345577';ctx.fillRect(b.target-cam+j*96-7,84,14,236);
    }
  }
  if(wind && b.attack==='carga') {
    ctx.fillStyle='#ff34557a';ctx.fillRect(b.left+55-cam,293,518,16);
  }
  ctx.translate(x,y);ctx.scale(-b.facing,1);
  if(b.state==='move') ctx.rotate(b.attack==='salto'?-.13:-.22);
  if(b.state==='stun') ctx.rotate(.21);
  if(b.flash>0) ctx.filter='brightness(225%)';
  const h=wind?104:113+Math.round(Math.sin(b.time*5)*2);
  if(art) ctx.drawImage(art,-56,-h+4,112,h);
  if(b.armor) {
    ctx.strokeStyle=PAL.oro;ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(0,-49,48,59,0,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
  if(wind) text(ctx,warnings[b.attack],x,y-121,{align:'center',color:PAL.oro,size:10});
}
export function rivalHUD(ctx,b,def,rush) {
  ctx.fillStyle='#080d24ec';ctx.fillRect(112,43,416,40);
  text(ctx,(rush?'MARATÓN '+(b.index+1)+'/6  ':'')+def.bossName+' · FASE '+b.phase,320,48,{align:'center',size:10,color:PAL.oro});
  for(let i=0;i<b.max;i++) {
    ctx.fillStyle=i<b.hp?(b.phase===1?'#ff3860':'#ff9b25'):'#393453';
    ctx.fillRect(124+i*392/b.max,61,392/b.max-2,7);
  }
  text(ctx,b.armor?'ROMPE EL ESCUDO CON CARGA MÁXIMA':b.index?'DÉBIL A '+signals[b.index][0]:'¡CARGA Y SUELTA!',320,72,{align:'center',size:8,color:PAL.marClaro});
}
