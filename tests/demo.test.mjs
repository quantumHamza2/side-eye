import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../js/engine.js';
import { demoDecisions } from '../js/demo.js';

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