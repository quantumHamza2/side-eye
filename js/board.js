// The scoreboard. Kept in this browser only, so it works with no Wi-Fi and stores nothing but three letters and a score.
const KEY = 'side-eye-board-v1';
const LIMIT = 200;
const NOT_ALLOWED = new Set(['ASS', 'FAG', 'FUC', 'FUK', 'FUX', 'KKK', 'NIG', 'CUM', 'TIT', 'SEX', 'NAZ', 'CUN', 'COK', 'DIK', 'JIZ', 'FCK', 'SHT', 'WTF', 'RAP', 'PUS']);

export const day = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const cleanName = (raw) => {
  const name = String(raw ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
  return name.length === 3 && !NOT_ALLOWED.has(name) ? name : null;
};

const valid = (r) => r && cleanName(r.name) === r.name && Number.isFinite(r.score) && r.score >= 0 && Number.isFinite(r.at);
const order = (a, b) => b.score - a.score || a.at - b.at; // on a tie, whoever got there first stays on top

export function createBoard(store) {
  let memory = []; // used if the browser refuses to save
  let saving = true;
  const all = () => {
    if (!saving) return memory;
    try {
      const rows = JSON.parse(store.getItem(KEY) ?? '[]');
      return Array.isArray(rows) ? rows.filter(valid) : [];
    } catch { return memory; }
  };
  const today = (now) => all().filter((r) => day(r.at) === day(now)).sort(order);
  return {
    key: KEY,
    today,
    get saving() { return saving; },
    add(name, score, now) {
      const row = { name: cleanName(name), score, at: now };
      if (!valid(row)) return null;
      // Today's scores are kept first, so a busy day never pushes out its own leaders.
      const rows = [...all(), row].sort((a, b) => (day(b.at) === day(now)) - (day(a.at) === day(now)) || order(a, b)).slice(0, LIMIT);
      memory = rows;
      try { store.setItem(KEY, JSON.stringify(rows)); } catch { saving = false; }
      const list = today(now);
      const place = list.findIndex((r) => r.at === row.at && r.name === row.name && r.score === row.score) + 1;
      return { place: place || null, of: list.length };
    },
    placeFor(score, now) { return today(now).filter((r) => r.score >= score).length + 1; },
    clear() { memory = []; try { store.removeItem(KEY); } catch { saving = false; } },
  };
}
