import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COST_GROWTH, GENERATORS, OFFLINE_CAP_SECONDS, buyGenerator,
  createEconomy, generatorCost, normalizeEconomy, productionPerSecond,
  prestige, tickEconomy, unlockChapter,
} from '../src/economia.js';

test('generator costs compound by 15 percent and round up', () => {
  assert.equal(generatorCost('antenna', 0), 15);
  assert.equal(generatorCost('antenna', 1), 18);
  assert.equal(generatorCost('antenna', 2), 20);
  assert.equal(generatorCost('missing', 0), Infinity);
  assert.equal(COST_GROWTH, 1.15);
});

test('chapter completion unlocks generators without changing campaign progress', () => {
  let state = createEconomy(1_000);
  assert.equal(buyGenerator(state, 'antenna').reason, 'locked');
  state = unlockChapter(state, 1);
  state.ondas = 15;
  const bought = buyGenerator(state, 'antenna');
  assert.equal(bought.ok, true);
  assert.equal(bought.state.generators.antenna, 1);
  assert.equal(bought.state.ondas, 0);
  assert.equal(buyGenerator(bought.state, 'colmado').reason, 'locked');
});

test('passive production accumulates and offline gains are capped', () => {
  let state = createEconomy(1_000);
  state.generators.antenna = 2;
  const tick = tickEconomy(state, 11_000);
  assert.equal(tick.elapsed, 10);
  assert.equal(tick.earned, 2);
  assert.equal(tick.state.ondas, 2);
  const offline = tickEconomy(tick.state, 1_000 + (OFFLINE_CAP_SECONDS + 100) * 1000);
  assert.equal(offline.elapsed, OFFLINE_CAP_SECONDS);
});

test('legacy multiplier increases production after an opt-in prestige reset', () => {
  let state = createEconomy(1_000);
  state.completedChapters = GENERATORS.length;
  state.lifetimeOndas = 1_000_000;
  state.ondas = 50;
  state.generators.antenna = 3;
  const result = prestige(state);
  assert.equal(result.ok, true);
  assert.equal(result.state.legacy, 1);
  assert.equal(result.state.ondas, 0);
  assert.equal(result.state.generators.antenna, 0);
  const next = { ...result.state, generators: { ...result.state.generators, antenna: 1 } };
  assert.equal(productionPerSecond(next), 0.101);
});

test('save normalization rejects invalid values and preserves known generator ids only', () => {
  const state = normalizeEconomy({
    ondas: -10, lifetimeOndas: 20, legacy: 2.8, completedChapters: 99,
    generators: { antenna: 2.9, hacked: 100 },
  }, 123);
  assert.equal(state.ondas, 0);
  assert.equal(state.lifetimeOndas, 20);
  assert.equal(state.legacy, 2);
  assert.equal(state.completedChapters, 6);
  assert.equal(state.generators.antenna, 2);
  assert.equal(state.generators.hacked, undefined);
});
