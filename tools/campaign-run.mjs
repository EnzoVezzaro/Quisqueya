// Headless campaign continuity check. It advances only after the game emits
// "end". No checkpoint loading, equipment edits, invulnerability or warps.
// The app's menus, scene timers, rendering and physical devices are outside
// this check. The 60 Hz clock measures simulated play, never browser FPS.
import { areas } from '../src/isla.js';
import { chapters } from '../src/libro.js';
import { campaign } from '../src/siglos.js';
import { create, update } from '../src/conuco.js';
import { chapter, catalog } from '../src/forja.js';
import { browserReplay } from '../tests/browserReplay.js';

const options = new Set(process.argv.slice(2));
for (const arg of options) {
  if (!['--json', '--ridge'].includes(arg)) throw new Error('Unknown option ' + arg);
}
const route = options.has('--ridge') ? 'ridge' : 'boat';
const controls = browserReplay(route);
const stages = [...areas, ...campaign(chapters)];
const hz = 60;
const seconds = ticks => Number((ticks / hz).toFixed(2));
const count = mask => mask.toString(2).split('1').length - 1;
const runs = [];

function play(g) {
  const row = {
    area: g.zone + 1, chapter: chapter(g.zone), name: g.area.name[0], ticks: 0,
    cleared: false, heartHits: 0, healed: 0, absorbed: 0, falls: [], minHealth: g.health,
    attempts: 0, missedWindows: 0, bonuses: 0, viral: 0, quick: 0, charged: 0,
    jumps: 0, dashes: 0, secondDashes: 0, eliteClears: 0,
  };
  const events = {bonus: 'bonuses', buzz: 'viral', eat: 'absorbed',
    rare: 'eliteClears', quickShot: 'quick', chargedShot: 'charged', jump: 'jumps',
    dash: 'dashes', second: 'secondDashes'};
  const emit = type => {
    if (type === 'end') row.cleared = true;
    else if (type === 'fall') row.falls.push({
      at: seconds(row.ticks), x: Math.round(g.p.x), y: Math.round(g.p.y)
    });
    else if (Object.hasOwn(events, type)) row[events[type]]++;
  };
  for (let frame = 0; frame < 180 * hz && !row.cleared; frame++) {
    const [held, pressed] = controls(g);
    const health = g.health, encounter = g.boss || g.scales || g.council;
    const state = encounter?.state;
    row.ticks++;
    update(g, 1 / hz, held, pressed, emit);
    // Net reductions are a conservative count if a pickup restores HP in
    // the same frame. "hit" alone can also be emitted by an enemy being hit.
    row.heartHits += Math.max(0, health - g.health);
    row.healed += Math.max(0, g.health - health);
    row.minHealth = Math.min(row.minHealth, g.health);
    const current = g.boss || g.scales || g.council;
    if (current && current !== encounter) row.attempts++;
    if (current && current.state !== state &&
        (current.state === 'miss' || current.state === 'rest')) row.missedWindows++;
  }
  row.seconds = seconds(row.ticks);
  row.finalHealth = g.health;
  row.objectives = count(g.bits);
  row.checkpoint = g.checkpoint;
  row.discovered = Boolean(g.archive & (1 << g.zone));
  row.totalArchive = count(g.archive);
  row.weapon = catalog[g.gear.weapon][0];
  row.stock = [...g.gear.stock];
  if (g.route) row.route = g.route;
  if (g.round) row.rescues = g.round;
  if (g.seals) row.seals = g.seals;
  if (g.council) row.publications = g.council.progress.filter(n => n >= 1).length;
  if (!row.cleared) row.stall = {
    x: Math.round(g.p.x), y: Math.round(g.p.y), remaining: g.goals.filter(q => !(g.bits & q.bit)).map(q => q.x),
    encounter: g.boss?.state || g.scales?.state || g.council?.desk
  };
  return row;
}

let carry = {};
for (const [zone, area] of stages.entries()) {
  const g = create(area, zone, carry);
  const row = play(g);
  runs.push(row);
  if (!row.cleared) break;
  // Same handoff as advanceZone in src/antes.js.
  carry = { archive: g.archive, fruit: g.fruit, gear: g.gear };
}

const sum = key => runs.reduce((total, row) => total + row[key], 0);
const last = runs.at(-1);
const summary = {
  route, cleared: runs.filter(row => row.cleared).length, objectives: sum('objectives'),
  archive: last.totalArchive, seconds: seconds(sum('ticks')), heartHits: sum('heartHits'),
  healed: sum('healed'), absorbed: sum('absorbed'), falls: runs.flatMap(row => row.falls).length,
  attempts: sum('attempts'), missedWindows: sum('missedWindows'), eliteClears: sum('eliteClears'),
  jumps: sum('jumps'), dashes: sum('dashes'), secondDashes: sum('secondDashes'),
  quick: sum('quick'), charged: sum('charged'), bonuses: sum('bonuses'), viral: sum('viral'),
  stock: last.stock, weapons: [...new Set(runs.map(row => row.weapon))]
};
const complete = stages.length === 30 && last.chapter === 25 && summary.cleared === stages.length &&
  runs.every(row => row.objectives === 6 && row.discovered && row.checkpoint) &&
  summary.archive === stages.length && runs[5].rescues === 4 && runs[6].route === route &&
  runs[6].seals === 3 && last.publications === 3;
if (options.has('--json')) {
  console.log(JSON.stringify({complete, summary, runs}, null, 2));
} else {
  console.table(runs.map(({chapter, name, seconds, heartHits, minHealth, falls, attempts, missedWindows,
    totalArchive, objectives, bonuses, cleared}) => ({
    chapter, name, seconds, heartHits, minHealth, falls: falls.length, attempts, missedWindows,
    totalArchive, objectives, bonuses, cleared
  })));
  console.log({complete, summary});
  if (!complete) console.error('Incomplete input trace or milestone check', last);
}
if (!complete) process.exitCode = 1;
