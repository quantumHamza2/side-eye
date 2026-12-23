import { createGame, multiplier, LANES } from './engine.js';
import { createBoard, cleanName } from './board.js';
import { scene, laneAt, raccoon, cat, W, H } from './draw.js';
import { demoDecisions, demoPointer, POINTER_MOVE_MS, POINTER_REST_MS, POINTER_RETURN_MS } from './demo.js';
import { sound } from './sound.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d');
let store = null;
try { store = window.localStorage; } catch { /* private window: scores last until the page closes */ }
const board = createBoard(store ?? { getItem: () => null, setItem() { throw new Error('no storage'); }, removeItem() {} });
const still = matchMedia('(prefers-reduced-motion: reduce)');
const IDLE = 25000; // an abandoned score screen goes back to the start for the next player
const ATTRACT = 12000;

let mode = 'start'; // start, count, play, demo, end
let game = null, clock = 0, last = 0, hover = null, pops = [], idleAt = 0, attractAt = 0, demoPlan = null, demoEndAt = 0, swallowClick = false, swallowTimer = 0;
let letters = [0, 0, 0], saved = false, countLeft = 0;

function fit() {
  const d = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * d); canvas.height = Math.round(innerHeight * d);
}
const view = () => { const k = Math.min(canvas.width / W, canvas.height / H); return { k, x: (canvas.width - W * k) / 2, y: (canvas.height - H * k) / 2 }; };
function laneOf(e) {
  const v = view(), d = canvas.width / innerWidth;
  return laneAt((e.clientX * d - v.x) / v.k, (e.clientY * d - v.y) / v.k);
}

function show(next) {
  mode = next;
  $('start').hidden = next !== 'start';
  $('end').hidden = next !== 'end';
  $('count').hidden = next !== 'count';
  canvas.classList.toggle('playing', next === 'play' || next === 'count' || next === 'demo');
  canvas.classList.toggle('demo', next === 'demo');
  if (next === 'start') {
    game = null; demoPlan = null; demoEndAt = 0; pops = []; attractAt = performance.now() + ATTRACT;
    list($('top'), 5); $('play').focus({ preventScroll: true });
  }
  idleAt = performance.now() + IDLE;
}

function list(el, n, mark) {
  const rows = board.today(Date.now()).slice(0, n);
  el.replaceChildren(...rows.map((r, i) => {
    const li = document.createElement('li');
    if (mark && r.at === mark.at) li.className = 'me';
    for (const t of [String(i + 1), r.name, r.score.toLocaleString('en-US')]) { const s = document.createElement('span'); s.textContent = t; li.append(s); }
    return li;
  }));
  if (!mark) el.closest('.card').classList.toggle('none', rows.length === 0); // no empty list on the start screen
}

function begin() {
  sound.wake();
  game = createGame(crypto.getRandomValues(new Uint32Array(1))[0]);
  pops = []; clock = 0; hover = null; saved = false; countLeft = 1800;
  show('count');
}

function beginDemo() {
  if (mode !== 'start' || still.matches) return;
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  game = createGame(seed);
  demoPlan = demoDecisions(seed, game.waves);
  const finalAction = demoPlan.at(-1);
  demoEndAt = finalAction.clickAt === null ? finalAction.leave : finalAction.clickAt + POINTER_REST_MS + POINTER_RETURN_MS;
  pops = []; clock = 0; hover = null;
  show('demo');
}

function react(events) {
  for (const e of events) {
    const lane = e.wave?.lane ?? e.lane ?? null;
    if (e.type === 'caught') { pops.push({ lane, at: clock, text: `+${e.points}`, good: true, who: 'raccoon' }); sound.caught(game.streak); }
    if (e.type === 'catHit') { pops.push({ lane, at: clock, text: 'Not the cat!', who: 'cat' }); sound.bad(); }
    if (e.type === 'catSafe') { pops.push({ lane, at: clock, text: 'Good cat +50', good: true }); }
    if (e.type === 'escaped') { pops.push({ lane, at: clock, text: 'Got away' }); sound.bad(); }
    if (e.type === 'miss') { pops.push({ lane, at: clock, text: 'Nobody there' }); sound.miss(); }
    if (e.type === 'over') finish();
  }
}

function reactDemo(events) {
  for (const e of events) {
    const lane = e.wave?.lane ?? e.lane ?? null;
    if (e.type === 'caught') pops.push({ lane, at: clock, text: `+${e.points}`, good: true, who: 'raccoon' });
    if (e.type === 'catSafe') pops.push({ lane, at: clock, text: 'Good cat +50', good: true });
    if (e.type === 'escaped') pops.push({ lane, at: clock, text: 'Got away' });
  }
}

function finish() {
  pops = []; // the clock stops here, so nothing may be left half way
  const s = game.stats();
  $('score').textContent = s.score.toLocaleString('en-US');
  const place = board.placeFor(s.score, Date.now());
  $('place').textContent = place === 1 ? 'Top score today' : `Number ${place} today`;
  $('caught').textContent = `${s.caught} of ${s.raccoons}`;
  $('streak').textContent = s.best;
  $('cats').textContent = `${s.cats - s.catsHit} of ${s.cats}`;
  $('verdict').textContent = s.saved === null ? 'Watch the pipe map, top left. It shows who is coming, and where.'
    : s.saved >= 15 ? `The map made you ${(s.saved / 1000).toFixed(2)} seconds faster.`
    : 'You were as quick without the map. Look top left before each one.';
  letters = [0, 0, 0]; letterDraw();
  $('entry').hidden = false; $('final').hidden = true; $('nameNote').textContent = '';
  sound.end();
  show('end');
  // Someone still clicking at raccoons must not press a button by accident.
  $('end').inert = true;
  setTimeout(() => { $('end').inert = false; $('save').focus({ preventScroll: true }); }, 700);
}

const letterDraw = () => letters.forEach((n, i) => { $(`l${i}`).textContent = String.fromCharCode(65 + n); });
function turn(i, by) { letters[i] = (letters[i] + by + 26) % 26; letterDraw(); $('nameNote').textContent = ''; idleAt = performance.now() + IDLE; }

function save() {
  if (saved) return;
  const name = cleanName(letters.map((n) => String.fromCharCode(65 + n)).join(''));
  if (!name) { $('nameNote').textContent = 'Please pick other letters.'; return; }
  const at = Date.now();
  const r = board.add(name, game.score, at);
  saved = true;
  $('place').textContent = r?.place === 1 ? 'Top score today' : `Number ${r?.place} today`;
  $('entry').hidden = true; $('final').hidden = false;
  list($('after'), 5, { at });
  $('again').focus({ preventScroll: true });
  idleAt = performance.now() + IDLE;
}

function frame(t) {
  const dt = Math.min(50, t - last); // coming back from a hidden tab resumes the round, it does not skip it
  last = t;
  if (mode === 'start' && !still.matches && t >= attractAt) beginDemo();
  if (mode === 'count') {
    countLeft -= dt;
    $('count').textContent = countLeft > 1200 ? '3' : countLeft > 600 ? '2' : '1';
    if (countLeft <= 0) show('play');
  } else if (mode === 'play') {
    clock += dt;
    game.hover = hover;
    react(game.step(clock));
  } else if (mode === 'demo') {
    clock += dt;
    const action = demoPlan[game.index];
    game.hover = action && action.moveAt !== null && clock >= action.moveAt + POINTER_MOVE_MS ? action.lane : null;
    if (action && action.clickAt !== null && clock >= action.clickAt) reactDemo(game.click(action.lane, action.clickAt));
    if (!game.over) reactDemo(game.step(clock));
    if (game.over && clock >= demoEndAt) show('start');
  } else if (mode === 'end' && t > idleAt) show('start');
  pops = pops.filter((p) => clock - p.at < 900);
  const v = view();
  ctx.setTransform(v.k, 0, 0, v.k, v.x, v.y);
  scene(ctx, {
    game, now: clock, hover: mode === 'play' ? hover : mode === 'demo' ? game.hover : null, pops,
    still: still.matches, times: game ? multiplier(game.streak) : 1,
    demo: mode === 'demo', demoPointer: mode === 'demo' ? demoPointer(demoPlan, clock) : null,
  });
  requestAnimationFrame(frame);
}

function hit(lane) {
  if (mode !== 'play') return;
  const now = clock + Math.min(50, Math.max(0, performance.now() - last));
  game.hover = hover;
  react(game.click(lane, now));
}

function cancelDemo(e) {
  if (mode !== 'demo') return;
  if (e.cancelable) e.preventDefault();
  e.stopImmediatePropagation();
  swallowClick = e.type === 'pointerdown';
  show('start');
}
addEventListener('pointerdown', cancelDemo, true);
addEventListener('keydown', cancelDemo, true);
addEventListener('click', (e) => {
  if (mode === 'demo') { cancelDemo(e); return; }
  if (swallowClick) { e.preventDefault(); e.stopImmediatePropagation(); }
}, true);
addEventListener('pointerup', () => {
  if (!swallowClick) return;
  clearTimeout(swallowTimer);
  swallowTimer = setTimeout(() => { swallowClick = false; swallowTimer = 0; }, 400);
}, true);
addEventListener('pointercancel', () => { clearTimeout(swallowTimer); swallowClick = false; swallowTimer = 0; }, true);

canvas.addEventListener('pointermove', (e) => { hover = e.pointerType === 'touch' ? null : laneOf(e); });
canvas.addEventListener('pointerleave', () => { hover = null; });
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.button === 0) hit(laneOf(e)); });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const n = Number(e.key);
  if (mode === 'play' && n >= 1 && n <= LANES) hit(n - 1);
  if (mode === 'play' && e.key === 'Escape') show('start');
  if (mode === 'start' && e.shiftKey && e.key === 'Delete' && confirm("Clear every score on this computer?")) { board.clear(); list($('top'), 5); }
});
function activity() {
  idleAt = performance.now() + IDLE;
  if (mode === 'start') attractAt = performance.now() + ATTRACT;
}
for (const type of ['pointerdown', 'keydown', 'click']) addEventListener(type, activity);
addEventListener('pointermove', () => { if (mode === 'start') attractAt = performance.now() + ATTRACT; });
$('play').onclick = begin; $('again').onclick = begin; $('skip').onclick = () => show('start'); $('done').onclick = () => show('start'); $('save').onclick = save;
$('mute').onclick = () => { const on = sound.toggle(); $('mute').textContent = on ? 'Sound on' : 'Sound off'; $('mute').setAttribute('aria-pressed', String(on)); };
document.querySelectorAll('[data-turn]').forEach((b) => { b.onclick = () => turn(Number(b.dataset.turn), Number(b.dataset.by)); });
addEventListener('resize', fit);
addEventListener('storage', () => { if (mode === 'start') list($('top'), 5); });
still.addEventListener('change', () => {
  if (still.matches && mode === 'demo') show('start');
  else if (mode === 'start') attractAt = performance.now() + ATTRACT;
});

for (const [id, art] of [['pic1', raccoon], ['pic2', cat]]) { const c = $(id).getContext('2d'); c.scale(2, 2); art(c, 60, 62, 0.62); }
fit(); show('start'); requestAnimationFrame(frame);
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
