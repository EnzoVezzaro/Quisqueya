import { readDiscs, saveDiscs, countDiscs, receiver, activate } from './discos.js';
import { signals, capacity, damage, spread, steer } from './arsenal.js';
import { tune, loadTuning } from './tuning.js';
import { progress, complete, prizes, drawStations, stationAt } from './campaign.js';
import { timeline } from './cronologia.js';
import { newSector, moveCores, strikeCore, raiseBridge, span } from './episodios.js';
import { drawRadio } from './radio.js';
let radio, sector, sectorWon=false;
import '@fontsource/press-start-2p/400.css';
import { TILE, VIEW_W, VIEW_H, LEVELS, parseLevel } from './levels.js';
import { GRAVITY, MAX_FALL, setWorld, moveBody, touchesWater, pointSolid, overlaps, onOneWay } from './world.js';
import { spawnEnemy, makeShot, updateEnemies, damageEnemy, knockOut, updateShots, ENEMY, startPatana, updatePatana } from './enemies.js';
import { meetFriends, makeDog, updateDog } from './friends.js';
import { newFight, updateFight, hitRival } from './bosses.js';
import { fx, resetFx, burst, dust, popup, say, shake, hitStop, updateFx, shakeOffset } from './fx.js';
import { loadAssets } from './assets.js';
import { sfx, playSong, toggleMusic, isMusicOn } from './audio.js';
import { held, pressed, endFrame, bindTouchPad, bindCanvasTap, isTouch, hasKeyboardFocus } from './input.js';
import * as R from './render.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
bindTouchPad(document.getElementById('pad'));
bindCanvasTap(canvas);
if (isTouch) document.body.classList.add('touch');
document.getElementById('pause-btn').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  pressed.add('pause');
});

// ---------- tuning ----------

const ACCEL = 3100;
const FRICTION = 3250;

const JUMP_CUT = -220;
const STOMP_BOUNCE = -330;
const STOMP_BOUNCE_HELD = -520;
const INVUL_TIME = 1.6;
const MAX_HEALTH = 3;
const MANGOS_PER_LIFE = 50;
const WEAPONS = {
  base: { cooldown: 0.2, speed: 440, dmg: 1 },
  R: { cooldown: 0.26, speed: 440, dmg: 1 },
  C: { cooldown: 0.34, speed: 360, dmg: 3 },
};
const BEST_KEY = 'culebra.best';
const PLATANO_TIME = 8;
const PLATANO_SPEED = 1.3;

// ---------- state ----------
const game = {
  state: 'loading', // loading | title | intro | play | paused | dying | cleared | over | win
  levelIndex: 0,
  score: 0,
  lives: 3,
  mangos: 0,
  mangoLifeCounter: 0,
  health: MAX_HEALTH,
  maxHealth: MAX_HEALTH,
  power: null,
  platano: 0, // seconds of plátano power left
  timer: 0,
  clock: 0,
  best: readBest(),
  newBest: false,
  checkpointHit: false,
  bonus: 0,
};

let discs=readDiscs(), boxRadio;
function energyLimit() { return capacity+countDiscs(discs)*2; }
let done=progress(), selected=0, tapped=-1;
const resumeKey='radioBarrio.historia.v1';
function resumeChapter() {
  try {
    const cursor=Number(localStorage.getItem(resumeKey));
    if(Number.isInteger(cursor) && cursor>=0 && cursor<=done && cursor<LEVELS.length) return cursor;
  } catch { /* Fall back to the current session. */ }
  return selected;
}
const testRun = new URLSearchParams(location.search).has('stage');
canvas.addEventListener('pointerdown', e=>{
  const box=canvas.getBoundingClientRect();
  const x=(e.clientX-box.left)*VIEW_W/box.width, y=(e.clientY-box.top)*VIEW_H/box.height;
  if(game.state==='play' && x<225 && y<42) pressed.add('next');
  if(game.state!=='stations') return;
  if(y>=340 && x>=330) pressed.add('rush');
  tapped=stationAt(x,y);
});
let level = null;
let player = null;
let enemies = [];
let shots = []; // hostile projectiles
let mangoShots = [];
let boss = null;
let retryFight=false;
let guardian;
let arena = null;
let goal = null;
let camX = 0;
let dog = null; // Firulay, once he joins
let patana = null;

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  if (testRun || game.score <= game.best) return;
  game.best = game.score;
  game.newBest = true;
  try {
    localStorage.setItem(BEST_KEY, String(game.best));
  } catch {
    /* storage unavailable: the record lasts for this session only */
  }
}

function newPlayer(x, y) {
  return {
    x, y, w: 18, h: 40, shield:0,
    vx: 0, vy: 0, dash:0, airDashes:0, dashCd:0, wall:0, wallGrace:0, kick:0, look:0, charge:0,
    onGround: false, dropThrough: false,
    facing: 1, aimX: 1, aimY: 0, crouch: false,
    invul: 0, hurtTime: 0, throwCd: 0, throwAnim: 0,
    coyote: 0, jumpBuf: 0, combo: 0,
    dead: false, deadTime: 0, gone: false,
  };
}

function loadLevel(index, fromCheckpoint) {
  const def = LEVELS[index];
  level = parseLevel(def);
  setPeriod(fromCheckpoint?1:0);
  sector=newSector(index,level.checkpoint);
  if(fromCheckpoint && sectorWon) {
    sector.cleared=true;
    for(const c of sector.cores) { c.hp=0; raiseBridge(level,c); }
  }
  game.energy=energyLimit();
  boxRadio=receiver(index);
  if(discs & (1<<index)) {
    activate(level,boxRadio);
    boxRadio=null;
  }
  setWorld(level);
  enemies = level.spawns.map(spawnEnemy);
  guardian=enemies.find(e=>e.type==='Y');
  guardian.hp=guardian.maxHp=7+index*2;
  guardian.rank=index;
  for (const enemy of enemies) enemy.vx *= .8 + index * .095;
  shots = [];
  mangoShots = [];
  boss = null;
  arena = null;
  goal = null;
  dog = null;
  patana = null;
  game.platano = 0;
  resetFx();
  let start = level.player;
  if (fromCheckpoint && level.checkpoint) {
    level.checkpoint.on = true;
    start = { x: level.checkpoint.x + 52, y: level.checkpoint.y + level.checkpoint.h - 40 };
    // the patana ahead of the compadre stays ready; the ones behind are done
    level.patanas.forEach((t) => (t.fired = t.triggerX < start.x));
    // enemies behind the checkpoint stay defeated
    enemies = enemies.filter((e) => e.x > start.x + 64);
  }
  player = newPlayer(start.x, start.y);
  game.health = game.maxHealth;
  camX = clampCam(player.x - VIEW_W / 3);
}

function startGame() {
  Object.assign(game, { score: 0, lives: 3, mangos: 0, mangoLifeCounter: 0, power: null, levelIndex: 0, newBest: false, checkpointHit: false });
  beginLevel(selected);
  sfx.select();
}

function beginLevel(index) {
  game.levelIndex = index;
  game.rank=Math.max(done,index);
  game.slot=0;
  game.maxHealth = MAX_HEALTH + Number(game.rank>=2);
  retryFight=false;
  sectorWon=false;
  game.checkpointHit = false;
  loadLevel(index, false);
  radio = {index,stop:0,time:0};
  game.state = 'radio';
  game.timer = 2.4;
  playSong(LEVELS[index].theme);
}

function clampCam(x) {
  const maxCam = Math.max(0, level.cols * TILE - VIEW_W);
  return Math.min(Math.max(0, x), maxCam);
}

function approach(v, target, amount) {
  return v < target ? Math.min(v + amount, target) : Math.max(v - amount, target);
}

// ---------- player ----------
function updatePlayer(dt) {
  const p = player;
  const locked = p.hurtTime > 0;
  const left = !locked && held.has('left');
  const right = !locked && held.has('right');
  const up = held.has('up');
  const down = held.has('down');
  const dir = (right ? 1 : 0) - (left ? 1 : 0);

  p.hurtTime = Math.max(0, p.hurtTime - dt);
  p.invul = Math.max(0, p.invul - dt);
  p.throwAnim = Math.max(0, p.throwAnim - dt);

  // crouching on the ground: smaller target, aim low, no walking
  const wantCrouch = down && p.onGround && !locked;
  if (wantCrouch !== p.crouch) {
    const newH = wantCrouch ? 26 : 40;
    p.y += p.h - newH;
    p.h = newH;
    p.crouch = wantCrouch;
  }

  p.kick=Math.max(0,p.kick-dt);
  p.dashCd=Math.max(0,p.dashCd-dt);
  const side=p.x+(dir>0?p.w+1:-1);
  p.wall=!p.onGround && dir && !p.kick && p.vy>=0 && side>0 && side<level.cols*TILE &&
    (pointSolid(side,p.y+9)||pointSolid(side,p.y+p.h-6)) ? dir : 0;
  if(p.wall) {
    p.lastWall=p.wall;
    p.wallGrace=.09;
  } else p.wallGrace=p.onGround ? 0 : Math.max(0,p.wallGrace-dt);
  if (dir && !p.kick && p.dash<=0) p.facing = p.wall ? -dir : dir;
  const target = p.crouch ? 0 : dir * tune.run * (game.platano > 0 ? PLATANO_SPEED : 1);
  if (!locked && !p.kick) p.vx = approach(p.vx,target,(dir ? ACCEL : FRICTION)*dt);

  // 8-way aim: up (+ diagonal while moving), down only in the air
  p.aimY = up ? -1 : down && !p.onGround ? 1 : 0;
  p.aimX = p.aimY !== 0 && dir === 0 ? 0 : p.facing;

  // jump with coyote time and a jump buffer; ↓ + jump drops through a platform
  p.coyote = p.onGround ? 0.1 : p.coyote - dt;
  p.jumpBuf = pressed.has('jump') ? 0.12 : p.jumpBuf - dt;
  if (p.jumpBuf > 0 && down && p.onGround && onOneWay(p)) {
    p.dropThrough = true;
    p.jumpBuf = 0;
    p.y += 2;
  } else if(p.jumpBuf>0 && p.wallGrace>0 && !locked) {
    p.wallGrace=0;
    p.facing=-p.lastWall;
    p.vx=p.facing*225; p.vy=-tune.jump; p.kick=.125;
    p.jumpBuf=0; p.coyote=0; p.dash=0; p.airDashes=0; p.wall=0;
    dust(side,p.y+p.h,7); sfx.jump();
  } else if (p.jumpBuf > 0 && p.coyote > 0 && !locked) {
    if (p.crouch) {
      p.y -= 14;
      p.h = 40;
      p.crouch = false;
    }
    if (p.dash>0) {
      p.vx=p.facing*tune.dash*.8;
      p.kick=.12;
    }
    p.dash=0;
    p.vy = -tune.jump;
    p.coyote = 0;
    p.jumpBuf = 0;
    sfx.jump();
  }
  p.boost=Math.max(0,(p.boost||0)-dt);
  if (!p.boost && !held.has('jump') && p.vy < JUMP_CUT) p.vy = JUMP_CUT;

  if(p.onGround) p.airDashes=0;
  const airDash=!p.onGround && p.airDashes<(game.rank>=4?2:1);
  const request=pressed.has('dash') || (airDash && pressed.has('jump') && p.jumpBuf>0);
  if(request && !(p.onGround && p.vy<0) && !locked && !p.kick && !p.wall && !p.dashCd && (p.onGround || airDash)) {
    if(!p.onGround) p.airDashes++;
    p.dash=.15; p.dashCd=.29; p.jumpBuf=0;
    dust(p.x+9,p.y+p.h,6); sfx.dash();
  }
  if(p.dash>0 && !locked) {
    p.dash=Math.max(0,p.dash-dt); p.vx=p.facing*tune.dash;
    p.vy=p.onGround ? GRAVITY*dt : 0;
  } else {
    p.vy=Math.min(p.vy+GRAVITY*dt,p.wall?tune.slide:MAX_FALL);
    if(p.wall && Math.random()<dt*12) dust(side,p.y+p.h,1);
  }
  const wasAir = !p.onGround;
  if (moveBody(p, p.vx * dt, 0).hitX) { p.vx=0; p.dash=0; }
  moveBody(p, 0, p.vy * dt);
  if (p.dropThrough && !p.onGround && p.vy > 120) p.dropThrough = false;
  if (p.onGround) {
    p.wall=0;
    p.dropThrough = false;
    p.combo = 0;
    if (wasAir && p.vy >= 0) dust(p.x + p.w / 2, p.y + p.h, 3);
  }

  // keep the player inside a locked boss arena
  if(guardian.engaged && guardian.alive && !guardian.dying) {
    p.x=Math.max(level.arenaStart-19*TILE,Math.min(p.x,level.arenaStart-p.w));
  }
  if(inSector()) p.x=Math.min(p.x,sector.gate-p.w);
  if (arena) p.x = Math.min(Math.max(p.x, arena.left + 2), arena.right - p.w - 2);

  // A tap and a long hold both fire on release, never on a timer.
  p.throwCd = Math.max(0, p.throwCd - dt);
  if (held.has('throw')) {
    const before = p.charge;
    p.charge = Math.min(1, before + dt / (tune.charge * (game.rank>=1 ? .8 : 1)));
    if (before < .4 && p.charge >= .4) sfx.charge();
    if (before < 1 && p.charge === 1) sfx.power();
  } else if (p.charge || pressed.has('throw')) {
    p.pendingShot = p.charge === 1 ? 2 : p.charge >= .4 ? 1 : 0;
    p.charge = 0;
  }
  if (p.pendingShot != null && !p.throwCd && !locked) {
    throwMango(p.pendingShot);
    p.pendingShot = null;
  }
}

function cancelCharge() {
  player.charge = 0;
  player.pendingShot = null;
}

function throwMango(tier) {
  const charged = tier === 2;
  const p = player;
  const cost=tier+1;
  if(game.slot && game.energy<cost) {
    game.slot=0;
    popup(p.x,p.y-12,'¡BUSCA MANGOS!',R.PAL.oro);
  }
  const slot=game.slot;
  if(slot) game.energy-=cost;
  if(slot===5) {
    if(charged) p.shield=2.4;
    const radius=96+tier*66;
    shots=shots.filter(s=>Math.hypot(s.x-p.x,s.y-p.y)>radius);
    for(let i=0;i<24;i++) {
      const a=i*Math.PI/12;
      burst(p.x+9+Math.cos(a)*radius,p.y+20+Math.sin(a)*radius,[signals[5][1]],2,60);
    }
  }
  const kind = game.power === 'C' ? 'C' : game.power === 'R' ? 'R' : 'base';
  const w = WEAPONS[kind];
  p.throwCd = w.cooldown;
  p.throwAnim = charged ? .23 : .16;
  p.blast = tier > 0;
  const speed = w.speed + tier * 90;
  const len = Math.hypot(p.aimX, p.aimY) || 1;
  const ax = p.aimX / len;
  const ay = p.aimY / len;
  const ox = p.x + p.w / 2 + ax * 14;
  const oy = p.y + (p.crouch ? 16 : 25) + ay * 16;
  const angles = charged && game.rank>=5 ? (kind==='R' ? [-.28,-.06,.06,.28] : [-.045,.045]) : kind === 'R' ? [-0.26, 0, 0.26] : [0];
  const base = Math.atan2(ay, ax);
  for (const da of spread(slot,tier,angles)) {
    const a = base + da;
    const size = charged ? 30 : tier ? 21 : kind === 'C' ? 18 : 14; // generous hitbox: short crabs must be hittable
    mangoShots.push({
      slot, speed, kind: kind === 'C' ? 'coco' : 'mango',
      x: ox - size / 2,
      y: oy - size / 2,
      w: size,
      h: size,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      tier, dmg: w.dmg + (charged ? 3 : tier),
      pierce: slot===2 || slot===3 || charged || kind === 'C',
      hit: new Set(),
      life: slot===2 ? 1.5 : .9,
      spin: 0,
    });
  }
  if (tier) {
    sfx.blast(charged);
    burst(ox, oy, ['#fff','#43eaff','#257dff'], charged ? 14 : 6, 130, { life: .18 });
    if (charged) shake(.09, 2);
  } else if (kind === 'C') sfx.coco();
  else sfx.throw();
}

const GOD_MODE = new URLSearchParams(location.search).has('god'); // testing aid only

function hurtPlayer(fromX) {
  const p = player;
  if (p.invul > 0 || p.dead || GOD_MODE || game.platano > 0) return;
  game.health--;
  p.invul = INVUL_TIME;
  p.dash=0; p.kick=0; p.wall=0;
  p.hurtTime = 0.22;
  p.vy = -280;
  p.vx = fromX < p.x + p.w / 2 ? 190 : -190;
  shake(0.25, 4);
  burst(p.x + p.w / 2, p.y + 14, [R.PAL.rojo, R.PAL.blanco], 8, 140);
  sfx.hit();
  if (game.health <= 0) killPlayer(false);
}

function killPlayer(fell) {
  const p = player;
  if (p.dead) return;
  if(rush) { finishFight('lost'); return; }
  if(boss) retryFight=true;
  cancelCharge();
  p.dead = true;
  p.deadTime = 0;
  p.vx = 0;
  p.vy = fell ? 0 : -420;
  p.gone = fell;
  if (fell) burst(p.x + p.w / 2, p.y + p.h - 6, [R.PAL.marClaro, R.PAL.blanco, R.PAL.mar], 16, 220);
  game.lives--;
  game.power = null;
  game.platano = 0;
  game.state = 'dying';
  game.timer = 2.2;
  shake(0.4, 5);
  sfx.die();
}

// ---------- combat ----------
function inSector() {
  return level.checkpoint.on && !sector.cleared && !arena;
}

function coreHit(c,attack) {
  if(!strikeCore(sector,c,attack)) { sfx.tick(); return; }
  raiseBridge(level,c);
  R.invalidateTerrain(level);
  burst(c.x+16,c.y+16,[R.PAL.oro,R.PAL.marClaro,'#fff'],24,165);
  shake(.12,3);
  award(250,c.x,c.y);
  popup(c.x+16,c.y-28,c.label,R.PAL.marClaro);
  if(c.pulse) shots=[];
  if(sector.index===2 && player.dash>0) {
    player.dash=0;
    player.airDashes=0;
    player.vy=-tune.jump;
    player.boost=.25;
    sfx.jump();
  }
  sfx.power();
  if(sector.cleared) {
    sectorWon=true;
    shots=[];
    game.health=game.maxHealth;
    game.power='R';
    game.energy=energyLimit();
    player.invul=2;
    popup(player.x,player.y-22,'¡PASO LIBRE! + RÁFAGA',R.PAL.oro);
  }
}

function rivalHit(attack) {
  if(!boss || boss.flash>0 || !boss.hp) return;
  const message=hitRival(boss,attack);
  if(message) popup(boss.x+29,boss.y-24,message,R.PAL.oro);
  if(message==='FASE 2') shots=[];
  burst(boss.x+29,boss.y+42,[R.PAL.oro,'#fff'],9,120);
  if(!boss.hp) { shots=[]; shake(.3,5); sfx.clear(); }
  else sfx.bossHit();
}

function updateMangoShots(dt) {
  for (const s of mangoShots) {
    s.life -= dt;
    steer(s,dt,player,boss?[boss]:enemies);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.spin += dt * 16;
    if(boss && !s.hit.has(boss) && overlaps(s,boss)) {
      s.hit.add(boss);
      rivalHit(s);
      s.life=0;
      continue;
    }
    if(inSector()) {
      for(const c of sector.cores) {
        if(!c.hp || s.hit.has(c) || !overlaps(c,s)) continue;
        s.hit.add(c);
        coreHit(c,s);
        if(!s.pierce) { s.life=0; break; }
      }
      if(s.life<=0) continue;
    }
    if(boxRadio && !boxRadio.live && overlaps(s,boxRadio)) {
      if(s.tier===2) {
        activate(level,boxRadio);
        R.invalidateTerrain(level);
        sfx.power();
        burst(boxRadio.x,boxRadio.y,[R.PAL.oro,R.PAL.marClaro],16,120);
      } else popup(boxRadio.x,boxRadio.y-26,'¡CARGA AL MÁXIMO!',R.PAL.oro);
    }
    if (pointSolid(s.x + s.w / 2, s.y + s.h / 2)) {
      s.life = 0;
      burst(s.x + s.w / 2, s.y + s.h / 2, ['#ffb020', '#fff0a0'], 5, 90);
      continue;
    }
    for (const e of enemies) {
      if (!e.alive || !e.active || e.dying > 0 || s.hit.has(e)) continue;
      if (!overlaps(s, e)) continue;
      s.hit.add(e);
      splat(s);
      if (damageEnemy(e, damage(s,e), s.x)) award(ENEMY[e.type].score, e.x + e.w / 2, e.y);
      if (!s.pierce) {
        s.life = 0;
        break;
      }
    }

  }
  mangoShots = mangoShots.filter((s) => s.life > 0 && s.x > camX - 40 && s.x < camX + VIEW_W + 40 && s.y > -40 && s.y < VIEW_H + 40);
}

function splat(s) {
  burst(s.x + s.w / 2, s.y + s.h / 2, s.kind === 'coco' ? ['#8b5a2b', '#ffffff'] : ['#ffb020', '#ffd23f', '#ff7b4f'], 6, 120, { life: 0.35 });
}

function award(points, x, y, color) {
  game.score += points;
  popup(x, y, `+${points}`, color);
}

function stompValue(combo) {
  return Math.min(3200, 100 * 2 ** (combo - 1));
}

function handleContacts() {
  const p = player;
  if (p.dead) return;
  const feet = p.y + p.h;
  for (const e of enemies) {
    if (!e.alive || !e.active || e.dying > 0 || !overlaps(p, e)) continue;
    if (game.platano > 0 || (game.rank>=3 && p.dash>0)) {
      if(e===guardian) {
        if(!e.flash) {
          if(damageEnemy(e,2,p.x)) award(ENEMY.Y.score,e.x,e.y);
          else e.flash=.32;
        }
        continue;
      }
      knockOut(e, p.x + p.w / 2);
      award(ENEMY[e.type].score, e.x + e.w / 2, e.y, R.PAL.oro);
      hitStop(0.03);
      continue;
    }
    const fromAbove = p.vy > 0 && feet - p.vy * (1 / 60) <= e.y + 10;
    if (fromAbove && ENEMY[e.type].stomp) {
      knockOut(e, p.x + p.w / 2);
      p.combo++;
      p.vy = held.has('jump') ? STOMP_BOUNCE_HELD : STOMP_BOUNCE;
      const pts = stompValue(p.combo);
      award(pts, e.x + e.w / 2, e.y, p.combo > 1 ? '#ff7bd5' : undefined);
      if (p.combo > 1) popup(e.x + e.w / 2, e.y - 14, `COMBO ×${p.combo}`, '#ff7bd5');
      dust(e.x + e.w / 2, e.y + e.h, 6);
      hitStop(0.05);
      sfx.stomp();
    } else {
      hurtPlayer(e.x + e.w / 2);
    }
  }

}

// ---------- items, checkpoint, arena, goal ----------
function collectItems() {
  const p = player;
  if(boxRadio?.live && overlaps(p,boxRadio.disc)) {
    discs|=1<<game.levelIndex;
    if(!testRun) saveDiscs(discs);
    boxRadio=null;
    game.energy=energyLimit();
    sfx.oneUp();
    popup(p.x,p.y-12,'DISCO DE ORO · +2 ENERGÍA',R.PAL.oro);
    award(750,p.x,p.y);
  }
  for (const it of level.items) {
    if (it.taken || !overlaps(p, it)) continue;
    it.taken = true;
    const cx = it.x + it.w / 2;
    if (it.type === 'M') {
      game.mangos++;
      game.energy=Math.min(energyLimit(),game.energy+2);
      game.mangoLifeCounter++;
      game.score += 10;
      sfx.coin();
      burst(cx, it.y + 8, ['#ffd23f', '#ffffff'], 4, 70, { life: 0.3, size: 2 });
      if (game.mangoLifeCounter >= MANGOS_PER_LIFE) {
        game.mangoLifeCounter = 0;
        game.lives++;
        popup(cx, it.y - 12, '¡1 VIDA!', '#7dff7a');
        sfx.oneUp();
      }
    } else if (it.type === 'H') {
      if (game.health < game.maxHealth) {
        game.health++;
        popup(cx, it.y, '¡MANGÚ!', '#7dff7a');
      } else award(500, cx, it.y);
      sfx.heal();
    } else if (it.type === 'U') {
      game.platano = PLATANO_TIME;
      popup(cx, it.y - 6, '¡PLÁTANO POWER!', R.PAL.oro);
      say(p.x + p.w / 2, p.y - 6, '¡Con el plátano no hay quien pueda!', p, 2.2);
      burst(cx, it.y + 10, ['#ffd23f', '#fff0a0', '#ffffff'], 24, 220);
      shake(0.2, 3);
      sfx.platano();
    } else if (it.type === 'V') {
      game.lives++;
      popup(cx, it.y - 6, '¡HABICHUELAS! +1 VIDA', '#7dff7a');
      burst(cx, it.y + 10, ['#f2e2c4', '#8b2c2c', '#ffffff'], 14, 150);
      sfx.oneUp();
    } else {
      game.power = it.type;
      popup(cx, it.y, it.type === 'R' ? '¡RÁFAGA!' : '¡COCO!', R.PAL.oro);
      burst(cx, it.y + 10, ['#ffd23f', '#ffffff', R.PAL.rojo], 14, 160);
      sfx.power();
    }
  }
}

function setPeriod(stop) {
  level.stop=stop;
  [level.date,level.background]=timeline[game.levelIndex][stop];
}
function transmission(stop) {
  cancelCharge();
  setPeriod(stop);
  radio={index:game.levelIndex,stop,time:0};
  game.state='radio';
}
function checkCheckpoint() {
  const cp = level.checkpoint;
  if (arena || !cp || cp.on || player.dead || (player.x<cp.x && !overlaps(player, cp))) return;
  transmission(1);
  cp.on = true;
  game.checkpointHit = true;
  game.energy=energyLimit();
  sfx.checkpoint();
}

// ---------- friends & street hazards ----------
function updateFriends(dt) {
  meetFriends(level.friends, player, (f) => {
    const cx = f.x + f.w / 2;
    if (f.type === 'D') {
      dog = makeDog(f);
      popup(cx, f.y - 22, '¡FIRULAY SE UNE!', '#7dff7a');
    } else if (f.type === 'A') {
      const full = game.health >= game.maxHealth;
      game.health = game.maxHealth;
      if (full) award(1000, cx, f.y - 20);
      else popup(cx, f.y - 22, '¡SALUD LLENA!', '#7dff7a');
      sfx.heal();
    } else if (f.type === 'N') {
      game.power = game.power === 'R' ? 'C' : 'R';
      popup(cx, f.y - 22, game.power === 'R' ? '¡RÁFAGA!' : '¡COCO!', R.PAL.oro);
      sfx.power();
    }
  });
  if (dog) {
    updateDog(dog, dt, {
      player,
      enemies,
      boss,
      bite: (target) => {
        if(target===boss) { rivalHit({dmg:1,tier:0,slot:0}); return; }
        if (damageEnemy(target, 2, dog.x)) award(ENEMY[target.type].score, target.x + target.w / 2, target.y);
        popup(dog.x + dog.w / 2, dog.y - 8, '¡GUAU!', '#ffffff');
      },
    });
  }
}

function updatePatanas(dt) {
  if (!patana) {
    const next = level.patanas.find((t) => !t.fired && player.x > t.triggerX - 64);
    if (next && !arena) {
      next.fired = true;
      patana = startPatana(camX);
      say(player.x + player.w / 2, player.y - 6, '¡Diablo, una patana!', player, 1.6);
    }
    return;
  }
  updatePatana(patana, dt, {
    player,
    enemies,
    camX,
    onHit: (x) => {
      if (game.platano > 0) return;
      hurtPlayer(x);
    },
    onCrush: (e) => {
      if(e===guardian) return;
      knockOut(e, patana.x);
      award(ENEMY[e.type].score, e.x + e.w / 2, e.y);
    },
  });
  if (!patana.alive) patana = null;
}

function checkArena() {
  if (arena || !level.bossSpawn) return;
  if (!guardian.engaged && player.x>=level.arenaStart-18*TILE && !retryFight) {
    if(level.stop<2) transmission(2);
    guardian.engaged=true;
    guardian.active=true;
    guardian.cooldown=1.55;
    patana=null;
    shots=[];
    enemies=enemies.filter(e=>e===guardian);
    if(dog) dog.target=null;
    playSong('boss');
    sfx.slam();
  }
  if(guardian.engaged && !guardian.cleared && (guardian.dying || !guardian.alive)) {
    guardian.cleared=true;
    shots=[];
    game.health=game.maxHealth;
    sfx.power();
    burst(level.arenaStart-6,250,[R.PAL.marClaro,R.PAL.oro,R.PAL.blanco],24,180);
    popup(player.x,player.y-24,'¡PASO LIBRE!',R.PAL.oro);
  }
  if (player.x < level.arenaStart + 72) return;
  setPeriod(2);
  arena = { left: level.arenaStart, right: level.arenaStart + VIEW_W };
  cancelCharge();
  enemies=[]; shots=[]; mangoShots=[]; patana=null;
  boss=newFight(game.levelIndex,arena.left);
  player.invul=1;
  game.state='play';
  camX=arena.left;
  playSong('boss');
  sfx.slam();
}

let rush=false, record=0;
const recordKey='radioBarrio.maraton.v1';
try { record=Math.max(0,Math.min(6,Number(localStorage.getItem(recordKey))||0)); }
catch { /* Session only */ }

function rushRound(index) {
  rush=true;
  game.levelIndex=index;
  loadLevel(index,false);
  game.rank=Math.max(done,index);
  game.slot=0; game.score=0; game.lives=1;
  game.maxHealth=game.health=MAX_HEALTH+Number(game.rank>=2);
  game.power=null; game.mangos=0; game.checkpointHit=false;
  retryFight=true;
  player.x=level.arenaStart+90; player.y=280;
  checkArena();
}
function finishFight(result) {
  if(boss) boss.dead=true;
  boss=null;
  shots=[]; mangoShots=[];
  if(rush) {
    const wins=game.levelIndex+Number(result==='won');
    if(wins>record) {
      record=wins;
      if(!testRun) try { localStorage.setItem(recordKey,String(record)); } catch { /* Session only */ }
    }
    if(result==='won' && wins<LEVELS.length) return rushRound(wins);
    rush=false;
    game.wins=wins;
    game.state='rushResult';
    playSong('title');
    return;
  }

  game.score+=5000;
  game.health=game.maxHealth;
  game.state='play';
  goal={x:arena.right-170,y:224,w:90,h:96};
  playSong(LEVELS[game.levelIndex].theme);
  popup(player.x,player.y-20,'¡AL AIRE! +5000',R.PAL.oro);
}

function checkGoal() {
  if (!goal || !overlaps(player, goal)) return;
  game.bonus = 1000 + game.health * 500;
  game.score += game.bonus;
  game.state = 'cleared';
  done=Math.max(done,game.levelIndex+1);
  if(!testRun) {
    complete(done);
    selected=(game.levelIndex+1)%LEVELS.length;
    try { localStorage.setItem(resumeKey,String(selected)); } catch { /* Session only. */ }
  }
  game.timer = 3.6;
  saveBest();
  sfx.clear();
  burst(goal.x + goal.w / 2, goal.y + 20, [R.PAL.azul, R.PAL.blanco, R.PAL.rojo, R.PAL.oro], 30, 240);
}

function checkHazards() {
  const p = player;
  if (p.dead) return;
  if (p.y > level.rows * TILE || touchesWater({ x: p.x + 3, y: p.y + 6, w: p.w - 6, h: p.h - 6 })) killPlayer(true);
}

function updateCamera(dt) {
  let target;
  if (arena) target = arena.left;
  else if(guardian.engaged && !guardian.cleared) target=level.arenaStart-VIEW_W;
  else {
    player.look=approach(player.look,player.facing*58,220*dt);
    target=clampCam(player.x+player.w/2-VIEW_W/2+player.look);
  }
  camX += (target - camX) * Math.min(1, dt * (arena ? 4 : 6));
  camX = clampCam(camX);
}

// ---------- state flow ----------
function menuConfirm() {
  return pressed.has('start') || pressed.has('jump') || pressed.has('tap');
}

function update(dt) {
  game.clock += dt;
  if (pressed.has('music')) toggleMusic();

  switch (game.state) {
    case 'loading':
      return;
    case 'title':
      playSong('title');
      if (menuConfirm()) {
        selected=resumeChapter(); tapped=-1;
        game.state='stations'; sfx.select();
      }
      return;
    case 'rushResult':
      if(menuConfirm() || pressed.has('pause')) { game.state='stations'; tapped=-1; }
      return;
    case 'stations': {
      if(pressed.has('rush')) return rushRound(0);
      const limit=Math.min(done,LEVELS.length-1);
      if (pressed.has('pause')) game.state='title';
      else if (pressed.has('tap')) {
        if(tapped>=0 && tapped<=limit) { selected=tapped; startGame(); }
        else if(tapped>=0) sfx.pop();
      } else if (menuConfirm()) startGame();
      else {
        const step=Number(pressed.has('right'))-Number(pressed.has('left'))+3*(Number(pressed.has('down'))-Number(pressed.has('up')));
        if(step) { selected=Math.min(limit,Math.max(0,selected+step)); sfx.select(); }
      }
    }
      return;
    case 'radio':
      radio.time+=dt;
      if(radio.time>.25 && menuConfirm()) game.state='play';
      return;
    case 'intro':
      game.timer -= dt;
      updateFx(dt);
      if (game.timer <= 0 || (game.timer < 1.8 && menuConfirm())) game.state = 'play';
      return;
    case 'paused':
      if(pressed.has('dash')) {
        rush=false;
        game.state='stations';
        selected=Math.min(done,game.levelIndex);
        tapped=-1;
        playSong('title');
        return;
      }
      if (pressed.has('pause') || pressed.has('start') || pressed.has('tap')) {
        game.state = 'play';
        sfx.pause();
      }
      return;
    case 'over':
      game.timer -= dt;
      if (game.timer <= 0 && menuConfirm()) {
        game.lives = 3;
        game.score = game.mangos = game.mangoLifeCounter = 0;
        game.power = null;
        game.newBest = false;
        beginLevel(game.levelIndex);
      } else if (pressed.has('pause')) game.state = 'title';
      return;
    case 'win':
      game.timer -= dt;
      updateFx(dt);
      if (game.timer <= 0 && menuConfirm()) game.state = 'title';
      return;
    case 'dying':
      game.timer -= dt;
      player.deadTime += dt;
      if (!player.gone) {
        player.vy = Math.min(player.vy + GRAVITY * dt, MAX_FALL);
        player.y += player.vy * dt;
      }
      updateFx(dt);
      if (game.timer <= 0) {
        if (game.lives <= 0) {
          saveBest();
          game.state = 'over';
          game.timer = 1.2;
          playSong('title');
        } else {
          loadLevel(game.levelIndex, game.checkpointHit);
          if(retryFight) {
            player.x=level.arenaStart+90; player.y=280;
            checkArena();
            return;
          }
          game.state = 'play';
          playSong(LEVELS[game.levelIndex].theme);
        }
      }
      return;
    case 'cleared':
      game.timer -= dt;
      updateFx(dt);
      if (game.timer <= 0) {
        if (game.levelIndex + 1 >= LEVELS.length) {
          saveBest();
          game.state = 'win';
          game.timer = 1.5;
          playSong('title');
        } else beginLevel(game.levelIndex + 1);
      }
      return;
    default:
      break;
  }

  // play
  if(game.rank && (pressed.has('next') || pressed.has('prev'))) {
    const count=game.rank+1;
    game.slot=(game.slot+count+(pressed.has('prev')?-1:1))%count;
    popup(player.x,player.y-8,signals[game.slot][0],signals[game.slot][1]);
    sfx.select();
  }
  if (pressed.has('pause')) {
    cancelCharge();
    game.state = 'paused';
    sfx.pause();
    return;
  }
  updateFx(dt);
  if (fx.hitStop > 0) {
    fx.hitStop -= dt;
    return;
  }
  if (game.platano > 0) {
    game.platano = Math.max(0, game.platano - dt);
    if (Math.random() < 0.5) burst(player.x + player.w / 2, player.y + player.h - 4, ['#ffd23f', '#fff0a0'], 1, 40, { life: 0.4, size: 2 });
    if (game.platano === 0) popup(player.x + player.w / 2, player.y - 10, 'SE ACABÓ EL PLÁTANO', '#ffffff');
  }
  updatePlayer(dt);
  if(inSector()) {
    moveCores(sector,dt,player,c=>{
      for(const dir of [-1,1]) shots.push(makeShot('bubble',c.x+16,c.y+17,dir*180,0));
      sfx.lob();
    });
    if(player.dash>0) for(const c of sector.cores) {
      if(c.hp && !c.flash && overlaps(player,c)) coreHit(c,{dash:true});
    }
  }
  if(boss) updateFight(boss,dt,player,shots);
  updateEnemies(enemies, dt, { player, camX, shots });
  updateFriends(dt);
  updatePatanas(dt);

  updateMangoShots(dt);
  if(boss && !boss.hp) { finishFight('won'); return; }
  if(player.shield>0) {
    player.shield=Math.max(0,player.shield-dt);
    shots=shots.filter(s=>{
      if(Math.hypot(s.x+s.w/2-player.x-9,s.y+s.h/2-player.y-player.h/2)>35) return true;
      burst(s.x,s.y,[signals[5][1],'#fff'],7,90);
      sfx.tick();
      return false;
    });
  }
  shots=updateShots(shots,dt,player,hurtPlayer);
  if(game.state!=='play') return;
  if(boss && overlaps(player,boss)) {
    if(game.platano>0 || (player.dash>0 && game.rank>=3)) rivalHit({slot:0,tier:0,dmg:2});
    else if(boss.state!=='stun') hurtPlayer(boss.x+29);
    if(game.state!=='play') return;
  }
  handleContacts();
  collectItems();
  checkCheckpoint();
  if(game.state!=='play') return;
  checkArena();
  checkGoal();
  checkHazards();
  updateCamera(dt);
}

// ---------- drawing ----------
function draw() {
  if (isTouch) {
    const controls = game.state==='play';
    document.body.classList.toggle('menu', !controls);
  }
  const t = game.clock;
  if (game.state === 'loading') {
    ctx.fillStyle = R.PAL.ink;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    R.text(ctx, 'CARGANDO…', VIEW_W / 2, VIEW_H / 2, { size: 12, align: 'center', base: 'middle' });
    return;
  }
  if (game.state === 'title') {
    R.drawTitle(ctx, t, { best: game.best, touch: isTouch, musicOn: isMusicOn(), focused: hasKeyboardFocus() });
    return;
  }

  if(game.state==='stations') return drawStations(ctx,selected,done,isTouch,record,discs);
  if(game.state==='rushResult') {
    R.drawBackdrop(ctx,'sea',0);
    R.dim(ctx,.7);
    R.drawLines(ctx,[
      {text:game.wins===6?'¡BARRISTE LA LIGA!':'FIN DE MARATÓN',size:22,color:R.PAL.oro},
      {text:'DUELOS GANADOS  '+game.wins+'/6',size:14},
      {text:'RÉCORD  '+record+'/6',size:12,color:R.PAL.marClaro},
      {text:'ENTER O TOCA PARA VOLVER',size:9}
    ]);
    return;
  }
  const def = LEVELS[game.levelIndex];
  const shk = shakeOffset();
  const cam = Math.round(camX) - shk.x;
  ctx.save();
  ctx.translate(0, shk.y);
  const story=game.state==='radio';
  const origin=level.stop===2 ? level.arenaStart-VIEW_W : level.stop===1 ? level.checkpoint.x-260 : 0;
  if(story) ctx.translate(0,-102);
  R.drawBackdrop(ctx, level.background, story?0:camX-origin);
  if(story) {
    ctx.restore();
    return drawRadio(ctx,radio,def,isTouch);
  }
  R.drawTiles(ctx, level, def.theme, cam, t);
  R.drawCheckpoint(ctx, level.checkpoint, cam, t);
  R.drawFriends(ctx, level.friends, cam, t);
  R.drawGoal(ctx, goal, cam, t,game.levelIndex<2);
  R.drawItems(ctx, level.items, cam, t);
  if(boxRadio) R.drawReceiver(ctx,boxRadio,cam,t);

  if(guardian.engaged && !guardian.cleared) R.drawBarrier(ctx,level.arenaStart-cam,t,guardian.rank);
  if(inSector()) R.drawSector(ctx,sector,cam,t);
  if(boss) R.drawRival(ctx,boss,cam);
  R.drawEnemies(ctx, enemies, cam, t);
  R.drawDog(ctx, dog, cam);
  R.drawPlayer(ctx, player, cam, t, game.platano);
  R.drawPatana(ctx, patana, cam, t);
  R.drawPlayerShots(ctx, mangoShots, cam);
  R.drawEnemyShots(ctx, shots, cam, t);
  R.drawFx(ctx, cam);
  ctx.restore();
  R.drawHUD(ctx, game, level);
  if(inSector()) R.sectorHUD(ctx,sector,cam,isTouch);
  if(boss) R.rivalHUD(ctx,boss,def,rush);
  if (game.state==='play') {
    const progress=Math.min(1,player.x/level.arenaStart);
    ctx.fillStyle=R.PAL.marClaro;
    ctx.fillRect(0,35,Math.round(progress*VIEW_W),2);
    ctx.fillStyle=R.PAL.oro;
    ctx.fillRect(Math.min(635,Math.round(progress*VIEW_W)),33,5,5);
    if(game.levelIndex===0 && player.x>22*TILE && player.x<30*TILE)
      R.text(ctx,isTouch?'CONTRA LA PARED + A PARA REBOTAR':'CONTRA LA PARED + Z PARA REBOTAR',320,64,{size:10,align:'center',color:R.PAL.oro});
  }
  if(game.state==='play' && game.levelIndex===0 && player.x<310) {
    R.text(ctx,isTouch?'C IMPULSO   ·   MANTÉN B Y SUELTA PARA DISPARAR':'C IMPULSO   ·   MANTÉN X Y SUELTA PARA DISPARAR',320,65,{size:10,align:'center',color:R.PAL.oro});
  }

  const C = R.PAL;
  if (game.state === 'intro') {
    R.dim(ctx, 0.5);
    R.drawLines(ctx, [
      { text: `NIVEL ${game.levelIndex + 1}`, size: 10, color: C.blanco },
      { text: def.name, size: 24, color: C.oro },
      { text: def.sub.toUpperCase(), size: 10, color: C.blanco },
      { text: '', size: 6 },
      { text: `JEFE: ${def.bossName}`, size: 8, color: '#ff8a9a' },
    ]);
  } else if (game.state === 'paused') {
    R.dim(ctx, 0.6);
    R.drawLines(ctx, [
      { text: 'PAUSA', size: 24, color: C.oro },
      { text: isTouch?'C IMPULSO · A SALTO DE PARED':'C IMPULSO · Z SALTO DE PARED', size:10 },
      {text:game.rank ? 'Q/E O TOCA LA SEÑAL · MANGO +2 ENERGÍA' : 'GANA DUELOS PARA DESBLOQUEAR SEÑALES',size:9},
      {text:signals[game.slot][0]+' · '+signals[game.slot][2],size:10,color:signals[game.slot][1]},
      ...prizes.slice(0,game.rank).map(text=>({text,size:9,color:C.marClaro})),
      { text: 'C · SALIR AL MAPA (REINICIA EL NIVEL)', size: 9, color:C.oro },
      { text: isTouch ? 'TOCA PARA SEGUIR' : 'HAZ CLIC O PRESIONA P PARA SEGUIR', size: 8 },
      { text: `MÚSICA ${isMusicOn() ? 'SÍ' : 'NO'} (M)`, size: 8 },
    ]);
  } else if (game.state === 'dying') {
    if (game.timer < 1.7) {
      R.dim(ctx, 0.3);
      R.drawLines(ctx, [
        { text: '¡DIACHE!', size: 20, color: C.rojo },
        { text: game.lives > 0 ? `QUEDAN ${game.lives} VIDAS` : '', size: 8 },
      ]);
    }
  } else if (game.state === 'cleared') {
    R.dim(ctx, 0.45);
    R.drawLines(ctx, [
      { text: '¡LO LOGRASTE!', size: 22, color: C.oro },
      { text: def.name, size: 10 },
      {text:'SEÑAL · '+signals[game.levelIndex+1][0]+' · '+signals[game.levelIndex+1][2],size:9,color:C.oro},
      { text: prizes[game.levelIndex], size: 11, color:C.marClaro },
      { text: '', size: 4 },
      { text: `BONO +${game.bonus}`, size: 10, color: '#7dff7a' },
      { text: `PUNTOS ${game.score}`, size: 10 },
    ]);
  } else if (game.state === 'over') {
    R.dim(ctx, 0.7);
    R.drawLines(ctx, [
      { text: '¡CONCHALE!', size: 28, color: C.rojo },
      { text: `PUNTOS ${game.score}`, size: 10 },
      { text: game.newBest ? '¡NUEVO RÉCORD!' : `RÉCORD ${game.best}`, size: 8, color: C.oro },
      { text: '', size: 4 },
      { text: game.timer <= 0 ? (isTouch ? 'TOCA PARA REPETIR EL NIVEL' : 'ENTER REPETIR NIVEL   P PORTADA') : '', size: 8 },
    ]);
  } else if (game.state === 'win') {
    R.dim(ctx, 0.65);
    R.drawLines(ctx, [
      { text: '¡CUENTAS AL AIRE!', size: 22, color: C.oro },
      { text: '2026 · EL BARRIO PUBLICÓ LAS PRUEBAS', size: 11 },
      { text: 'En Villa Bulla, el público exige una auditoría.', size:10, color:C.marClaro },
      { text: 'Del batey a la antena, la memoria sigue viva.', size: 10, color:C.marClaro },
      { text: `PUNTOS ${game.score}`, size: 12 },
      { text: game.newBest ? '¡NUEVO RÉCORD!' : `RÉCORD ${game.best}`, size: 8, color: C.oro },
      { text: '', size: 4 },
      { text: game.timer <= 0 ? (isTouch ? 'TOCA PARA VOLVER' : 'ENTER PARA VOLVER') : '', size: 8 },
    ]);
  }
}

// ---------- boot & loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(.066, Math.max(0, (now-last)/1000));
  last = now;
  const steps = Math.max(1,Math.ceil(dt*60-.01));
  for(let i=0;i<steps;i++) {
    update(dt/steps);
    endFrame();
  }
  draw();
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => { if (document.hidden) pauseOnBlur(); });
// losing keyboard focus (clicking outside the game) pauses instead of leaving the player stuck
function pauseOnBlur() {
  if (game.state === 'play') { cancelCharge(); game.state = 'paused'; }

}
window.addEventListener('blur', pauseOnBlur);

Promise.all([loadTuning(),loadAssets(), document.fonts.load('10px "Press Start 2P"').catch(() => null)]).then(() => {
  game.state = 'title';
  // testing aids: ?stage=2 starts a stage, &boss=1 jumps to its arena, &at=70 starts at column 70
  const q = new URLSearchParams(location.search);
  const stage = Number(q.get('stage'));
  if (stage >= 1 && stage <= LEVELS.length) {
    beginLevel(stage - 1);
    if (!q.has('radio')) game.state = 'intro';
    const at = q.get('boss') ? (level.arenaStart - 40) / TILE : Number(q.get('at'));
    if (at > 0) {
      player.x = at * TILE;
      if(!q.get('boss') && player.x>sector.start+span*TILE) player.x+=span*TILE;
      if(player.x>sector.gate) {
        sector.cleared=sectorWon=true;
        for(const core of sector.cores) core.hp=0;
      }
      if (player.x > level.checkpoint.x + 44) {
        level.checkpoint.on = game.checkpointHit = true;
        setPeriod(1);
      }
      level.patanas.forEach(t => { if(t.triggerX < player.x) t.fired=true; });
      player.y = 0;
      camX = clampCam(player.x - VIEW_W / 2);
      if(q.get('boss')) { retryFight=true; player.x=level.arenaStart+90; player.y=280; checkArena(); }
    }
  }
});
requestAnimationFrame(frame);

// Test-only bridge for playtesting: read state and advance time deterministically.
globalThis.__OHMYGAME_PLAYTEST__ = {
  snapshot() {
    return {
      state: game.state, discs, receiver:boxRadio?.live, rush, record, rank:game.rank, slot:game.slot, energy:game.energy, done, selected, tuning:tune,
      radio: game.state === 'radio' ? radio : null,
      level: LEVELS[game.levelIndex].name, period:level?.date, stop:level?.stop,
      score: game.score,
      lives: game.lives,
      health: game.health,
      mangos: game.mangos,
      power: game.power,
      checkpoint: game.checkpointHit,
      player: player && { x: Math.round(player.x), y: Math.round(player.y), wall:player.wall, dash:player.dash, kick:player.kick, onGround: player.onGround, crouch: player.crouch },
      guardian: {hp:guardian?.hp,active:guardian?.engaged,clear:guardian?.cleared},
      enemiesAlive: enemies.filter((e) => e.alive).length,
      sector:sector && {clear:sector.cleared,cores:sector.cores.map(c=>c.hp),gate:sector.gate},
      boss:boss && {hp:boss.hp,phase:boss.phase,attack:boss.attack,state:boss.state,x:boss.x},
      goal: !!goal,
      platano: Math.round(game.platano * 10) / 10,
      dog: !!dog,
      patana: patana ? (patana.warn > 0 ? 'warning' : 'driving') : null,
      mangoShots: mangoShots.length,
      charge: player?.charge,
      shotTiers: mangoShots.map(s => s.tier),
      camX: Math.round(camX),
    };
  },
  reset() {
    game.state = 'title';
  },
  setSeed() {},
  step(ms) {
    const steps = Math.max(1, Math.round(ms / (1000 / 60)));
    for (let i = 0; i < steps; i++) {
      update(1 / 60);
      endFrame();
    }
  },
};
