import { addSector } from './episodios.js';
// Stage layouts, built from segments so every jump stays within reach.
// Grid is 12 rows (0..11); rows 10-11 are the ground. Max jump ≈ 3 tiles up, 4 across.
// Tile chars:  # solid   = one-way platform   ~ water/pit
// Entity chars: P start  K compadre (checkpoint)  B boss spawn  X patana crossing
//   M mango  H mangú (heal)  R ráfaga  C coco  U plátano (superpower)  V habichuelas con dulce (1 vida)
//   E cangrejo  T motorista  S águila  Q coquero  O concho  G guaguita
//   D Firulay (dog that joins you)  A abuela (feeds you)  N vecino at his colmado (gives a power-up)

export const TILE = 32;
export const VIEW_W = 640;
export const VIEW_H = 384;
export const ROWS = 12;
export const ARENA_COLS = VIEW_W / TILE; // a boss arena is exactly one screen wide

class Builder {
  constructor(width) {
    this.width = width;
    this.grid = Array.from({ length: ROWS }, (_, r) => Array(width).fill(r >= 10 ? '#' : ' '));
  }
  set(c, r, ch) {
    if (c >= 0 && c < this.width && r >= 0 && r < ROWS) this.grid[r][c] = ch;
    return this;
  }
  pit(c, n) {
    for (let i = 0; i < n; i++) this.set(c + i, 10, '~').set(c + i, 11, '~');
    return this;
  }
  solid(c, r, w, h) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) this.set(c + x, r + y, '#');
    return this;
  }
  plat(c, r, w) {
    for (let x = 0; x < w; x++) this.set(c + x, r, '=');
    return this;
  }
  row(c, r, n, ch = 'M', step = 1) {
    for (let i = 0; i < n; i++) this.set(c + i * step, r, ch);
    return this;
  }
  // a small arc of mangos, nice over pits
  arc(c, r, n) {
    for (let i = 0; i < n; i++) {
      const lift = Math.round(Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 2);
      this.set(c + i, r - lift, 'M');
    }
    return this;
  }
  rows() {
    return this.grid.map((row) => row.join(''));
  }
}

// Each district ends in a flat, enclosed sound-system battle, then a rival duel.
// F = cigua drone, J = jumping tambora, L = cane roller, Y = sound system.
function district(end, checkpoint) {
  return new Builder(end+ARENA_COLS).set(2,9,'P').set(checkpoint,9,'K')
    .set(checkpoint+4,9,'A').set(end-23,9,'N').set(end-18,8,'H')
    .plat(end-17,7,4).row(end-17,6,4).plat(end-11,5,4)
    .set(end-10,4,'H').set(end-5,9,'Y').set(end+14,9,'B');
}

function bay() {
  const b=district(124,53);
  b.row(5,8,4).set(9,9,'D').set(14,9,'E').plat(11,7,5).row(11,6,5);
  b.plat(17,5,4).set(19,4,'R').pit(20,3).arc(19,8,5).set(25,9,'J');
  b.plat(27,8,3).solid(30,5,4,5).row(30,4,4).set(32,4,'V');
  b.plat(36,7,4).set(40,5,'F').pit(37,6).plat(41,8,2).set(46,9,'E').set(49,8,'H');
  b.plat(59,7,5).set(60,9,'X').set(64,9,'T').plat(65,4,4).set(66,3,'U');
  b.pit(70,12).plat(71,8,3).plat(76,6,3).plat(81,8,3).row(76,5,3);
  b.set(86,9,'J').solid(89,8,4,2).set(91,7,'Q').plat(94,5,3).set(95,4,'C');
  return b.rows();
}
function wharf() {
  const b=district(142,63);
  b.row(5,8,4).set(10,9,'D').set(16,9,'O').plat(12,7,5).set(14,6,'C');
  b.pit(20,19).plat(21,8,4).plat(27,6,4).plat(33,8,4).row(21,7,4).row(33,7,4);
  b.plat(32,3,3).set(33,2,'V').set(39,5,'F').set(44,9,'J');
  b.solid(47,8,4,2).solid(51,6,5,4).set(54,5,'Q').row(47,7,4).set(59,8,'H');
  b.set(71,9,'X').plat(70,7,5).plat(76,5,4).row(76,4,4).set(74,9,'G').set(82,9,'T');
  b.pit(86,22).plat(87,8,3).plat(92,6,3).plat(98,4,4).plat(97,8,3).plat(103,7,4);
  b.set(99,3,'U').row(92,5,3).row(103,6,4).set(110,5,'F').set(114,9,'L');
  return b.rows();
}
function mill() {
  const b=district(154,68);
  b.set(7,9,'D').row(8,8,4).plat(10,7,4).plat(15,5,4).set(16,4,'R').set(17,9,'L');
  b.solid(22,8,3,2).solid(25,6,4,4).solid(29,4,4,6).set(31,3,'V');
  b.pit(35,9).plat(36,6,3).plat(41,8,3).set(45,4,'F').set(47,9,'J');
  b.set(50,9,'X').plat(49,7,4).plat(55,4,3).set(56,3,'U').set(59,9,'O').set(64,8,'H');
  b.plat(75,7,4).solid(80,5,4,5).set(82,4,'Q').pit(85,7).plat(87,7,3).row(87,6,3);
  b.set(95,9,'L').plat(97,7,3).row(97,6,3).plat(102,4,5).set(104,3,'C');
  b.set(106,9,'T').set(112,9,'J').pit(115,10).plat(116,8,3).plat(121,6,3).set(127,5,'F');
  return b.rows();
}
function roofs() {
  const b=district(162,74);
  b.set(8,9,'D').plat(7,7,4).row(7,6,4).solid(13,5,6,5).set(16,4,'C');
  b.pit(20,7).plat(22,7,3).solid(27,8,5,2).set(30,7,'J').solid(32,6,4,4);
  b.plat(37,4,4).set(39,3,'V').set(43,9,'G').set(47,5,'F').plat(45,7,4);
  b.solid(51,8,4,2).solid(55,5,6,5).row(56,4,4).set(59,4,'Q');
  b.plat(63,7,4).set(66,9,'T').set(70,8,'H');
  b.set(81,9,'X').plat(80,7,5).set(85,9,'O').plat(87,4,3).set(88,3,'U');
  b.pit(91,15).plat(92,8,3).plat(97,6,3).plat(102,4,3).row(97,5,3);
  b.solid(107,6,6,4).set(111,5,'J').set(117,9,'L').plat(116,4,4).set(118,3,'R');
  b.solid(123,8,4,2).solid(127,5,5,5).set(130,4,'Q').set(136,9,'S');
  return b.rows();
}
function polls() {
  const b=district(174,78);
  b.row(5,8,4).set(10,9,'D').set(16,9,'G').plat(12,7,4).plat(18,4,4).set(20,3,'U');
  b.set(23,9,'X').plat(24,7,4).set(30,9,'O').set(34,9,'J');
  b.pit(38,16).plat(39,8,3).plat(44,5,4).plat(50,7,3).row(44,4,4).set(55,5,'F');
  b.set(58,9,'L').plat(60,7,3).solid(64,5,6,5).set(67,4,'V').set(73,8,'H');
  b.plat(85,7,5).set(87,6,'C').set(91,9,'T').set(97,9,'G').plat(95,4,6).row(95,3,6);
  b.solid(104,8,3,2).solid(107,6,3,4).solid(110,4,5,6).set(113,3,'Q');
  b.pit(116,16).plat(118,6,3).plat(123,8,3).plat(128,6,3).set(125,4,'F');
  b.set(135,9,'X').plat(134,7,4).set(140,9,'L').plat(141,5,4).set(143,4,'R').set(147,9,'S');
  return b.rows();
}
function tower() {
  const b=district(188,85);
  b.set(7,9,'D').row(8,8,3).set(13,9,'J').plat(11,7,4).set(14,6,'R');
  b.pit(17,22).plat(18,8,3).plat(23,6,3).plat(28,4,3).plat(33,7,4);
  b.row(23,5,3).row(28,3,3).set(38,5,'F').set(43,9,'L');
  b.plat(45,7,3).solid(49,5,4,5).set(51,4,'C').pit(54,7).plat(56,7,3);
  b.set(64,9,'X').plat(63,7,5).set(70,9,'T').plat(70,4,4).set(72,3,'V').set(76,9,'G').set(81,8,'H');
  b.solid(93,8,4,2).solid(97,6,4,4).solid(101,4,4,6).set(103,3,'Q');
  b.pit(105,21).plat(107,6,4).plat(113,8,3).plat(118,5,4).plat(124,7,3);
  b.set(114,4,'F').set(120,4,'U').set(131,9,'L').set(137,9,'J');
  b.plat(136,7,4).plat(142,5,3).solid(147,4,4,6).row(147,3,4);
  b.pit(151,9).plat(153,6,3).plat(158,8,3).set(162,5,'F');
  return b.rows();
}
export const LEVELS = [
  {name:'RAÍCES TAÍNAS', sub:'Origen a 1503', theme:'hills', backdrop:'batey', bossName:'SÍNDICA CHICHA', rows:bay()},
  {name:'DOS COLONIAS', sub:'1521–1822', theme:'sea', backdrop:'colonia', bossName:'DON ARANCEL', rows:wharf()},
  {name:'LA REPÚBLICA', sub:'1824–1865', theme:'hills', backdrop:'patria', bossName:'MÍSTER CAÑA', rows:mill()},
  {name:'BAJO CONTROL', sub:'1907–1961', theme:'hills', backdrop:'mill', bossName:'YARI PRIMICIA', rows:roofs()},
  {name:'CALLE Y URNAS', sub:'1961–1978', theme:'city', backdrop:'palace', bossName:'SENADOR SOBRÓN', rows:polls()},
  {name:'PAN Y CIRCO', sub:'1980–2026', theme:'hills', backdrop:'tower', bossName:'DJ BOCINA', rows:tower()},
];
const ITEM_SIZE = { M: 18, H: 24, R: 24, C: 24, U: 26, V: 24 };
const FRIEND_SIZE = { D: [40, 26], A: [40, 46], N: [30, 48] };

// Turns a stage into collision tiles plus spawned entities.
export function parseLevel(def) {
  const grid = def.rows.map((row) => row.split(''));
  addSector(grid,LEVELS.indexOf(def));
  const width = grid[0].length;
  const out = { def, cols: width, rows: ROWS, player: null, checkpoint: null, bossSpawn: null, items: [], spawns: [], friends: [], patanas: [] };

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < width; c++) {
      const ch = grid[r][c];
      const x = c * TILE;
      const y = r * TILE;
      if (ch === 'P') out.player = { x: x + 7, y: y + TILE - 40 };
      else if (ch === 'K') out.checkpoint = { x: x - 6, y: y + TILE - 46, w: 44, h: 46, on: false };
      else if (ch === 'X') out.patanas.push({ triggerX: x, fired: false });
      else if (FRIEND_SIZE[ch]) {
        const [w, h] = FRIEND_SIZE[ch];
        out.friends.push({ type: ch, x: x + (TILE - w) / 2, y: y + TILE - h, w, h, used: false });
      }
      else if (ch === 'B') out.bossSpawn = { x, y: y + TILE };
      else if (ITEM_SIZE[ch]) {
        const s = ITEM_SIZE[ch];
        out.items.push({ type: ch, x: x + (TILE - s) / 2, y: y + (TILE - s) / 2, w: s, h: s, taken: false });
      } else if ('ETSQOGFJLY'.includes(ch)) out.spawns.push({ type: ch, x, y });
      else continue;
      grid[r][c] = ' ';
    }
  }
  // Modern vehicles only enter the timeline in the twentieth century.
  if(LEVELS.indexOf(def)>=0 && LEVELS.indexOf(def)<3) {
    out.patanas=[];
    const replace={T:'J',O:'E',G:'Q'};
    for(const spawn of out.spawns) spawn.type=replace[spawn.type]||spawn.type;
  }
  out.tiles = grid.map((row) => row.join(''));
  out.arenaStart = (width - ARENA_COLS) * TILE;
  return out;
}
