// All artwork is drawn here in code. Nothing is loaded, so there is nothing to license and nothing to wait for.
import { LANES } from './engine.js';

export const W = 1600;
export const H = 900;
export const C = {
  night: '#17233f', wall: '#e9dcc3', wallShade: '#d6c4a2', frame: '#7a3e2b', inside: '#26304d',
  fur: '#8f97a8', furDark: '#3b4256', cat: '#e8883a', catDark: '#b85f1c', cream: '#fff6e3',
  ink: '#1b2136', danger: '#e2412e', safe: '#1f8f7a', gold: '#f6b93b',
};
const FONT = '"Arial Rounded MT Bold", ui-rounded, "Nunito", "Trebuchet MS", sans-serif';

const WIN = { w: 220, h: 270, y: 430 };
export const laneX = (l) => 200 + l * 300;
export const laneAt = (x, y) => {
  if (y < WIN.y - 30 || y > WIN.y + WIN.h + 40) return null;
  for (let l = 0; l < LANES; l++) if (Math.abs(x - laneX(l)) <= WIN.w / 2 + 15) return l;
  return null;
};

const MAP = { x: 44, y: 40, w: 430, h: 270 };
const mapLane = (l) => MAP.x + 55 + l * 80;

const box = (c, x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); };
const blob = (c, x, y, rx, ry, fill, turn = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.fillStyle = fill; c.fill(); };
const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill(); };
const text = (c, s, x, y, size, fill, align = 'left') => { c.font = `${size}px ${FONT}`; c.textAlign = align; c.fillStyle = fill; c.fillText(s, x, y); };

// Where a dot is on the map: along the pipe, then down to its window.
export function onPath(lane, p) {
  const top = MAP.y + 78, turn = MAP.y + 140, end = MAP.y + 226;
  const x0 = mapLane(2), x1 = mapLane(lane);
  const legs = [turn - top, Math.abs(x1 - x0), end - turn];
  let d = Math.min(1, Math.max(0, p)) * (legs[0] + legs[1] + legs[2]);
  if (d <= legs[0]) return [x0, top + d];
  d -= legs[0];
  if (d <= legs[1]) return [x0 + Math.sign(x1 - x0) * d, turn];
  return [x1, turn + d - legs[1]];
}

function marker(c, kind, x, y, s) {
  if (kind === 'cat') { blob(c, x, y, s, s, C.safe); blob(c, x, y, s * 0.42, s * 0.42, C.cream); }
  else poly(c, [[x, y - s * 1.2], [x + s * 1.15, y + s * 0.85], [x - s * 1.15, y + s * 0.85]], C.danger);
}

export function raccoon(c, x, y, s, look = -1, dizzy = false) {
  c.save(); c.translate(x, y); c.scale(s, s);
  blob(c, 0, 118, 74, 70, C.fur);
  blob(c, 0, 128, 44, 56, '#c3c8d3');
  for (const d of [-1, 1]) { blob(c, d * 56, -52, 25, 27, C.furDark, d * 0.4); blob(c, d * 55, -47, 13, 15, '#c3c8d3', d * 0.4); }
  blob(c, 0, 0, 86, 70, C.fur);
  poly(c, [[-13, -68], [13, -68], [7, 0], [-7, 0]], C.furDark);
  for (const d of [-1, 1]) {
    blob(c, d * 40, -20, 38, 11, C.cream, d * 0.28);
    blob(c, d * 40, 7, 41, 24, C.furDark, d * 0.34);
    if (dizzy) {
      c.strokeStyle = C.cream; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath();
      c.moveTo(d * 36 - 10, -5); c.lineTo(d * 36 + 10, 15); c.moveTo(d * 36 + 10, -5); c.lineTo(d * 36 - 10, 15); c.stroke();
    } else {
      blob(c, d * 36, 5, 17, 15, C.cream);
      blob(c, d * 36 + look * 9, 6, 8, 9, C.ink);
      c.save(); c.beginPath(); c.rect(d * 36 - 20, -14, 40, 13); c.clip(); blob(c, d * 36, 4, 19, 17, C.furDark); c.restore();
    }
  }
  blob(c, 0, 37, 34, 25, C.cream);
  blob(c, 0, 25, 14, 10, C.ink);
  c.strokeStyle = C.ink; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(8, 32, 15, 0.7, 1.9); c.stroke();
  c.restore();
}

export function cat(c, x, y, s, cross = false) {
  c.save(); c.translate(x, y); c.scale(s, s);
  blob(c, 0, 118, 66, 70, C.cat);
  blob(c, 0, 128, 34, 54, C.cream);
  for (const d of [-1, 1]) { poly(c, [[d * 78, -14], [d * 66, -92], [d * 18, -56]], C.cat); poly(c, [[d * 67, -28], [d * 61, -72], [d * 32, -52]], '#f6c9a0'); }
  blob(c, 0, 0, 80, 66, C.cat);
  for (const dx of [-22, 0, 22]) box(c, dx - 5, -64, 10, dx ? 24 : 34, 5, C.catDark);
  for (const d of [-1, 1]) {
    blob(c, d * 33, 0, 17, cross ? 9 : 19, C.cream); blob(c, d * 33, 1, 7, cross ? 8 : 15, C.ink);
    c.strokeStyle = C.cream; c.lineWidth = 3;
    for (const k of [-1, 1]) { c.beginPath(); c.moveTo(d * 42, 30 + k * 5); c.lineTo(d * 92, 28 + k * 13); c.stroke(); }
  }
  blob(c, 0, 33, 26, 18, C.cream);
  poly(c, [[-9, 22], [9, 22], [0, 32]], '#d4546a');
  box(c, -40, 62, 80, 14, 7, C.safe); blob(c, 0, 79, 11, 11, C.gold);
  c.restore();
}

export function scene(c, s) {
  const { game: g, now, hover, pops, still, demo, demoAction } = s;
  box(c, -400, -300, W + 800, H + 600, 0, C.night);
  // sky
  for (let i = 0; i < 34; i++) blob(c, (i * 379) % W, 20 + ((i * 97) % 290), i % 4 ? 2 : 3.4, i % 4 ? 2 : 3.4, '#8fa0c8');
  blob(c, 1050, 170, 58, 58, C.gold); blob(c, 1076, 156, 50, 50, C.night);
  // the snack shop
  box(c, -400, 370, W + 800, 800, 0, C.wall);
  box(c, -400, 350, W + 800, 32, 0, C.frame);
  for (let r = 0; r < 6; r++) for (let i = 0; i < 12; i++) box(c, i * 150 + (r % 2) * 75 - 40, 400 + r * 72, 62, 10, 5, C.wallShade);

  const w = g && !g.over ? g.waves[g.index] : null;
  for (let l = 0; l < LANES; l++) {
    const x = laneX(l), y = WIN.y;
    const on = hover === l && g;
    box(c, x - WIN.w / 2 - 14, y - 14, WIN.w + 28, WIN.h + 28, 26, on ? C.gold : C.frame);
    box(c, x - WIN.w / 2, y, WIN.w, WIN.h, 16, C.inside);
    c.save(); c.beginPath(); c.roundRect(x - WIN.w / 2, y, WIN.w, WIN.h, 16); c.clip();
    if (w && w.lane === l && now >= w.appear) {
      const rise = still ? 1 : Math.min(1, (now - w.appear) / 90);
      const drop = still ? 0 : Math.max(0, 1 - (w.leave - now) / 110);
      const yy = y + 135 + (1 - rise + drop) * 190;
      if (w.kind === 'cat') cat(c, x, yy, 1); else raccoon(c, x, yy, 1, l < 2 ? 1 : -1);
    }
    for (const p of pops) if (p.lane === l && p.who && now - p.at < 380) {
      const k = (now - p.at) / 380;
      const yy = y + 135 + (still ? 0 : k * k * 240);
      if (p.who === 'cat') cat(c, x, yy, 1, true); else raccoon(c, x, yy, 1, 0, true);
    }
    c.restore();
    box(c, x - WIN.w / 2 - 26, y + WIN.h + 2, WIN.w + 52, 26, 8, on ? C.gold : C.frame);
    box(c, x - 26, y + WIN.h + 44, 52, 44, 12, C.frame);
    text(c, String(l + 1), x, y + WIN.h + 77, 30, C.cream, 'center');
  }

  // the map
  box(c, MAP.x - 10, MAP.y - 10, MAP.w + 20, MAP.h + 20, 26, C.gold);
  box(c, MAP.x, MAP.y, MAP.w, MAP.h, 18, C.cream);
  text(c, 'PIPE MAP', MAP.x + 22, MAP.y + 40, 24, C.ink);
  c.strokeStyle = '#d8cbb0'; c.lineWidth = 26; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  c.moveTo(mapLane(2), MAP.y + 78); c.lineTo(mapLane(2), MAP.y + 226);
  c.moveTo(mapLane(0), MAP.y + 226); c.lineTo(mapLane(0), MAP.y + 140); c.lineTo(mapLane(4), MAP.y + 140); c.lineTo(mapLane(4), MAP.y + 226);
  for (const l of [1, 3]) { c.moveTo(mapLane(l), MAP.y + 140); c.lineTo(mapLane(l), MAP.y + 226); }
  c.stroke();
  for (let l = 0; l < LANES; l++) text(c, String(l + 1), mapLane(l), MAP.y + 263, 19, C.ink, 'center');
  if (w && w.kind !== 'dark' && now >= w.start && now < w.leave) {
    const [mx, my] = onPath(w.lane, (now - w.start) / w.lead);
    marker(c, w.kind, mx, my, 17);
  }

  // floating words
  for (const p of pops) {
    const age = now - p.at;
    if (age > 800) continue;
    c.globalAlpha = Math.min(1, (800 - age) / 250);
    const x = p.lane === null ? W / 2 : laneX(p.lane);
    const y = WIN.y - 24 - (still ? 0 : age * 0.05);
    c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = C.ink; c.font = `46px ${FONT}`; c.textAlign = 'center';
    c.strokeText(p.text, x, y); text(c, p.text, x, y, 46, p.good ? C.gold : '#ff9b8c', 'center');
    c.globalAlpha = 1;
  }

  if (g) {
    text(c, g.score.toLocaleString('en-US'), W - 44, 128, 100, C.cream, 'right');
    const m = s.times;
    text(c, m > 1 ? `x${m}  ${g.streak} in a row` : g.streak ? `${g.streak} in a row` : ' ', W - 44, 178, 34, C.gold, 'right');
    const done = Math.min(1, g.index / g.waves.length);
    box(c, W - 404, 208, 360, 16, 8, '#33436e');
    if (done > 0) box(c, W - 404, 208, Math.max(16, 360 * done), 16, 8, C.gold);
  }

  if (demo) {
    box(c, W / 2 - 190, 34, 380, 54, 18, C.cream);
    text(c, 'Demo. Click to play', W / 2, 70, 28, C.ink, 'center');

    const mapPoint = [MAP.x + MAP.w / 2, MAP.y + 145];
    let cursor = mapPoint;
    if (demoAction) {
      const { kind, lane, start, lead, moveAt } = demoAction;
      if (kind !== 'dark' && moveAt === null) {
        cursor = onPath(lane, (now - start) / lead);
      } else if (moveAt !== null && now < moveAt && kind !== 'dark') {
        cursor = onPath(lane, (now - start) / lead);
      } else if (moveAt !== null && now >= moveAt) {
        const from = kind === 'dark' ? mapPoint : onPath(lane, (moveAt - start) / lead);
        const p = Math.min(1, Math.max(0, (now - moveAt) / 180));
        const ease = p * p * (3 - 2 * p);
        cursor = [
          from[0] + (laneX(lane) - from[0]) * ease,
          from[1] + (WIN.y + 145 - from[1]) * ease,
        ];
      }
    }
    c.save();
    c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = C.ink; c.fillStyle = C.cream;
    c.beginPath(); c.moveTo(cursor[0], cursor[1]); c.lineTo(cursor[0], cursor[1] + 42);
    c.lineTo(cursor[0] + 11, cursor[1] + 31); c.lineTo(cursor[0] + 20, cursor[1] + 49);
    c.lineTo(cursor[0] + 29, cursor[1] + 45); c.lineTo(cursor[0] + 20, cursor[1] + 27);
    c.lineTo(cursor[0] + 36, cursor[1] + 27); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
}
