import { plan, rng } from './engine.js';

export const POINTER_MOVE_MS = 180;
export const POINTER_REST_MS = 180;
export const POINTER_RETURN_MS = 250;

const MAP_POINT = [259, 185];
const windowPoint = (lane) => [200 + lane * 300, 575];
const ease = (p) => { const t = Math.min(1, Math.max(0, p)); return t * t * (3 - 2 * t); };
const between = (from, to, p) => {
  const t = ease(p);
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
};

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
      : wave.appear + 200 + Math.floor(random() * 81);

    return { ...wave, moveAt, clickAt: Math.max(wave.appear + delay, moveAt + POINTER_MOVE_MS) };
  });
}

export function demoPointer(decisions, now) {
  for (const decision of decisions) {
    if (decision.kind === 'cat' || decision.clickAt === null || decision.moveAt === null) continue;

    const target = windowPoint(decision.lane);
    const arrivedAt = decision.moveAt + POINTER_MOVE_MS;
    const returnAt = decision.clickAt + POINTER_REST_MS;
    if (now < decision.moveAt) continue;
    if (now < arrivedAt) return between(MAP_POINT, target, (now - decision.moveAt) / POINTER_MOVE_MS);
    if (now < returnAt) return target;
    if (now < returnAt + POINTER_RETURN_MS) {
      return between(target, MAP_POINT, (now - returnAt) / POINTER_RETURN_MS);
    }
  }
  return MAP_POINT;
}
