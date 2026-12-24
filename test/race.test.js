import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRacer, advance, teleport, lapOf, ranking } from '../src/race.js';

const L = 1000, LAPS = 3;

const drive = (r, from, to, step = 10, time = 0) => {
  for (let s = from; s <= to; s += step) advance(r, ((s % L) + L) % L, L, LAPS, time);
};

test('le départ derrière la ligne compte comme tour 1', () => {
  const r = createRacer(L - 20, L);
  assert.equal(lapOf(r, L, LAPS), 1);
  drive(r, -20, 30);
  assert.equal(lapOf(r, L, LAPS), 1);
});

test('trois tours complets terminent la course', () => {
  const r = createRacer(L - 20, L);
  drive(r, -20, 2 * L + 990);
  assert.equal(r.finished, false);
  assert.equal(lapOf(r, L, LAPS), 3);
  drive(r, 2 * L + 1000, 3 * L + 10, 10, 42);
  assert.equal(r.finished, true);
  assert.equal(r.finishTime, 42);
});

test('reculer sur la ligne ne donne pas de tour', () => {
  const r = createRacer(10, L);
  for (const s of [10, 0, 990, 980, 990, 0, 10]) advance(r, s, L, LAPS, 0);
  assert.equal(lapOf(r, L, LAPS), 1);
  assert.ok(Math.abs(r.total - 10) < 1e-9);
});

test('un tube qui traverse la ligne compte le tour une seule fois', () => {
  const r = createRacer(L - 20, L);
  drive(r, -20, 880);           // tour 1, s = 880
  teleport(r, 40, L);           // ressort à s = 40 du tour 2
  advance(r, 40, L, LAPS, 0);
  advance(r, 50, L, LAPS, 0);
  assert.equal(lapOf(r, L, LAPS), 2);
  assert.ok(Math.abs(r.total - (L + 50)) < 1e-9);
});

test('le tube au dernier tour fait finir la course', () => {
  const r = createRacer(L - 20, L);
  drive(r, -20, 2 * L + 880);
  teleport(r, 40, L);
  advance(r, 40, L, LAPS, 7);
  assert.equal(r.finished, true);
});

test('le classement : arrivés d\'abord par temps, puis par avancée', () => {
  const a = { total: 500, finished: false };
  const b = { total: 3000, finished: true, finishTime: 90 };
  const c = { total: 3000, finished: true, finishTime: 80 };
  const d = { total: 800, finished: false };
  assert.deepEqual(ranking([a, b, c, d]), [2, 1, 3, 0]);
});
