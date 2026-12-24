// Données du circuit « Village du Père Noël ». Positions sur la piste en fraction du tour (f) et décalage latéral (lat).
export const LAPS = 3;
export const HALF_WIDTH = 9;

export const CONTROL = [
  [0, -100], [70, -110], [130, -80], [145, -20], [105, 25], [125, 75], [80, 125],
  [10, 115], [-40, 70], [-100, 95], [-145, 40], [-125, -30], [-70, -65],
];

export const TRAMPOLINES = [
  { f: 0.13, lat: 0 },
  { f: 0.56, lat: -3 },
  { f: 0.79, lat: 3 },
];

// Rangées de 3 cadeaux au sol.
export const GIFT_ROWS = [0.22, 0.47, 0.68, 0.95];

// Un tube raccourci, et un tube qui traverse la ligne d'arrivée.
export const TUBES = [
  { from: { f: 0.30, lat: 5 }, to: { f: 0.40, lat: 0 } },
  { from: { f: 0.88, lat: -5 }, to: { f: 0.04, lat: 0 } },
];

export const ELVES = [
  { name: 'Pépin', color: 0xe53935 },
  { name: 'Gigi', color: 0x43a047 },
  { name: 'Lulu', color: 0x1e88e5 },
  { name: 'Noisette', color: 0xfdd835 },
];
