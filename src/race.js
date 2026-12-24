// Avancée de chaque pilote : total = distance parcourue depuis la ligne (négative avant le départ).

export function createRacer(s0, L) {
  return { total: s0 > L / 2 ? s0 - L : s0, lastS: s0, finished: false, finishTime: 0, stars: 0 };
}

const wrap = (d, L) => (d > L / 2 ? d - L : d < -L / 2 ? d + L : d);

export function advance(r, s, L, laps, time) {
  if (r.finished) return;
  r.total += wrap(s - r.lastS, L);
  r.lastS = s;
  if (r.total >= laps * L) { r.finished = true; r.finishTime = time; }
}

// Le tube saute toujours vers l'avant : on ajoute la distance de piste sautée.
export function teleport(r, toS, L) {
  r.total += (((toS - r.lastS) % L) + L) % L;
  r.lastS = toS;
}

export function lapOf(r, L, laps) {
  return Math.max(1, Math.min(laps, Math.floor(r.total / L) + 1));
}

export function ranking(racers) {
  return racers
    .map((r, i) => i)
    .sort((a, b) => {
      const ra = racers[a], rb = racers[b];
      if (ra.finished && rb.finished) return ra.finishTime - rb.finishTime;
      if (ra.finished !== rb.finished) return ra.finished ? -1 : 1;
      return rb.total - ra.total;
    });
}
