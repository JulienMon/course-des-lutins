import { placeOnTrack } from './track.js';

// Vise un point un peu plus loin sur la piste, dans son couloir (lane = décalage latéral).
export function aiSteer(k, track, lane = 0, look = 14) {
  const p = placeOnTrack(track, k.s + look, lane);
  let diff = Math.atan2(p.x - k.x, p.z - k.z) - k.heading;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  return Math.max(-1, Math.min(1, -diff * 2.5));
}

export function createStuckWatch() {
  return { slowT: 0 };
}

// Coincé = presque arrêté pendant 1,5 s.
export function isStuck(w, k, dt) {
  w.slowT = k.speed < 3 ? w.slowT + dt : 0;
  if (w.slowT >= 1.5) { w.slowT = 0; return true; }
  return false;
}
