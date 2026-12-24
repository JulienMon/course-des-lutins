import { placeOnTrack } from './track.js';

// Vise un point un peu plus loin sur la piste, dans son couloir (lane = décalage latéral).
export function aiSteer(k, track, lane = 0, look = 14) {
  const p = placeOnTrack(track, k.s + look, lane);
  let diff = Math.atan2(p.x - k.x, p.z - k.z) - k.heading;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  return Math.max(-1, Math.min(1, -diff * 2.5));
}

export function createStuckWatch() {
  return { t: 0, from: null };
}

// Coincé = moins de 5 unités d'avancée sur la piste en 2 s (contre un mur, à l'envers…).
export function isStuck(w, total, dt) {
  if (w.from === null) w.from = total;
  w.t += dt;
  if (w.t < 2) return false;
  const stuck = total - w.from < 5;
  w.t = 0; w.from = total;
  return stuck;
}
