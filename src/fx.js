// Particles, floating score text, screen shake and hit-stop.

export const fx = {
  particles: [],
  popups: [],
  bubbles: [],
  shake: 0,
  shakeMag: 0,
  hitStop: 0,
};

export function resetFx() {
  fx.particles = [];
  fx.popups = [];
  fx.bubbles = [];
  fx.shake = 0;
  fx.hitStop = 0;
}

export function burst(x, y, colors, n = 8, speed = 160, { gravity = 500, life = 0.5, size = 3 } = {}) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.4 + Math.random() * 0.6);
    fx.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - speed * 0.3,
      g: gravity,
      life: life * (0.6 + Math.random() * 0.4),
      max: life,
      size,
      color: colors[i % colors.length],
    });
  }
}

export function dust(x, y, n = 6) {
  for (let i = 0; i < n; i++) {
    fx.particles.push({
      x: x + (Math.random() - 0.5) * 16,
      y,
      vx: (Math.random() - 0.5) * 90,
      vy: -Math.random() * 60,
      g: 60,
      life: 0.35 + Math.random() * 0.2,
      max: 0.55,
      size: 3,
      color: 'rgba(245,230,200,0.9)',
    });
  }
}

export function popup(x, y, text, color = '#ffd23f') {
  fx.popups.push({ x, y, text, color, life: 0.9 });
}

// A speech bubble; when `follow` is given it tracks that entity while it lives.
export function say(x, y, text, follow = null, life = 1.8) {
  fx.bubbles = fx.bubbles.filter((b) => b.follow !== follow || !follow);
  fx.bubbles.push({ x, y, text, follow, life, max: life });
}

export function shake(time, mag = 4) {
  fx.shake = Math.max(fx.shake, time);
  fx.shakeMag = Math.max(fx.shake > 0 ? fx.shakeMag : 0, mag);
}

export function hitStop(time) {
  fx.hitStop = Math.max(fx.hitStop, time);
}

export function updateFx(dt) {
  for (const p of fx.particles) {
    p.life -= dt;
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const b of fx.bubbles) {
    b.life -= dt;
    if (b.follow) {
      b.x = b.follow.x + b.follow.w / 2;
      b.y = b.follow.y - 6;
    }
  }
  fx.bubbles = fx.bubbles.filter((b) => b.life > 0);
  for (const p of fx.popups) p.life -= dt;
  fx.popups = fx.popups.filter((p) => p.life > 0);
  if (fx.shake > 0) fx.shake = Math.max(0, fx.shake - dt);
  else fx.shakeMag = 0;
}

export function shakeOffset() {
  if (fx.shake <= 0) return { x: 0, y: 0 };
  const m = fx.shakeMag * Math.min(1, fx.shake * 6);
  return { x: Math.round((Math.random() - 0.5) * 2 * m), y: Math.round((Math.random() - 0.5) * 2 * m) };
}
