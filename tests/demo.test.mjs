import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../js/engine.js';
import { demoDecisions, demoPointer, POINTER_MOVE_MS, POINTER_REST_MS, POINTER_RETURN_MS } from '../js/demo.js';

const seeds = Array.from({ length: 150 }, (_, i) => i * 7919 + 1);

function playDemo(seed) {
  const game = createGame(seed);
  const decisions = demoDecisions(seed, game.waves);
  for (const decision of decisions) {
    if (decision.clickAt === null) game.step(decision.leave);
    else game.click(decision.lane, decision.clickAt);
  }
  game.step(1e9);
  return { results: game.results, stats: game.stats() };
}

test('the demo catches most raccoons and never clicks a cat over many seeds', () => {
  for (const seed of seeds) {
    const game = createGame(seed);
    const decisions = demoDecisions(seed, game.waves);
    const { stats } = playDemo(seed);
    assert.ok(stats.caught >= Math.ceil(stats.raccoons * 0.8), `seed ${seed}: ${stats.caught}/${stats.raccoons}`);
    assert.equal(stats.catsHit, 0, `seed ${seed}`);
    for (const decision of decisions) {
      if (decision.kind === 'cat') assert.equal(decision.clickAt, null);
      else {
        assert.ok(decision.clickAt < decision.leave);
        if (decision.kind === 'mapped') assert.ok(decision.moveAt + 180 < decision.appear);
      }
    }
  }
});

test('the demo makes the same decisions and gets the same result for a seed', () => {
  assert.deepEqual(playDemo(42), playDemo(42));
});

test('dark raccoons get human reaction time and clicks wait for the pointer', () => {
  for (const seed of seeds) {
    const game = createGame(seed);
    for (const decision of demoDecisions(seed, game.waves)) {
      if (decision.kind === 'dark') {
        assert.ok(decision.moveAt - decision.appear >= 200, `seed ${seed}: moved too soon`);
        assert.ok(decision.moveAt - decision.appear <= 280, `seed ${seed}: moved too late`);
      }
      if (decision.clickAt !== null) {
        assert.ok(decision.clickAt >= decision.moveAt + POINTER_MOVE_MS, `seed ${seed}: clicked before arrival`);
      }
    }
  }
});

test('the demo pointer moves smoothly and is at the clicked window', () => {
  for (const seed of seeds.slice(0, 80)) {
    const game = createGame(seed);
    const decisions = demoDecisions(seed, game.waves);
    const last = decisions.at(-1);
    const end = last.clickAt === null ? last.leave : last.clickAt + POINTER_REST_MS + POINTER_RETURN_MS;
    let previous = demoPointer(decisions, 0);
    for (let now = 16; now <= end; now += 16) {
      const current = demoPointer(decisions, now);
      assert.ok(Math.hypot(current[0] - previous[0], current[1] - previous[1]) <= 170,
        `seed ${seed}: pointer jumped at ${now}ms`);
      previous = current;
    }
    for (const decision of decisions) {
      if (decision.clickAt === null) continue;
      const [x, y] = demoPointer(decisions, decision.clickAt);
      const center = 200 + decision.lane * 300;
      assert.ok(x >= center - 110 && x <= center + 110 && y >= 430 && y <= 700,
        `seed ${seed}: pointer missed window ${decision.lane} at ${decision.clickAt}ms`);
    }
    for (const decision of decisions) {
      if (decision.kind !== 'cat') continue;
      for (let now = decision.appear; now < decision.leave; now += 16) {
        assert.deepEqual(demoPointer(decisions, now), [259, 185], `seed ${seed}: pointer moved during a cat visit`);
      }
    }
  }
});
