import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hitTrampoline, collect, tubeEntered, arcHeight, stepSnowballs, randomItem, JUMP_VY } from '../src/items.js';
import { buildTrack, placeOnTrack } from '../src/track.js';
import { createKart, updateKart, MAX_SPEED } from '../src/kart.js';
import { aiSteer } from '../src/ai.js';
import { CONTROL, HALF_WIDTH } from '../src/level.js';

const kartAt = (x, z, y = 0) => ({ ...createKart(x, z, 0), y });

test('un trampoline fait sauter un kart au sol, pas en l\'air', () => {
  const tramps = [{ x: 0, z: 0 }];
  const k = kartAt(1, 1);
  assert.equal(hitTrampoline(k, tramps), true);
  assert.equal(k.vy, JUMP_VY);
  const air = kartAt(0, 0, 2);
  assert.equal(hitTrampoline(air, tramps), false);
});

test('les étoiles placées sur l\'arc du saut sont attrapées en suivant la piste', () => {
  const track = buildTrack(CONTROL, 400, HALF_WIDTH);
  const s0 = 300;
  const p0 = placeOnTrack(track, s0, 0);
  const tramps = [{ x: p0.x, z: p0.z }];
  const stars = [10, 16, 22].map((d) => {
    const p = placeOnTrack(track, s0 + d, 0);
    return { x: p.x, y: arcHeight(d, MAX_SPEED), z: p.z, takenUntil: 0 };
  });
  const k = createKart(p0.x, p0.z, Math.atan2(p0.dx, p0.dz));
  k.speed = MAX_SPEED;
  let got = 0;
  for (let i = 0; i < 90; i++) {
    hitTrampoline(k, tramps);
    updateKart(k, aiSteer(k, track, 0), 1 / 60, track);
    got += collect(k, stars, i / 60).length;
  }
  assert.equal(got, 3);
});

test('un objet pris réapparaît plus tard', () => {
  const items = [{ x: 0, y: 1, z: 0, takenUntil: 0 }];
  const k = kartAt(0, 0);
  assert.equal(collect(k, items, 1).length, 1);
  assert.equal(collect(k, items, 2).length, 0);
  assert.equal(collect(k, items, 100).length, 1);
});

test('entrer dans un tube au sol le déclenche', () => {
  const tubes = [{ in: { x: 10, z: 10 } }];
  assert.equal(tubeEntered(kartAt(0, 0), tubes), null);
  assert.equal(tubeEntered(kartAt(10.5, 10), tubes), tubes[0]);
  assert.equal(tubeEntered(kartAt(10.5, 10, 3), tubes), null);
});

test('une boule de neige fait déraper le kart touché, pas son lanceur', () => {
  const thrower = kartAt(0, 0), target = kartAt(0, 10);
  const balls = [{ x: 0, z: 2, dx: 0, dz: 1, life: 3, owner: thrower }];
  for (let i = 0; i < 30; i++) stepSnowballs(balls, [thrower, target], 1 / 60);
  assert.ok(target.spinT > 0);
  assert.equal(thrower.spinT, 0);
  assert.equal(balls.length, 0);
});

test('une boule de neige disparaît après sa durée de vie', () => {
  const balls = [{ x: 0, z: 0, dx: 1, dz: 0, life: 0.1, owner: null }];
  stepSnowballs(balls, [], 0.2);
  assert.equal(balls.length, 0);
});

test('randomItem donne turbo ou boule de neige', () => {
  assert.equal(randomItem(() => 0.1), 'turbo');
  assert.equal(randomItem(() => 0.9), 'snowball');
});
