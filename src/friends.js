// Friendly locals: Firulay the street dog, the abuela, the vecino at his colmado.
import { TILE } from './levels.js';
import { GRAVITY, MAX_FALL, moveBody, touchesWater, overlaps } from './world.js';
import { burst, dust, say } from './fx.js';
import { sfx } from './audio.js';

const DOG_SPEED = 250;
const BITE_RANGE = 170;
const BITE_COOLDOWN = 1.1;

const LINES = {
  D: ['¡Guau, guau!', '¡Firulay se une!'],
  A: ['¡Mi\'jo, come algo!', '¡Ay, flaquito, come!', '¡Dios te bendiga!'],
  N: ['¡Klk! Toma esto', '¡Dímelo, vecino!', '¡Llévate esto, loco!'],
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// Touching a friend triggers their help once. Returns the type helped, or null.
export function meetFriends(friends, player, help) {
  for (const f of friends) {
    if (f.used || !overlaps(player, f)) continue;
    f.used = true;
    say(f.x + f.w / 2, f.y - 6, pick(LINES[f.type]), f, 2.4);
    burst(f.x + f.w / 2, f.y + 10, ['#ffd23f', '#ffffff', '#7dff7a'], 12, 140);
    sfx.friend();
    help(f);
    return f.type;
  }
  return null;
}

export function makeDog(from) {
  return {
    x: from.x, y: from.y, w: 30, h: 24,
    vx: 0, vy: 0, onGround: false, facing: 1,
    target: null, cooldown: 0.5, bite: 0, anim: 0, idle: 0,
  };
}

// Firulay trots after the player and lunges at nearby enemies.
export function updateDog(dog, dt, { player, enemies, boss, bite }) {
  dog.anim += dt;
  dog.cooldown -= dt;
  dog.bite = Math.max(0, dog.bite - dt);

  // pick a target close to the player
  if (!dog.target && dog.cooldown <= 0) {
    let best = null;
    let bestD = BITE_RANGE;
    for (const e of enemies) {
      if (!e.alive || !e.active || e.dying > 0) continue;
      const d = Math.abs(e.x + e.w / 2 - (dog.x + dog.w / 2));
      if (d < bestD && Math.abs(e.y + e.h - (dog.y + dog.h)) < 70) {
        best = e;
        bestD = d;
      }
    }
    if (!best && boss && !boss.dead && Math.abs(boss.x + boss.w / 2 - dog.x) < 260) best = boss;
    dog.target = best;
  }

  let goalX;
  const t = dog.target;
  if (t && (t.dead || (t.alive === false) || t.dying > 0)) dog.target = null;
  if (dog.target) goalX = t.x + t.w / 2;
  else goalX = player.x + player.w / 2 - player.facing * 34;

  const dx = goalX - (dog.x + dog.w / 2);
  const speed = dog.target ? DOG_SPEED * 1.2 : DOG_SPEED;
  if (Math.abs(dx) > 8) {
    dog.vx = Math.sign(dx) * Math.min(speed, Math.abs(dx) * 5);
    dog.facing = Math.sign(dx);
  } else dog.vx = 0;

  // hop up after the player, or over walls
  const wantUp = !dog.target && player.y + player.h < dog.y + dog.h - 40 && Math.abs(dx) < 120;
  dog.vy = Math.min(dog.vy + GRAVITY * dt, MAX_FALL);
  const { hitX } = moveBody(dog, dog.vx * dt, 0);
  moveBody(dog, 0, dog.vy * dt);
  if (dog.onGround && (hitX || wantUp)) {
    dog.vy = -600;
    dust(dog.x + dog.w / 2, dog.y + dog.h, 3);
  }

  if (dog.target && overlaps(dog, dog.target)) {
    bite(dog.target);
    dog.bite = 0.3;
    dog.cooldown = BITE_COOLDOWN;
    dog.target = null;
    sfx.bark();
  }

  // never lost: if it falls or lags far behind, it catches up next to the player
  const lost = touchesWater(dog) || dog.y > 12 * TILE || Math.abs(dx) > 420;
  if (lost && !dog.target) {
    dog.x = player.x - player.facing * 30;
    dog.y = player.y + player.h - dog.h;
    dog.vy = 0;
    burst(dog.x + dog.w / 2, dog.y + 10, ['#ffffff', '#d9a35a'], 8, 90);
  }
}

export function dogFrame(dog) {
  if (dog.bite > 0) return 'dog_bite';
  if (!dog.onGround) return 'dog_bite';
  if (Math.abs(dog.vx) > 20) return Math.floor(dog.anim * 10) % 2 ? 'dog2' : 'dog1';
  return 'dog_sit';
}
