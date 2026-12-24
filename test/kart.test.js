import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack, placeOnTrack } from '../src/track.js';
import { createKart, updateKart, respawnOnTrack, MAX_SPEED } from '../src/kart.js';
import { CONTROL, HALF_WIDTH } from '../src/level.js';

const track = buildTrack(CONTROL, 400, HALF_WIDTH);
const startKart = (s = 0, lat = 0) => {
  const p = placeOnTrack(track, s, lat);
  return createKart(p.x, p.z, Math.atan2(p.dx, p.dz));
};

test('le kart accélère tout seul jusqu\'à la vitesse max', () => {
  const k = startKart();
  for (let i = 0; i < 150; i++) updateKart(k, 0, 1 / 60, track); // 2,5 s, avant le premier virage
  assert.ok(Math.abs(k.speed - MAX_SPEED) < 0.01);
  assert.ok(k.s > 40);
});

test('tourner à droite fait diminuer le cap', () => {
  const k = startKart();
  k.speed = 20;
  const h = k.heading;
  updateKart(k, 1, 0.1, track);
  assert.ok(k.heading < h);
});

test('la barrière retient le kart et le ralentit', () => {
  const k = startKart(100, 0);
  k.heading += Math.PI / 2; // droit vers le bord gauche
  k.speed = MAX_SPEED;
  let bumped = false;
  for (let i = 0; i < 120; i++) bumped = updateKart(k, 0, 1 / 60, track).bumped || bumped;
  assert.ok(bumped);
  assert.ok(Math.abs(k.lateral) <= HALF_WIDTH - 1 + 1e-6);
});

test('un saut retombe au sol', () => {
  const k = startKart();
  k.vy = 16; k.y = 0.01;
  let maxY = 0;
  for (let i = 0; i < 120; i++) { updateKart(k, 0, 1 / 60, track); maxY = Math.max(maxY, k.y); }
  assert.ok(maxY > 3.5);
  assert.equal(k.y, 0);
});

test('respawnOnTrack remet au centre, dans le sens de la piste', () => {
  const k = startKart(200, 7);
  updateKart(k, 0, 1 / 60, track);
  respawnOnTrack(k, track);
  assert.ok(Math.abs(k.lateral) < 0.01);
  assert.equal(k.speed, 0);
});
