// Short tones made on the spot. No sound files.
let ac = null, on = true;
function tone(f, at, len, type = 'triangle', vol = 0.16, to = f) {
  if (!ac || !on) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
const scale = [392, 440, 494, 587, 659, 784, 880, 988];
export const sound = {
  wake() { try { ac ??= new AudioContext(); ac.resume(); } catch { ac = null; } },
  toggle() { on = !on; return on; },
  caught(streak) { const f = scale[Math.min(scale.length - 1, Math.max(0, streak - 1))]; tone(f, 0, 0.12); tone(f * 1.5, 0.06, 0.16); },
  bad() { tone(220, 0, 0.28, 'sawtooth', 0.07, 110); },
  miss() { tone(160, 0, 0.09, 'square', 0.05); },
  end() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3)); },
};
