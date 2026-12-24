import { nearest, placeOnTrack } from './track.js';

export const MAX_SPEED = 28;
export const BOOST_SPEED = 42;
export const ACCEL = 14;
export const TURN = 2.1;
export const GRAVITY = 30;

export function createKart(x, z, heading) {
  return { x, z, y: 0, vy: 0, heading, speed: 0, boostT: 0, spinT: 0, spinAngle: 0, maxFactor: 1, s: 0, lateral: 0 };
}

// steer : -1 (gauche) … +1 (droite). Cap : direction (sin h, cos h).
export function updateKart(k, steer, dt, track) {
  const top = (k.boostT > 0 ? BOOST_SPEED : MAX_SPEED * k.maxFactor) * (k.spinT > 0 ? 0.35 : 1);
  if (k.speed < top) k.speed = Math.min(top, k.speed + ACCEL * dt * (k.boostT > 0 ? 3 : 1));
  else k.speed = Math.max(top, k.speed - ACCEL * 1.5 * dt);

  if (k.spinT > 0) {
    k.spinT = Math.max(0, k.spinT - dt);
    k.spinAngle += 12 * dt; // tête-à-queue visuel seulement : le kart garde sa direction
  } else {
    k.spinAngle = 0;
    k.heading -= steer * TURN * dt * Math.min(1, k.speed / 10);
  }
  k.boostT = Math.max(0, k.boostT - dt);

  k.x += Math.sin(k.heading) * k.speed * dt;
  k.z += Math.cos(k.heading) * k.speed * dt;

  if (k.y > 0 || k.vy > 0) {
    k.vy -= GRAVITY * dt;
    k.y += k.vy * dt;
    if (k.y <= 0) { k.y = 0; k.vy = 0; }
  }

  const n = nearest(track, k.x, k.z);
  k.s = n.s;
  k.lateral = n.lateral;
  const lim = track.halfWidth - 1;
  let bumped = false;
  if (Math.abs(n.lateral) > lim) {
    const p = placeOnTrack(track, n.s, Math.sign(n.lateral) * lim);
    k.x = p.x; k.z = p.z;
    k.lateral = Math.sign(n.lateral) * lim;
    k.speed = Math.min(k.speed, top * 0.6);
    bumped = true;
  }
  return { bumped };
}

export function respawnOnTrack(k, track) {
  const p = placeOnTrack(track, k.s, 0);
  k.x = p.x; k.z = p.z; k.lateral = 0;
  k.heading = Math.atan2(p.dx, p.dz);
  k.speed = 0; k.spinT = 0;
}
