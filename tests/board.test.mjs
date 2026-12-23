import test from 'node:test';
import assert from 'node:assert/strict';
import { createBoard, cleanName } from '../js/board.js';

const fake = (start) => { const m = new Map(start); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m }; };
const noon = new Date(2027, 0, 5, 12).getTime();

test('names are three letters and rude ones are refused', () => {
  assert.equal(cleanName('abc'), 'ABC');
  assert.equal(cleanName('a1b2c3'), 'ABC');
  assert.equal(cleanName('ab'), null);
  assert.equal(cleanName('kkk'), null);
  assert.equal(cleanName('<b>'), null);
});

test('scores are sorted and a tie goes to whoever was first', () => {
  const b = createBoard(fake());
  b.add('AAA', 500, noon); b.add('BBB', 900, noon + 1);
  assert.deepEqual(b.add('CCC', 500, noon + 2), { place: 3, of: 3 });
  assert.deepEqual(b.today(noon).map((r) => r.name), ['BBB', 'AAA', 'CCC']);
  assert.equal(b.placeFor(901, noon), 1);
  assert.equal(b.placeFor(900, noon), 2);
});

test('the board starts fresh each day', () => {
  const b = createBoard(fake());
  b.add('AAA', 500, noon);
  assert.equal(b.today(noon + 86400000).length, 0);
});

test('a second screen reading the same storage sees the score', () => {
  const s = fake(); createBoard(s).add('AAA', 500, noon);
  assert.equal(createBoard(s).today(noon)[0].name, 'AAA');
});

test('damaged or strange saved data does not break it', () => {
  for (const bad of ['{', 'null', '{"a":1}', '[{"name":"<x>","score":1,"at":1},null,5]']) {
    const b = createBoard(fake([['side-eye-board-v1', bad]]));
    assert.deepEqual(b.today(noon), []);
    assert.equal(b.add('AAA', 1, noon).place, 1);
  }
});

test('it carries on for the session when the browser will not save', () => {
  const b = createBoard({ getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('full'); }, removeItem() {} });
  b.add('AAA', 5, noon); b.add('BBB', 9, noon + 1);
  assert.deepEqual(b.today(noon).map((r) => r.name), ['BBB', 'AAA']);
  assert.equal(b.saving, false);
});

test('a thousand players in a day keeps the leaders and stays small', () => {
  const s = fake(); const b = createBoard(s);
  for (let i = 0; i < 1000; i++) b.add('AAA', i, noon + i);
  assert.equal(b.today(noon)[0].score, 999);
  assert.ok(JSON.parse(s.getItem('side-eye-board-v1')).length <= 200);
});
