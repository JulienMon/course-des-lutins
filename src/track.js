// Piste en boucle fermée : une courbe Catmull-Rom échantillonnée.
// Convention : direction (dx, dz) ; normale gauche (-dz, dx) ; lateral > 0 = à gauche.

export function buildTrack(control, samples = 400, halfWidth = 9) {
  const n = control.length;
  const pts = [];
  for (let i = 0; i < samples; i++) {
    const t = (i / samples) * n;
    const seg = Math.floor(t);
    const u = t - seg;
    const p0 = control[(seg - 1 + n) % n], p1 = control[seg % n];
    const p2 = control[(seg + 1) % n], p3 = control[(seg + 2) % n];
    const cr = (a, b, c, d) =>
      0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    pts.push({ x: cr(p0[0], p1[0], p2[0], p3[0]), z: cr(p0[1], p1[1], p2[1], p3[1]) });
  }
  const cum = [0], segLen = [], dirs = [];
  for (let i = 0; i < samples; i++) {
    const a = pts[i], b = pts[(i + 1) % samples];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    segLen.push(len);
    dirs.push({ dx: (b.x - a.x) / len, dz: (b.z - a.z) / len });
    if (i > 0) cum.push(cum[i - 1] + segLen[i - 1]);
  }
  const length = cum[samples - 1] + segLen[samples - 1];
  return { pts, cum, segLen, dirs, length, halfWidth };
}

// Point le plus proche sur la piste : distance parcourue s, décalage latéral.
export function nearest(track, x, z) {
  const { pts, dirs, segLen, cum } = track;
  let best = null, bestD = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], d = dirs[i];
    let t = (x - a.x) * d.dx + (z - a.z) * d.dz;
    t = Math.max(0, Math.min(segLen[i], t));
    const px = a.x + d.dx * t, pz = a.z + d.dz * t;
    const dist = (x - px) ** 2 + (z - pz) ** 2;
    if (dist < bestD) {
      bestD = dist;
      best = { i, s: cum[i] + t, lateral: (x - a.x) * -d.dz + (z - a.z) * d.dx, dx: d.dx, dz: d.dz };
    }
  }
  return best;
}

export function pointAt(track, s) {
  const { pts, cum, dirs, length } = track;
  s = ((s % length) + length) % length;
  let lo = 0, hi = cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (cum[mid] <= s) lo = mid; else hi = mid - 1;
  }
  const a = pts[lo], d = dirs[lo], t = s - cum[lo];
  return { x: a.x + d.dx * t, z: a.z + d.dz * t, dx: d.dx, dz: d.dz };
}

export function placeOnTrack(track, s, lateral = 0) {
  const p = pointAt(track, s);
  return { x: p.x - p.dz * lateral, z: p.z + p.dx * lateral, dx: p.dx, dz: p.dz };
}
