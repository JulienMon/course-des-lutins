import { GRAVITY } from './kart.js';

export const JUMP_VY = 16;
export const TRAMP_R = 2.6;
export const PICK_R = 2.4;
export const TUBE_R = 3;
export const RESPAWN = 6;
export const SNOWBALL_SPEED = 50;
export const SNOWBALL_HIT_R = 2.2;
export const SPIN_TIME = 1.2;

const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function hitTrampoline(k, tramps) {
  if (k.y > 0.01) return false;
  for (const t of tramps) {
    if (d2(k, t) < TRAMP_R) { k.vy = JUMP_VY; k.y = 0.01; return true; }
  }
  return false;
}

// Hauteur du centre du kart (+1) après d unités de saut à la vitesse donnée.
export function arcHeight(d, speed) {
  const t = d / speed;
  return JUMP_VY * t - 0.5 * GRAVITY * t * t + 1;
}

export function collect(k, items, time) {
  const got = [];
  for (const it of items) {
    if (it.takenUntil > time) continue;
    if (Math.hypot(k.x - it.x, k.y + 1 - it.y, k.z - it.z) < PICK_R) {
      it.takenUntil = time + RESPAWN;
      got.push(it);
    }
  }
  return got;
}

export function tubeEntered(k, tubes) {
  if (k.y > 0.01) return null;
  return tubes.find((t) => d2(k, t.in) < TUBE_R) ?? null;
}

export function randomItem(rand = Math.random) {
  return rand() < 0.5 ? 'turbo' : 'snowball';
}

// Déplace les boules (modifie le tableau) ; un kart touché dérape.
export function stepSnowballs(balls, karts, dt) {
  for (let i = balls.length - 1; i >= 0; i--) {
    const b = balls[i];
    b.x += b.dx * SNOWBALL_SPEED * dt;
    b.z += b.dz * SNOWBALL_SPEED * dt;
    b.life -= dt;
    const hit = karts.find((k) => k !== b.owner && k.y < 3 && d2(k, b) < SNOWBALL_HIT_R);
    if (hit) hit.spinT = SPIN_TIME;
    if (hit || b.life <= 0) balls.splice(i, 1);
  }
}
