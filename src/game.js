import * as THREE from '../lib/three.module.min.js';
import { buildTrack, nearest, placeOnTrack } from './track.js';
import { createKart, updateKart, respawnOnTrack, BOOST_SPEED, MAX_SPEED } from './kart.js';
import { createRacer, advance, teleport, lapOf, ranking } from './race.js';
import { aiSteer, createStuckWatch, isStuck } from './ai.js';
import { hitTrampoline, collect, tubeEntered, arcHeight, stepSnowballs, randomItem } from './items.js';
import { createInput } from './input.js';
import { initAudio, setEngine, sfx } from './audio.js';
import { CONTROL, HALF_WIDTH, LAPS, TRAMPOLINES, GIFT_ROWS, TUBES, ELVES } from './level.js';

const track = buildTrack(CONTROL, 400, HALF_WIDTH);
const L = track.length;
const $ = (id) => document.getElementById(id);
const input = createInput();
const heading = (p) => Math.atan2(p.dx, p.dz);

// ---------- Rendu ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('game'), antialias: false, powerPreference: 'high-performance' });
const scene = new THREE.Scene();
const SKY = 0xcfe3f2;
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 70, 230);
const camera = new THREE.PerspectiveCamera(65, 1, 0.5, 260);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.3);
sun.position.set(50, 100, 30);
scene.add(sun);

let resScale = Math.min(devicePixelRatio, 1);
function resize() {
  renderer.setPixelRatio(resScale);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const mats = {};
const mat = (c, extra) => (mats[c] ??= new THREE.MeshLambertMaterial({ color: c, ...extra }));

// Sol enneigé
const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat(0xf4f8fc));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// Ruban de piste
function ribbon(halfW, y, color) {
  const n = track.pts.length, pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const p = track.pts[i % n], a = track.dirs[(i - 1 + n) % n], b = track.dirs[i % n];
    let dx = a.dx + b.dx, dz = a.dz + b.dz;
    const len = Math.hypot(dx, dz); dx /= len; dz /= len;
    pos.push(p.x - dz * halfW, y, p.z + dx * halfW, p.x + dz * halfW, y, p.z - dx * halfW);
    if (i < n) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }));
}
scene.add(ribbon(HALF_WIDTH + 0.6, 0.02, 0xc62828));
scene.add(ribbon(HALF_WIDTH - 0.2, 0.04, 0x9fb4c8));

// Ligne de départ en damier
{
  const c = document.createElement('canvas');
  c.width = 16; c.height = 2;
  const g = c.getContext('2d');
  for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#fff'; g.fillRect(i, j, 1, 1); }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  const line = new THREE.Mesh(new THREE.PlaneGeometry(2 * HALF_WIDTH, 2.5), new THREE.MeshBasicMaterial({ map: tex }));
  const p = placeOnTrack(track, 0, 0);
  line.rotation.set(-Math.PI / 2, 0, heading(p));
  line.position.set(p.x, 0.06, p.z);
  scene.add(line);
}

// Poteaux sucre d'orge le long des bords
{
  const step = 5, count = Math.floor(L / step);
  const geo = new THREE.CylinderGeometry(0.35, 0.35, 1.6, 6);
  const posts = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), count * 2);
  const m = new THREE.Matrix4(), red = new THREE.Color(0xd32f2f), white = new THREE.Color(0xffffff);
  for (let i = 0; i < count; i++) {
    for (const side of [0, 1]) {
      const p = placeOnTrack(track, i * step, (side ? 1 : -1) * (HALF_WIDTH + 0.3));
      m.makeTranslation(p.x, 0.8, p.z);
      posts.setMatrixAt(i * 2 + side, m);
      posts.setColorAt(i * 2 + side, i % 2 ? red : white);
    }
  }
  scene.add(posts);
}

// Sapins (positions fixes : générateur pseudo-aléatoire à graine)
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
{
  const spots = [];
  while (spots.length < 150) {
    const x = (rnd() - 0.5) * 460, z = (rnd() - 0.5) * 460;
    if (Math.abs(nearest(track, x, z).lateral) > HALF_WIDTH + 6) spots.push([x, z, 0.7 + rnd() * 0.8]);
  }
  const cone = new THREE.InstancedMesh(new THREE.ConeGeometry(3, 8, 7), mat(0x1b5e20), spots.length);
  const snow = new THREE.InstancedMesh(new THREE.ConeGeometry(1.6, 3, 7), mat(0xffffff), spots.length);
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 0.6, 2, 5), mat(0x6d4c41), spots.length);
  const m = new THREE.Matrix4();
  spots.forEach(([x, z, s], i) => {
    m.makeScale(s, s, s).setPosition(x, 6 * s, z); cone.setMatrixAt(i, m);
    m.makeScale(s, s, s).setPosition(x, 9.2 * s, z); snow.setMatrixAt(i, m);
    m.makeScale(s, s, s).setPosition(x, 1 * s, z); trunk.setMatrixAt(i, m);
  });
  scene.add(cone, snow, trunk);
}

// Chalets
for (const [f, side] of [[0.07, 1], [0.35, -1], [0.5, 1], [0.63, -1], [0.85, 1], [0.92, -1]]) {
  const p = placeOnTrack(track, f * L, side * (HALF_WIDTH + 13));
  const house = new THREE.Group();
  const walls = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 7), mat(0xa1683a));
  walls.position.y = 2.5;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(6.5, 4, 4), mat(0xffffff));
  roof.position.y = 7; roof.rotation.y = Math.PI / 4;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 0.2), mat(0xc62828));
  door.position.set(0, 1.3, 3.55);
  house.add(walls, roof, door);
  house.position.set(p.x, 0, p.z);
  house.rotation.y = heading(p) + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
  scene.add(house);
}

// Kart + lutin, tourné vers +z
const geo = {
  body: new THREE.BoxGeometry(2.2, 0.8, 3.2),
  nose: new THREE.BoxGeometry(1.8, 0.5, 0.6),
  wheel: new THREE.CylinderGeometry(0.45, 0.45, 0.4, 10),
  torso: new THREE.CylinderGeometry(0.45, 0.55, 0.9, 8),
  head: new THREE.SphereGeometry(0.45, 10, 8),
  ear: new THREE.ConeGeometry(0.12, 0.45, 5),
  hat: new THREE.ConeGeometry(0.47, 1.2, 10),
  pom: new THREE.SphereGeometry(0.18, 6, 5),
};
function makeKart(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(geo.body, mat(color)); body.position.y = 0.75;
  const nose = new THREE.Mesh(geo.nose, mat(0xffffff)); nose.position.set(0, 0.6, 1.8);
  g.add(body, nose);
  for (const [x, z] of [[-1.2, 1.1], [1.2, 1.1], [-1.2, -1.1], [1.2, -1.1]]) {
    const w = new THREE.Mesh(geo.wheel, mat(0x222222));
    w.rotation.z = Math.PI / 2; w.position.set(x, 0.45, z);
    g.add(w);
  }
  const torso = new THREE.Mesh(geo.torso, mat(0x2e7d32)); torso.position.set(0, 1.55, -0.3);
  const head = new THREE.Mesh(geo.head, mat(0xffcc99)); head.position.set(0, 2.3, -0.3);
  const earL = new THREE.Mesh(geo.ear, mat(0xffcc99)); earL.position.set(-0.5, 2.35, -0.3); earL.rotation.z = Math.PI / 2.6;
  const earR = earL.clone(); earR.position.x = 0.5; earR.rotation.z = -Math.PI / 2.6;
  const hat = new THREE.Mesh(geo.hat, mat(color)); hat.position.set(0, 3.0, -0.4); hat.rotation.x = -0.35;
  const pom = new THREE.Mesh(geo.pom, mat(0xffffff)); pom.position.set(0, 3.55, -0.62);
  g.add(torso, head, earL, earR, hat, pom);
  scene.add(g);
  return g;
}

// Trampolines
const tramps = TRAMPOLINES.map(({ f, lat }) => {
  const p = placeOnTrack(track, f * L, lat);
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.3, 16), mat(0x29b6f6));
  top.position.y = 0.3;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.25, 6, 16), mat(0xe53935));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.45;
  g.add(top, ring);
  g.position.set(p.x, 0, p.z);
  scene.add(g);
  return { x: p.x, z: p.z, s: f * L, lat, mesh: g, bounceT: 0 };
});

// Étoiles et cadeaux
const starShape = new THREE.Shape();
for (let i = 0; i < 10; i++) {
  const r = i % 2 ? 0.45 : 1, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
  i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
}
const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.3, bevelEnabled: false }).center();
const starMat = new THREE.MeshLambertMaterial({ color: 0xffd54f, emissive: 0x8a6d00 });
const giftGeo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
const ribbonGeo = new THREE.BoxGeometry(1.5, 1.5, 0.3);
const giftColors = [0xe53935, 0x8e24aa, 0x1e88e5, 0x43a047];

const pickups = [];
function addPickup(kind, s, lat, y) {
  const p = placeOnTrack(track, s, lat);
  let mesh;
  if (kind === 'star') mesh = new THREE.Mesh(starGeo, starMat);
  else {
    mesh = new THREE.Group();
    const r1 = new THREE.Mesh(ribbonGeo, mat(0xffd54f)), r2 = r1.clone();
    r2.rotation.y = Math.PI / 2;
    mesh.add(new THREE.Mesh(giftGeo, mat(giftColors[pickups.length % 4])), r1, r2);
  }
  mesh.position.set(p.x, y, p.z);
  scene.add(mesh);
  pickups.push({ kind, x: p.x, y, z: p.z, takenUntil: 0, mesh });
}
for (const t of tramps) {
  for (const d of [10, 16, 22]) addPickup('star', t.s + d, t.lat, arcHeight(d, MAX_SPEED));
  addPickup('gift', t.s + 28, t.lat, arcHeight(28, MAX_SPEED));
}
for (const f of GIFT_ROWS) for (const lat of [-5, 0, 5]) addPickup('gift', f * L, lat, 1);

// Tubes de téléportation
const tubeGeo = new THREE.TorusGeometry(3.4, 0.8, 8, 20);
const discGeo = new THREE.CircleGeometry(3.2, 20);
function portal(p, color, discColor) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(tubeGeo, mat(color));
  const disc = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: discColor, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
  g.add(ring, disc);
  g.position.set(p.x, 3.4, p.z);
  g.rotation.y = heading(p);
  scene.add(g);
  return disc;
}
const tubes = TUBES.map(({ from, to }) => {
  const a = placeOnTrack(track, from.f * L, from.lat);
  const b = placeOnTrack(track, to.f * L, to.lat);
  return { in: a, toS: to.f * L, toLat: to.lat, discs: [portal(a, 0x2e7d32, 0x7b1fa2), portal(b, 0xef6c00, 0xffe082)] };
});

// Neige qui tombe autour de la caméra
const SNOW = 500;
const snowPos = new Float32Array(SNOW * 3);
for (let i = 0; i < SNOW; i++) { snowPos[i * 3] = (rnd() - 0.5) * 120; snowPos[i * 3 + 1] = rnd() * 50; snowPos[i * 3 + 2] = (rnd() - 0.5) * 120; }
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snowfall = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35 }));
scene.add(snowfall);

const ballGeo = new THREE.SphereGeometry(0.6, 8, 6);

// ---------- Partie ----------
let state = 'menu'; // menu | countdown | race | finished
let paused = false, raceTime = 0, countT = 0, finishT = 0, chosen = 0;
let racers = [], balls = [], player = null, camHeading = 0, lastCount = 0;

function startRace() {
  for (const r of racers) scene.remove(r.mesh);
  for (const b of balls) scene.remove(b.mesh);
  balls = [];
  for (const p of pickups) p.takenUntil = 0;
  const order = [0, 1, 2, 3].filter((i) => i !== chosen).concat(chosen); // le joueur part dernier
  racers = order.map((elfIdx, slot) => {
    const s = L - 6 - Math.floor(slot / 2) * 7;
    const p = placeOnTrack(track, s, slot % 2 ? 3.5 : -3.5);
    const kart = createKart(p.x, p.z, heading(p));
    kart.s = s;
    const isPlayer = elfIdx === chosen;
    if (!isPlayer) kart.maxFactor = [0.9, 0.93, 0.96][slot];
    return {
      kart, racer: createRacer(s, L), mesh: makeKart(ELVES[elfIdx].color), name: ELVES[elfIdx].name, item: null,
      ai: isPlayer ? null : { lane: (rnd() - 0.5) * 8, laneT: 2, watch: createStuckWatch(), itemT: 0, base: kart.maxFactor },
      wasBumped: false,
    };
  });
  player = racers[3];
  camHeading = player.kart.heading;
  snapCamera();
  raceTime = 0; countT = 3; lastCount = 3;
  state = 'countdown';
  $('countdown').textContent = 3;
  $('countdown').hidden = false;
  sfx.count();
  showOnly('hud', 'controls');
  if (portrait.matches) pause();
}

function useItem(r) {
  const k = r.kart;
  if (r.item === 'turbo') { k.boostT = 1.5; if (r === player) sfx.turbo(); }
  else {
    const dx = Math.sin(k.heading), dz = Math.cos(k.heading);
    const mesh = new THREE.Mesh(ballGeo, mat(0xffffff));
    scene.add(mesh);
    balls.push({ x: k.x + dx * 2.5, z: k.z + dz * 2.5, dx, dz, life: 2.5, owner: k, mesh });
    if (r === player) sfx.throw();
  }
  r.item = null;
}

function doTeleport(r, tube) {
  const k = r.kart;
  teleport(r.racer, tube.toS, L);
  const p = placeOnTrack(track, tube.toS, tube.toLat);
  k.x = p.x; k.z = p.z; k.s = tube.toS; k.heading = heading(p);
  k.boostT = Math.max(k.boostT, 0.8);
  if (r === player) { sfx.tube(); camHeading = k.heading; snapCamera(); }
}

function step(dt) {
  if (state === 'countdown') {
    countT -= dt;
    const c = Math.ceil(countT);
    if (c !== lastCount) {
      lastCount = c;
      if (c > 0) { $('countdown').textContent = c; sfx.count(); }
      else { $('countdown').textContent = 'Partez !'; sfx.go(); state = 'race'; }
    }
    return;
  }
  raceTime += dt;
  if (raceTime > 0.8 && !$('countdown').hidden) $('countdown').hidden = true;
  const steerInput = input.steer(), wantItem = input.takeItem();

  for (const r of racers) {
    const k = r.kart, me = r === player;
    let steer;
    if (r.ai) {
      if ((r.ai.laneT -= dt) <= 0) { r.ai.lane = (rnd() - 0.5) * 8; r.ai.laneT = 2 + rnd() * 3; }
      // Élastique doux : les lutins restent dans la course sans être imbattables.
      const gap = r.racer.total - player.racer.total;
      k.maxFactor = Math.min(1, r.ai.base * (gap > 60 ? 0.92 : gap < -80 ? 1.06 : 1));
      steer = aiSteer(k, track, r.ai.lane);
    } else steer = state === 'finished' ? aiSteer(k, track, 0) : steerInput;

    const { bumped } = updateKart(k, steer, dt, track);
    if (me && bumped && !r.wasBumped) sfx.bump();
    r.wasBumped = bumped;
    if (r.ai && isStuck(r.ai.watch, r.racer.total, dt)) respawnOnTrack(k, track);
    if (hitTrampoline(k, tramps) && me) sfx.jump();
    const tube = tubeEntered(k, tubes);
    if (tube) doTeleport(r, tube);
    advance(r.racer, k.s, L, LAPS, raceTime);

    for (const it of collect(k, pickups, raceTime)) {
      if (it.kind === 'star') { r.racer.stars++; k.boostT = Math.max(k.boostT, 0.5); if (me) sfx.star(); }
      else if (!r.item) { r.item = randomItem(); if (r.ai) r.ai.itemT = 1 + rnd() * 3; if (me) sfx.gift(); }
    }
    if (r.item && (me ? wantItem && state === 'race' : (r.ai.itemT -= dt) <= 0)) useItem(r);
  }

  const before = balls.slice();
  stepSnowballs(balls, racers.map((r) => r.kart), dt);
  for (const b of before) if (!balls.includes(b)) { scene.remove(b.mesh); if (b.life > 0) sfx.hit(); }

  if (state === 'race' && player.racer.finished) { state = 'finished'; finishT = 2.5; sfx.finish(); }
  if (state === 'finished' && (finishT -= dt) <= 0) showPodium();
}

// ---------- Affichage ----------
function snapCamera() { placeCamera(1); }
function placeCamera(t) {
  const k = player.kart;
  const fx = Math.sin(camHeading), fz = Math.cos(camHeading);
  const target = new THREE.Vector3(k.x - fx * 10, k.y * 0.6 + 4.5, k.z - fz * 10);
  camera.position.lerp(target, t);
  camera.lookAt(k.x + fx * 6, k.y * 0.6 + 1.5, k.z + fz * 6);
}

function draw(dt, now) {
  const t = now / 1000;
  for (const r of racers) {
    const k = r.kart;
    r.mesh.position.set(k.x, k.y, k.z);
    r.mesh.rotation.set(-k.vy * 0.015, k.heading + k.spinAngle, 0);
  }
  for (const p of pickups) {
    p.mesh.visible = p.takenUntil <= raceTime;
    p.mesh.rotation.y = t * 2;
    if (p.kind === 'star') p.mesh.position.y = p.y + Math.sin(t * 3 + p.x) * 0.15;
  }
  for (const b of balls) b.mesh.position.set(b.x, 1, b.z);
  for (const tube of tubes) for (const d of tube.discs) d.rotation.z = t * 3;

  if (player && state !== 'menu') {
    let diff = player.kart.heading - camHeading;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    camHeading += diff * (1 - Math.exp(-6 * dt));
    placeCamera(1 - Math.exp(-6 * dt));
    hud();
    setEngine(player.kart.speed / BOOST_SPEED, state !== 'countdown');
  } else {
    const p = placeOnTrack(track, 0, 0);
    camera.position.set(p.x + Math.sin(t * 0.15) * 40, 22, p.z + Math.cos(t * 0.15) * 40);
    camera.lookAt(p.x, 0, p.z);
  }

  const a = snowGeo.attributes.position.array;
  for (let i = 0; i < SNOW; i++) {
    a[i * 3 + 1] -= dt * 6;
    if (a[i * 3 + 1] < 0) a[i * 3 + 1] += 50;
  }
  snowGeo.attributes.position.needsUpdate = true;
  snowfall.position.set(camera.position.x, 0, camera.position.z);

  renderer.render(scene, camera);
}

const ordinal = (n) => (n === 1 ? '1er' : `${n}e`);
function hud() {
  const order = ranking(racers.map((r) => r.racer));
  $('lap').textContent = `Tour ${lapOf(player.racer, L, LAPS)}/${LAPS}`;
  $('stars').textContent = `⭐ ${player.racer.stars}`;
  $('pos').textContent = `${ordinal(order.indexOf(3) + 1)} / 4`;
  const btn = $('itemBtn');
  btn.textContent = player.item === 'turbo' ? '🚀' : player.item === 'snowball' ? '❄️' : '🎁';
  btn.classList.toggle('empty', !player.item);
}

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function showPodium() {
  state = 'menu';
  setEngine(0, false);
  const order = ranking(racers.map((r) => r.racer));
  const place = order.indexOf(3) + 1;
  $('resultTitle').textContent = place === 1 ? '🏆 Bravo, tu as gagné !' : `Tu es ${ordinal(place)} !`;
  $('results').innerHTML = '';
  for (const i of order) {
    const r = racers[i], li = document.createElement('li');
    li.textContent = `${r.name} — ⭐ ${r.racer.stars} — ${r.racer.finished ? fmt(r.racer.finishTime) : 'en route'}`;
    if (r === player) li.className = 'me';
    $('results').append(li);
  }
  showOnly('podium');
}

function showOnly(...ids) {
  for (const id of ['menu', 'podium', 'hud', 'controls', 'pause']) $(id).hidden = !ids.includes(id);
}

// Menu : choix du lutin
ELVES.forEach((e, i) => {
  const b = document.createElement('button');
  b.className = 'elf';
  b.style.setProperty('--c', `#${e.color.toString(16).padStart(6, '0')}`);
  b.innerHTML = `<span class="hat"></span>${e.name}`;
  b.setAttribute('aria-pressed', String(i === chosen));
  b.onclick = () => {
    chosen = i;
    document.querySelectorAll('.elf').forEach((x, j) => x.setAttribute('aria-pressed', String(j === i)));
  };
  $('elves').append(b);
});
$('play').onclick = () => { initAudio(); startRace(); };
$('again').onclick = () => { racers.forEach((r) => scene.remove(r.mesh)); racers = []; player = null; showOnly('menu'); };
$('resume').onclick = () => {
  paused = false;
  initAudio();
  showOnly('hud', 'controls');
  if (state === 'countdown') $('countdown').hidden = false;
};

// Pause automatique : changement d'appli, veille, ou tablette tournée en portrait
const portrait = matchMedia('(orientation: portrait) and (pointer: coarse)');
function pause() {
  if (paused || (state !== 'countdown' && state !== 'race')) return;
  paused = true;
  setEngine(0, false);
  $('countdown').hidden = true;
  showOnly('pause');
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
portrait.addEventListener('change', () => { if (portrait.matches) pause(); });
// Appui long sur Android : pas de menu contextuel sur les boutons
$('controls').addEventListener('contextmenu', (e) => e.preventDefault());

// Boucle : dt plafonné pour éviter un bond après une pause
let last = performance.now(), fpsFrames = 0, fpsTime = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!paused && state !== 'menu') step(dt);
  draw(paused ? 0 : dt, now);

  // Résolution automatique : on baisse si moins de 40 images/s pendant la course
  if (state === 'race' && !paused) {
    fpsFrames++; fpsTime += dt;
    if (fpsTime >= 3) {
      if (fpsFrames / fpsTime < 40 && resScale > 0.5) { resScale *= 0.8; resize(); }
      fpsFrames = 0; fpsTime = 0;
    }
  }
}
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js');
}
