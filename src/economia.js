/**
 * Optional incremental meta-progression for the Radio Barrio network.
 *
 * Pure functions: callers own persistence and decide when to tick. This keeps
 * the economy deterministic and testable without coupling it to the frame loop.
 * Main campaign progression remains playable without purchasing generators.
 */
export const ECONOMY_VERSION = 1;
export const OFFLINE_CAP_SECONDS = 8 * 60 * 60;
export const COST_GROWTH = 1.15;
export const LEGACY_BONUS = 0.01;

export const GENERATORS = Object.freeze([
  { id: 'antenna', name: 'Antena comunitaria', unlockChapter: 0, baseCost: 15, baseRate: 0.1 },
  { id: 'colmado', name: 'Bocina del colmado', unlockChapter: 1, baseCost: 100, baseRate: 0.8 },
  { id: 'guagua', name: 'Radio de guagua', unlockChapter: 2, baseCost: 1_100, baseRate: 5.5 },
  { id: 'batey', name: 'Red del batey', unlockChapter: 3, baseCost: 12_000, baseRate: 38 },
  { id: 'barrio', name: 'Emisora del barrio', unlockChapter: 4, baseCost: 130_000, baseRate: 260 },
  { id: 'isla', name: 'Red nacional', unlockChapter: 5, baseCost: 1_400_000, baseRate: 1_900 },
]);

const finiteNonNegative = value => Number.isFinite(value) && value >= 0 ? value : 0;
const integer = value => Math.max(0, Math.floor(finiteNonNegative(value)));

export function createEconomy(now = Date.now()) {
  return {
    version: ECONOMY_VERSION,
    ondas: 0,
    lifetimeOndas: 0,
    legacy: 0,
    completedChapters: 0,
    generators: Object.fromEntries(GENERATORS.map(item => [item.id, 0])),
    lastTick: Number.isFinite(now) ? now : 0,
  };
}

export function normalizeEconomy(input, now = Date.now()) {
  const clean = createEconomy(now);
  if (!input || typeof input !== 'object') return clean;
  clean.ondas = finiteNonNegative(input.ondas);
  clean.lifetimeOndas = Math.max(clean.ondas, finiteNonNegative(input.lifetimeOndas));
  clean.legacy = integer(input.legacy);
  clean.completedChapters = Math.min(GENERATORS.length, integer(input.completedChapters));
  for (const item of GENERATORS) clean.generators[item.id] = integer(input.generators?.[item.id]);
  clean.lastTick = Number.isFinite(input.lastTick) && input.lastTick >= 0 ? input.lastTick : clean.lastTick;
  return clean;
}

export function generatorCost(id, owned = 0) {
  const item = GENERATORS.find(entry => entry.id === id);
  if (!item) return Infinity;
  const count = integer(owned);
  return Math.ceil(item.baseCost * COST_GROWTH ** count);
}

export function productionPerSecond(state) {
  const economy = normalizeEconomy(state, state?.lastTick);
  const raw = GENERATORS.reduce((sum, item) => sum + item.baseRate * economy.generators[item.id], 0);
  return raw * (1 + economy.legacy * LEGACY_BONUS);
}

export function tickEconomy(input, now = Date.now()) {
  const state = normalizeEconomy(input, now);
  const elapsed = Math.min(OFFLINE_CAP_SECONDS, Math.max(0, (now - state.lastTick) / 1000));
  const earned = productionPerSecond(state) * elapsed;
  state.ondas += earned;
  state.lifetimeOndas += earned;
  state.lastTick = Math.max(state.lastTick, now);
  return { state, earned, elapsed };
}

export function unlockChapter(input, completedChapters) {
  const state = normalizeEconomy(input, input?.lastTick);
  state.completedChapters = Math.max(
    state.completedChapters,
    Math.min(GENERATORS.length, integer(completedChapters)),
  );
  return state;
}

export function buyGenerator(input, id) {
  const state = normalizeEconomy(input, input?.lastTick);
  const item = GENERATORS.find(entry => entry.id === id);
  if (!item) return { ok: false, reason: 'unknown-generator', state };
  if (state.completedChapters <= item.unlockChapter) return { ok: false, reason: 'locked', state };
  const cost = generatorCost(id, state.generators[id]);
  if (state.ondas < cost) return { ok: false, reason: 'insufficient-ondas', cost, state };
  state.ondas -= cost;
  state.generators[id] += 1;
  return { ok: true, cost, state };
}

/**
 * Prestige exchanges a completed six-chapter run for permanent +1% production.
 * It is deliberately opt-in and never required to unlock campaign chapters.
 */
export function prestige(input) {
  const state = normalizeEconomy(input, input?.lastTick);
  if (state.completedChapters < GENERATORS.length) return { ok: false, reason: 'campaign-incomplete', state };
  if (state.lifetimeOndas < 1_000_000) return { ok: false, reason: 'threshold', threshold: 1_000_000, state };
  state.legacy += 1;
  state.ondas = 0;
  state.generators = Object.fromEntries(GENERATORS.map(item => [item.id, 0]));
  state.lastTick = Date.now();
  return { ok: true, state };
}
