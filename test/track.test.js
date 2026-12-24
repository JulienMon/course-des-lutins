import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack, nearest, pointAt, placeOnTrack } from '../src/track.js';
import { CONTROL, HALF_WIDTH } from '../src/level.js';

const square = [[0, 0], [100, 0], [100, 100], [0, 100]];

test('la piste est une boucle fermée de longueur positive', () => {
  const t = buildTrack(square, 200, 5);
  assert.equal(t.pts.length, 200);
  assert.ok(t.length > 300 && t.length < 460); // la courbe bombe un peu entre les coins
});

test('pointAt revient au départ après un tour', () => {
  const t = buildTrack(square, 200, 5);
  const a = pointAt(t, 0), b = pointAt(t, t.length);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6);
  assert.ok(Math.abs(Math.hypot(a.dx, a.dz) - 1) < 1e-6);
});

test('nearest retrouve la distance et le décalage latéral', () => {
  const t = buildTrack(square, 400, 5);
  for (const s of [10, 120, 250]) {
    const p = placeOnTrack(t, s, 3);
    const n = nearest(t, p.x, p.z);
    assert.ok(Math.abs(n.s - s) < 0.5, `s=${s} trouvé ${n.s}`);
    assert.ok(Math.abs(n.lateral - 3) < 0.2, `lateral ${n.lateral}`);
  }
});

test('le circuit du jeu ne se touche jamais lui-même', () => {
  const t = buildTrack(CONTROL, 400, HALF_WIDTH);
  const min = 2 * HALF_WIDTH + 6;
  for (let i = 0; i < t.pts.length; i += 2) {
    for (let j = i + 2; j < t.pts.length; j += 2) {
      let gap = Math.abs(t.cum[i] - t.cum[j]);
      gap = Math.min(gap, t.length - gap);
      if (gap < 60) continue;
      const d = Math.hypot(t.pts[i].x - t.pts[j].x, t.pts[i].z - t.pts[j].z);
      assert.ok(d >= min, `points ${i} et ${j} à ${d.toFixed(1)}`);
    }
  }
});
