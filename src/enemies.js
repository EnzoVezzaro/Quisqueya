// Regular enemies and every hostile projectile.
import { TILE, VIEW_W } from './levels.js';
import { GRAVITY, MAX_FALL, moveBody, groundBelow, touchesWater, pointSolid, overlaps } from './world.js';
import { burst, dust, say, shake } from './fx.js';
import { sfx } from './audio.js';

export const ENEMY = {
  F: {name:'cigua eléctrica',w:36,h:30,speed:0,hp:2,stomp:true,score:250,robot:0},
  J: {name:'tambora',w:38,h:38,speed:0,hp:2,stomp:true,score:200,robot:1},
  L: {name:'trapiche',w:46,h:55,speed:0,hp:4,stomp:true,score:400,robot:2},
  Y: {name:'El Tumba Bajo',w:84,h:96,speed:0,hp:8,stomp:false,score:1500,robot:3},
  E: { name: 'cangrejo', w: 30, h: 18, speed: 45, hp: 1, stomp: true, score: 100, frames: ['crab1', 'crab2'], fps: 6 },
  T: { name: 'motorista', w: 40, h: 42, speed: 135, hp: 2, stomp: true, score: 200, frames: ['moto1', 'moto2'], fps: 10, feet: 4,
    shouts: ['¡Ey, rubio!', '¡Móntate!', '¡Cuidado, mi pana!'] },
  S: { name: 'águila', w: 36, h: 29, speed: 73, hp: 2, stomp: false, score: 200, frames: ['eagle1'], fps: 5 },
  Q: { name: 'coquero', w: 34, h: 40, speed: 0, hp: 3, stomp: true, score: 300, frames: ['monkey'], fps: 1 },
  O: { name: 'concho', w: 84, h: 36, speed: 85, hp: 3, stomp: true, score: 300, frames: ['concho'], fps: 1, feet: 3, vehicle: true,
    shouts: ['¡Uno atrá\'!', '¡Pa\' la 27!', '¡Apriétense!'] },
  G: { name: 'guaguita', w: 84, h: 50, speed: 45, hp: 5, stomp: true, score: 400, frames: ['guaguita'], fps: 1, feet: 3, vehicle: true,
    shouts: ['¡Súbete, hay espacio!', '¡Avanza, chofer!', '¡Pasaje, pasaje!'] },
};

export function spawnEnemy(s) {
  const d = ENEMY[s.type];
  return {
    type: s.type, homeX:s.x, homeY:s.y, round:0,
    x: s.x + (TILE - d.w) / 2,
    y: s.y + TILE - d.h,
    w: d.w,
    h: d.h,
    vx: -d.speed,
    vy: 0,
    hp: d.hp,
    active: false,
    alive: true,
    dying: 0,
    flash: 0,
    onGround: false,
    anim: Math.random() * 3,
    cooldown: 1 + Math.random(),
    facing: -1,
  };
}

// Enemies wake up when they scroll into view, so they wait for the player.
export function updateEnemies(list, dt, world) {
  const { player, camX, shots } = world;
  for (const e of list) {
    if (!e.alive) continue;
    if (e.dying > 0) {
      e.dying -= dt;
      e.vy += GRAVITY * dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.dying <= 0) e.alive = false;
      continue;
    }
    if (!e.active) {
      if (e.x < camX + VIEW_W + 48 && e.x + e.w > camX - 48) {
        e.active = true;
        const lines = ENEMY[e.type].shouts;
        if (lines) say(e.x + e.w / 2, e.y - 6, lines[Math.floor(Math.random() * lines.length)], e);
      } else continue;
    }
    e.anim += dt;
    e.flash = Math.max(0, e.flash - dt);

    if(e.type==='F') { drone(e,dt,player,shots); continue; }
    if (ENEMY[e.type].robot!=null) {
      machine(e,dt,player,shots);
    } else if (e.type === 'Q') {
      updateCoquero(e, dt, player, shots);
    } else {
      if (e.type === 'G') updateGuaguita(e, dt, player, shots);
      // turn around at ledges so patrollers stay on their street
      if (e.onGround) {
        const dir = Math.sign(e.vx) || -1;
        const probe = { x: e.x + dir * (e.w / 2 + 2), y: e.y, w: e.w, h: e.h };
        if (!groundBelow(probe)) e.vx = -e.vx;
      }
      e.facing = Math.sign(e.vx) || e.facing;
    }
    e.vy = Math.min(e.vy + GRAVITY * dt, MAX_FALL);
    const { hitX } = moveBody(e, e.vx * dt, e.vy * dt);
    if (hitX) e.vx = -e.vx;
    if (touchesWater(e) || e.y > 12 * TILE + 40) e.alive = false;
  }
}

// Cigua drones follow a small orbit, then fire at the player's last position.
function drone(e,dt,p,shots) {
  e.x=e.homeX+Math.sin(e.anim*1.8)*52;
  e.y=e.homeY+Math.sin(e.anim*3)*26;
  const dx=p.x+9-e.x-e.w/2, dy=p.y+20-e.y-e.h/2;
  e.facing=dx>0?1:-1;
  e.cooldown-=dt;
  if(e.cooldown<=0 && Math.abs(dx)<300) {
    const speed=165/Math.max(1,Math.hypot(dx,dy));
    shots.push(makeShot('bubble',e.x+e.w/2,e.y+e.h/2,dx*speed,dy*speed));
    e.cooldown=2.35;
    sfx.lob();
  }
}

function machine(e,dt,p,shots) {
  const dx=p.x+9-e.x-e.w/2;
  if(e.type==='Y' && !e.engaged) return;
  e.cooldown-=dt;
  if(e.type==='Y' && e.rank===2) {
    e.runTime=Math.max(0,(e.runTime||0)-dt);
    if(!e.runTime || (e.vx>0 && e.x>=e.homeX-26)) e.vx=0;
  }
  if(!e.onGround) return;
  e.facing=dx>0?1:-1;
  if(e.type==='J') {
    e.vx=0;
    if(e.cooldown<=0 && Math.abs(dx)<290) {
      e.vy=-470; e.vx=Math.max(-145,Math.min(145,dx*1.5));
      e.cooldown=1.6; sfx.beat('left');
    }
  } else if(e.type==='L') {
    if(e.cooldown<=0 && Math.abs(dx)<285) {
      e.vx=e.facing*225; e.cooldown=2.4; sfx.honk();
    }
    if(e.cooldown<1.66 || !groundBelow({...e,x:e.x+Math.sign(e.vx)*e.w*.65})) e.vx=0;
  } else if(e.cooldown<=0) {
    const center=e.x+e.w/2, feet=e.y+e.h;
    const fast=e.hp<=e.maxHp/2;
    const beat=e.round++%3;
    const wave=speed=>shots.push(makeShot('wave',center,feet-10,e.facing*speed,0));
    const fan=(angles)=>angles.forEach(v=>shots.push(makeShot('bubble',center,feet-48,e.facing*205,v)));
    const lob=offset=>shots.push(makeShot('coconut',center,feet-62,(dx+offset)/.92,-325,800));
    switch(e.rank) {
      case 0: // Whale sends out a low tide, then bubbles.
        if(beat===2) fan([-60,0]); else wave(fast?235:180);
        break;
      case 1:
        lob(-42); lob(42);
        if(fast) wave(200);
        break;
      case 2: // Bull charges across the floor and retreats.
        e.runTime=.82;
        e.vx=beat===0?-245:beat===1?245:0;
        wave(310);
        break;
      case 3:
        e.vy=-520;
        if(beat===1) lob(0); else fan([-120,-60,0,60]);
        break;
      case 4: {
        const slope=(p.y+16-feet+48)*205/Math.max(60,Math.abs(dx));
        fan([slope-42,slope,slope+42]);
        if(fast) lob(0);
        break;
      }
      case 5:
        wave(225);
        if(beat===0) wave(370);
        else if(beat===1) fan([-88,-38,16]);
        else { lob(0); lob(88); }
        break;
    }
    e.cooldown=(fast?1.65:2.1)-e.rank*.09;
    shake(.12,2); sfx.beat('left');
  }
}

function updateCoquero(e, dt, player, shots) {
  const dx = player.x + player.w / 2 - (e.x + e.w / 2);
  e.facing = dx > 0 ? 1 : -1;
  e.cooldown -= dt;
  if (e.cooldown <= 0 && Math.abs(dx) < 380 && !player.dead) {
    e.cooldown = 2.1 + Math.random() * 0.6;
    // lob a coconut so it lands near where the player is standing now
    const flight = 0.9;
    shots.push(makeShot('coconut', e.x + e.w / 2 + e.facing * 10, e.y + 6, dx / flight, -430, 950));
    sfx.lob();
  }
}

// Passengers lean out of the guaguita and toss bottles when you get close.
function updateGuaguita(e, dt, player, shots) {
  e.cooldown -= dt;
  const dx = player.x + player.w / 2 - (e.x + e.w / 2);
  if (e.cooldown <= 0 && Math.abs(dx) < 320 && !player.dead) {
    e.cooldown = 2.6 + Math.random();
    shots.push(makeShot('bottle', e.x + e.w / 2, e.y + 6, dx / 0.8, -440, 1100));
    sfx.lob();
  }
}

// ---------- patana: a huge truck that roars across the street ----------
export const PATANA = { w: 236, h: 50, speed: 540, warn: 1.4 };

export function startPatana(camX) {
  sfx.horn();
  return { x: camX + 640 + 30, y: 10 * TILE - PATANA.h, w: PATANA.w, h: PATANA.h, warn: PATANA.warn, alive: true };
}

export function updatePatana(t, dt, { player, enemies, camX, onHit, onCrush }) {
  if (t.warn > 0) {
    t.warn -= dt;
    t.x = camX + 640 + 30; // stays just off-screen while the warning flashes
    if (t.warn <= 0) shake(0.3, 3);
    return;
  }
  t.x -= PATANA.speed * dt;
  if (Math.random() < 0.7) dust(t.x + t.w, t.y + t.h, 2);
  for (const e of enemies) {
    if (e.alive && e.active && e.dying <= 0 && overlaps(t, e)) onCrush(e);
  }
  if (!player.dead && overlaps(t, player)) onHit(t.x);
  if (t.x + t.w < camX - 60) t.alive = false;
}

// Damages an enemy; returns true when it was defeated.
export function damageEnemy(e, dmg, fromX) {
  e.hp = Math.max(0,e.hp-dmg);
  e.flash = 0.12;
  if (e.hp > 0) {
    sfx.tick();
    return false;
  }
  knockOut(e, fromX);
  return true;
}

export function knockOut(e, fromX) {
  e.dying = 1.2;
  e.vy = -320;
  e.vx = (e.x + e.w / 2 > fromX ? 1 : -1) * 90;
  burst(e.x + e.w / 2, e.y + e.h / 2, ['#ffd23f', '#ffffff', '#ff7b4f'], 10, 180);
  sfx.kill();
}

export function makeShot(kind, x, y, vx, vy, g = 0) {
  const size = { coconut: 13, bubble: 12, bottle: 12, dollar: 12, wave: 18 }[kind] || 12; // hitbox in px
  return { kind, x: x - size / 2, y: y - size / 2, w: size, h: size, vx, vy, g, life: 4, spin: 0 };
}

export function updateShots(shots, dt, player, onHit) {
  for (const s of shots) {
    s.life -= dt;
    s.vy += s.g * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.spin += dt * 10;
    if (s.kind === 'wave') {
      if (Math.random() < 0.5) dust(s.x + s.w / 2, s.y + s.h, 1);
    } else if (pointSolid(s.x + s.w / 2, s.y + s.h / 2)) {
      s.life = 0;
      burst(s.x + s.w / 2, s.y + s.h / 2, s.kind === 'dollar' ? ['#9cff3a', '#2e8b3e'] : ['#8b5a2b', '#d9b382'], 5, 90);
    }
    if (s.life > 0 && !player.dead && overlaps(s, player)) {
      s.life = 0;
      onHit(s.x + s.w / 2);
    }
  }
  return shots.filter((s) => s.life > 0 && s.y < 12 * TILE + 60);
}
