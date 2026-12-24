// Sons fabriqués avec Web Audio : aucun fichier, aucun droit d'auteur.
let ctx = null, engine = null, master = null;

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  engine = ctx.createOscillator();
  engine.type = 'sawtooth';
  engine.frequency.value = 50;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 400;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  engine.connect(lp).connect(g).connect(master);
  engine.start();
}

export function setEngine(speed01, on = true) {
  if (!engine) return;
  engine.frequency.setTargetAtTime(on ? 45 + speed01 * 90 : 0.01, ctx.currentTime, 0.05);
}

function blip(freq, dur = 0.12, type = 'square', vol = 0.2, delay = 0, slideTo = null) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  star: () => { blip(1319, 0.08, 'triangle'); blip(1760, 0.15, 'triangle', 0.2, 0.07); },
  gift: () => [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.1, 'triangle', 0.15, i * 0.06)),
  jump: () => blip(220, 0.35, 'sine', 0.3, 0, 880),
  bump: () => blip(90, 0.15, 'square', 0.15),
  turbo: () => blip(200, 0.5, 'sawtooth', 0.12, 0, 1200),
  throw: () => blip(600, 0.15, 'triangle', 0.15, 0, 200),
  hit: () => blip(300, 0.4, 'square', 0.12, 0, 60),
  tube: () => blip(1500, 0.6, 'sine', 0.25, 0, 100),
  count: () => blip(660, 0.15, 'square', 0.15),
  go: () => blip(1320, 0.4, 'square', 0.15),
  finish: () => [784, 988, 1175, 1568].forEach((f, i) => blip(f, 0.2, 'triangle', 0.2, i * 0.15)),
};
