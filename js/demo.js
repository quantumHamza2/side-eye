import { plan, rng } from './engine.js';

export function demoDecisions(seed, waves = plan(seed)) {
  const random = rng((seed ^ 0x5eed1234) >>> 0);
  return waves.map((wave) => {
    if (wave.kind === 'cat') return { ...wave, moveAt: null, clickAt: null };

    const mapped = wave.kind === 'mapped';
    const late = random() < 0.18;
    const delay = late
      ? 440 + Math.floor(random() * 121)
      : mapped
        ? 145 + Math.floor(random() * 191)
        : 250 + Math.floor(random() * 171);
    const moveAt = mapped
      ? wave.appear - 250 - Math.floor(random() * 131)
      : wave.appear + 10 + Math.floor(random() * 41);

    return { ...wave, moveAt, clickAt: wave.appear + delay };
  });
}