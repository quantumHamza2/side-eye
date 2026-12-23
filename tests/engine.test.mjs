import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, plan, multiplier, roundLength, LANES, WAVES, LOCK } from '../js/engine.js';

const seeds = Array.from({ length: 300 }, (_, i) => i * 7919 + 1);

test('every round has the same mix, the same speeds and the same length', () => {
  const shape = (s) => plan(s).map((w) => [w.lead, w.stay, w.start]);
  const first = JSON.stringify(shape(1));
  for (const s of seeds) {
    const p = plan(s);
    assert.equal(p.length, WAVES);
    assert.equal(p.filter((w) => w.kind === 'dark').length, 5);
    assert.equal(p.filter((w) => w.kind === 'cat').length, 5);
    assert.equal(JSON.stringify(shape(s)), first);
  }
});

test('a round is under one minute', () => assert.ok(roundLength < 60000, `${roundLength}`));

test('windows are valid, never repeat back to back, and all get used', () => {
  for (const s of seeds) {
    const lanes = plan(s).map((w) => w.lane);
    assert.ok(lanes.every((l) => Number.isInteger(l) && l >= 0 && l < LANES));
    assert.ok(lanes.every((l, i) => i === 0 || l !== lanes[i - 1]));
    assert.equal(new Set(lanes).size, LANES);
  }
});

test('the first three visitors are always raccoons on the map', () => {
  for (const s of seeds) assert.deepEqual(plan(s).slice(0, 3).map((w) => w.kind), ['mapped', 'mapped', 'mapped']);
});

test('different seeds give different rounds and one seed repeats exactly', () => {
  const key = (s) => plan(s).map((w) => w.kind[0] + w.lane).join('');
  assert.equal(new Set(seeds.map(key)).size, seeds.length);
  assert.equal(key(42), key(42));
});

test('a faster catch is worth more', () => {
  const at = (ms) => { const g = createGame(3); const w = g.waves[0]; return g.click(w.lane, w.appear + ms).find((e) => e.type === 'caught').points; };
  assert.equal(at(0), 200);
  assert.equal(at(300), 150);
  assert.equal(at(700), 100);
});

test('clicking before the raccoon shows is a miss, even at the right window', () => {
  const g = createGame(3); const w = g.waves[0];
  assert.equal(g.click(w.lane, w.appear - 1).at(-1).type, 'miss');
  assert.equal(g.score, 0);
});

test('hammering the right window loses to waiting for it', () => {
  const g = createGame(5);
  for (let t = 0; !g.over; t += 40) g.click(g.waves[g.index].lane, t);
  const calm = createGame(5);
  for (const w of calm.waves) if (w.kind !== 'cat') calm.click(w.lane, w.appear + 250);
  calm.step(1e9);
  assert.ok(g.score < calm.score / 2, `${g.score} against ${calm.score}`);
});

test('a wrong click blocks clicks for a moment, then clears', () => {
  const g = createGame(3); const w = g.waves[0];
  g.click(null, w.appear);
  assert.equal(g.click(w.lane, w.appear + LOCK - 1).length, 0);
  assert.equal(g.click(w.lane, w.appear + LOCK).at(-1).type, 'caught');
});

test('hitting a cat costs points and the streak, but never goes below zero', () => {
  const seed = seeds.find((s) => plan(s)[3].kind === 'cat');
  const g = createGame(seed); const c = g.waves[3];
  const e = g.click(c.lane, c.appear + 100);
  assert.equal(e.at(-1).type, 'catHit');
  assert.equal(g.score, 0);
  assert.equal(g.streak, 0);
});

test('leaving a cat alone pays and keeps the streak', () => {
  const seed = seeds.find((s) => plan(s)[3].kind === 'cat');
  const g = createGame(seed);
  for (const w of g.waves.slice(0, 3)) g.click(w.lane, w.appear + 100);
  const before = g.score;
  g.step(g.waves[3].leave);
  assert.equal(g.score, before + 50);
  assert.equal(g.streak, 3);
});

test('the multiplier goes up every five and stops at four', () => {
  assert.deepEqual([0, 4, 5, 10, 15, 99].map(multiplier), [1, 1, 2, 3, 4, 4]);
});

test('one very late frame gives the same result as many small ones', () => {
  const a = createGame(9); a.step(1e9);
  const b = createGame(9); for (let t = 0; t < 80000; t += 16) b.step(t);
  assert.deepEqual(a.results, b.results);
  assert.ok(a.over && b.over);
});

test('nothing changes after the round is over', () => {
  const g = createGame(9); g.step(1e9); const s = g.score;
  assert.deepEqual(g.click(0, 2e9), []);
  assert.equal(g.score, s);
});

test('the time the map saves is the difference of the two middle times', () => {
  const g = createGame(11);
  for (const w of g.waves) if (w.kind !== 'cat') g.click(w.lane, w.appear + (w.kind === 'dark' ? 420 : 200));
  g.step(1e9);
  const s = g.stats();
  assert.equal(s.saved, 220);
  assert.equal(s.caught, s.raccoons);
});

test('it says nothing about the map when there is too little to compare', () => {
  const g = createGame(11); g.step(1e9);
  assert.equal(g.stats().saved, null);
});

test('waiting at the right window is counted only when the pointer was there first', () => {
  const g = createGame(11); const [a, b] = g.waves;
  g.hover = a.lane; g.step(a.appear); g.click(a.lane, a.appear + 90);
  g.hover = a.lane; g.step(b.appear); g.hover = b.lane; g.click(b.lane, b.appear + 300);
  assert.equal(g.stats().ready, 1);
});
