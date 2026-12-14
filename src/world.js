// Tile collision for the current stage: solid blocks, one-way platforms, water.
const TILE = 32;

export const GRAVITY = 1500;
export const MAX_FALL = 700;

let level = null;
export function setWorld(l) {
  level = l;
}

function tileAt(col, row) {
  if (row < 0 || row >= level.rows) return ' ';
  if (col < 0 || col >= level.cols) return '#';
  return level.tiles[row][col];
}

export function solidAt(col, row) {
  return tileAt(col, row) === '#';
}

export function standableAt(col, row) {
  const ch = tileAt(col, row);
  return ch === '#' || ch === '=';
}

function span(b) {
  return {
    c0: Math.floor(b.x / TILE),
    c1: Math.floor((b.x + b.w - 0.01) / TILE),
    r0: Math.floor(b.y / TILE),
    r1: Math.floor((b.y + b.h - 0.01) / TILE),
  };
}

export function hitsSolid(b) {
  const { c0, c1, r0, r1 } = span(b);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (solidAt(c, r)) return true;
  return false;
}

export function touchesWater(b) {
  const { c0, c1, r0, r1 } = span(b);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (tileAt(c, r) === '~') return true;
  return false;
}

export function pointSolid(x, y) {
  return solidAt(Math.floor(x / TILE), Math.floor(y / TILE));
}

// Moves a body one axis at a time. One-way platforms only stop a body falling onto
// them from above, unless body.dropThrough is set.
export function moveBody(b, dx, dy) {
  let hitX = false;
  b.x += dx;
  if (hitsSolid(b)) {
    hitX = true;
    if (dx > 0) b.x = Math.floor((b.x + b.w) / TILE) * TILE - b.w - 0.01;
    else if (dx < 0) b.x = Math.floor(b.x / TILE) * TILE + TILE + 0.01;
  }

  const prevBottom = b.y + b.h;
  b.onGround = false;
  b.y += dy;
  if (hitsSolid(b)) {
    if (dy > 0) {
      b.y = Math.floor((b.y + b.h) / TILE) * TILE - b.h;
      b.onGround = true;
    } else if (dy < 0) {
      b.y = Math.floor(b.y / TILE) * TILE + TILE;
    }
    b.vy = 0;
  } else if (dy > 0 && !b.dropThrough) {
    // landing on a one-way platform: the feet crossed a platform's top edge this step
    const newBottom = b.y + b.h;
    const rowTop = Math.floor(newBottom / TILE);
    const top = rowTop * TILE;
    if (prevBottom <= top + 0.5 && newBottom >= top) {
      const c0 = Math.floor(b.x / TILE);
      const c1 = Math.floor((b.x + b.w - 0.01) / TILE);
      for (let c = c0; c <= c1; c++) {
        if (tileAt(c, rowTop) === '=') {
          b.y = top - b.h;
          b.vy = 0;
          b.onGround = true;
          break;
        }
      }
    }
  }
  return { hitX };
}

// Ground probe: is there something to stand on just below the body?
export function groundBelow(b) {
  const row = Math.floor((b.y + b.h + 1) / TILE);
  const c0 = Math.floor(b.x / TILE);
  const c1 = Math.floor((b.x + b.w - 0.01) / TILE);
  for (let c = c0; c <= c1; c++) if (standableAt(c, row)) return true;
  return false;
}

export function onOneWay(b) {
  const row = Math.floor((b.y + b.h + 1) / TILE);
  const c0 = Math.floor(b.x / TILE);
  const c1 = Math.floor((b.x + b.w - 0.01) / TILE);
  let any = false;
  for (let c = c0; c <= c1; c++) {
    const ch = tileAt(c, row);
    if (ch === '#') return false;
    if (ch === '=') any = true;
  }
  return any;
}

export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
