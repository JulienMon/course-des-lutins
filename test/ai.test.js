import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack, placeOnTrack } from '../src/track.js';
import { createKart, updateKart } from '../src/kart.js';
import { aiSteer, createStuckWatch, isStuck } from '../src/ai.js';
import { CONTROL, HALF_WIDTH } from '../src/level.js';

const track = buildTrack(CONTROL, 400, HALF_WIDTH);

test('un lutin IA fait un tour complet sans toucher les barrières', () => {
  const p = placeOnTrack(track, 0, 0);
  const k = createKart(p.x, p.z, Math.atan2(p.dx, p.dz));
  let bumps = 0, dist = 0, lastS = k.s;
  for (let i = 0; i < 60 * 60 && dist < track.length; i++) {
    if (updateKart(k, aiSteer(k, track, 2), 1 / 60, track).bumped) bumps++;
    let d = k.s - lastS;
    if (d < -track.length / 2) d += track.length;
    dist += d; lastS = k.s;
  }
  assert.ok(dist >= track.length, `parcouru ${dist.toFixed(0)} / ${track.length.toFixed(0)}`);
  assert.equal(bumps, 0);
});

test('un lutin qui n\'avance presque plus pendant 2 s est déclaré coincé', () => {
  const w = createStuckWatch();
  let total = 100, stuck = false;
  for (let i = 0; i < 110; i++) { total += 0.02; assert.equal(isStuck(w, total, 1 / 60), false); }
  for (let i = 0; i < 20; i++) { total += 0.02; stuck = isStuck(w, total, 1 / 60) || stuck; }
  assert.equal(stuck, true);
  assert.equal(isStuck(w, total, 1 / 60), false); // compteur remis à zéro
});

test('un lutin qui avance normalement n\'est jamais coincé', () => {
  const w = createStuckWatch();
  let total = 0;
  for (let i = 0; i < 600; i++) { total += 28 / 60; assert.equal(isStuck(w, total, 1 / 60), false); }
});
