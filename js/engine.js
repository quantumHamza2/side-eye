// Side Eye: game rules only. No drawing, no clock, no storage, so every rule can be tested in Node.
// Time is in milliseconds since the round began and is always passed in.

export const LANES = 5;
export const WAVES = 28;
export const GAP = 260;           // quiet time after a visitor leaves
export const LOCK = 300;          // a wrong click blocks clicking for this long
const MIX = { dark: 5, cat: 5 };  // the rest are raccoons that show on the map

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(list, rand) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Everyone gets the same number of each visitor and the same speeds. Only the order and the windows change,
// so people waiting in line cannot learn the round by watching.
export function plan(seed) {
  const rand = rng(seed);
  const opening = ['mapped', 'mapped', 'mapped'];
  const rest = shuffle([
    ...Array(MIX.dark).fill('dark'),
    ...Array(MIX.cat).fill('cat'),
    ...Array(WAVES - MIX.dark - MIX.cat - opening.length).fill('mapped'),
  ], rand);
  let lane = -1;
  let at = 500;
  return [...opening, ...rest].map((kind, i) => {
    const next = Math.floor(rand() * (LANES - (lane < 0 ? 0 : 1)));
    lane = lane >= 0 && next >= lane ? next + 1 : next; // never the same window twice running
    const pace = i / (WAVES - 1);
    const lead = Math.round(950 - 350 * pace);  // time on the map
    const stay = Math.round(1050 - 400 * pace); // time in the window
    const wave = { i, kind, lane, start: at, appear: at + lead, leave: at + lead + stay, lead, stay };
    at = wave.leave + GAP;
    return wave;
  });
}

const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export const multiplier = (streak) => Math.min(4, 1 + Math.floor(streak / 5));

export function createGame(seed) {
  const waves = plan(seed);
  const g = {
    waves, index: 0, score: 0, streak: 0, best: 0, over: false, lockedUntil: -1,
    hover: null, results: [], shown: false,
  };

  function finish(result, events) {
    const w = waves[g.index];
    g.results.push({ kind: w.kind, lane: w.lane, ...result });
    g.index += 1;
    g.shown = false;
    if (g.index === waves.length) {
      g.over = true;
      events.push({ type: 'over' });
    }
  }

  // Move the round on to time `now`. Safe to call late or with a long gap.
  g.step = (now) => {
    const events = [];
    while (!g.over) {
      const w = waves[g.index];
      if (!g.shown && now >= w.appear) {
        g.shown = true;
        g.ready = g.hover === w.lane;
        events.push({ type: 'appear', wave: w });
      }
      if (now < w.leave) break;
      if (w.kind === 'cat') {
        g.score += 50;
        events.push({ type: 'catSafe', wave: w, points: 50 });
        finish({ outcome: 'safe' }, events);
      } else {
        g.streak = 0;
        events.push({ type: 'escaped', wave: w });
        finish({ outcome: 'escaped' }, events);
      }
    }
    return events;
  };

  // A click on a window (0 to 4), or null for a click anywhere else.
  g.click = (lane, now) => {
    const events = g.step(now);
    if (g.over || now < g.lockedUntil) return events;
    const w = waves[g.index];
    if (g.shown && lane === w.lane) {
      if (w.kind === 'cat') {
        g.streak = 0;
        g.score = Math.max(0, g.score - 150);
        g.lockedUntil = now + LOCK;
        events.push({ type: 'catHit', wave: w, points: -150 });
        finish({ outcome: 'catHit' }, events);
      } else {
        const ms = now - w.appear;
        const times = multiplier(g.streak);
        const points = (100 + Math.round(100 * Math.max(0, 1 - ms / 600))) * times;
        g.score += points;
        g.streak += 1;
        g.best = Math.max(g.best, g.streak);
        events.push({ type: 'caught', wave: w, points, ms, times });
        finish({ outcome: 'caught', ms, ready: g.ready }, events);
      }
    } else {
      g.streak = 0;
      g.lockedUntil = now + LOCK;
      events.push({ type: 'miss', lane });
    }
    return events;
  };

  g.stats = () => {
    const raccoons = g.results.filter((r) => r.kind !== 'cat');
    const caught = raccoons.filter((r) => r.outcome === 'caught');
    const mapped = caught.filter((r) => r.kind === 'mapped');
    const dark = caught.filter((r) => r.kind === 'dark');
    const withMap = median(mapped.map((r) => r.ms));
    const without = median(dark.map((r) => r.ms));
    // Say nothing about the difference unless there is enough to compare.
    const enough = mapped.length >= 3 && dark.length >= 3;
    return {
      score: g.score,
      best: g.best,
      caught: caught.length,
      raccoons: raccoons.length,
      catsHit: g.results.filter((r) => r.outcome === 'catHit').length,
      cats: g.results.filter((r) => r.kind === 'cat').length,
      ready: mapped.filter((r) => r.ready).length,
      mappedTotal: raccoons.filter((r) => r.kind === 'mapped').length,
      withMap, without,
      saved: enough ? Math.round(without - withMap) : null,
    };
  };
  return g;
}

export const roundLength = (() => plan(1).at(-1).leave)();
