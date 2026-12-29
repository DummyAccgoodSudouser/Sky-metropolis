/** Part: [shape, x, baseY, z, width, height, depth, material, turn, movement] */
export type Shape = 'b' | 'c' | 'p' | 's' | 't' | 'h' | 'd' | 'r';
export type Motion = 'spin' | 'bob' | 'blink' | 'smoke' | 'lift';
export type Part = [Shape, number, number, number, number, number, number, string, number?, Motion?];
export type Design = (h: number) => Part[];

export const stack = (n: number, make: (i: number) => Part[]): Part[] => Array.from({ length: n }, (_, i) => make(i)).flat();
export const tree = (x: number, y: number, z: number): Part[] =>
  [['b', x, y, z, 0.03, 0.08, 0.03, '#6b4a2f'], ['s', x, y + 0.06, z, 0.13, 0.13, 0.13, '#3fa35b']];
export const slab = (y: number, w: number, d: number, c = '#e9e4da'): Part => ['b', 0, y, 0, w, 0.04, d, c];

export const house = (wall: string, roof: string): Part[] => [
  ['b', -0.08, 0, 0, 0.55, 0.32, 0.5, wall], ['p', -0.08, 0.32, 0, 0.72, 0.28, 0.68, roof],
  ['b', 0.05, 0.38, 0.1, 0.08, 0.22, 0.08, '#8a4b3a'], ['b', -0.08, 0.08, 0.26, 0.3, 0.12, 0.01, 'glow:#ffd27a'],
  ...tree(0.33, 0, 0.3), ...tree(0.34, 0, -0.3),
];

/** Entrance lamps that light up at night. */
export const lamps = (c: string): Part[] => [-0.42, 0.42].flatMap((x): Part[] => [
  ['c', x, 0, 0.42, 0.02, 0.2, 0.02, '#374151'], ['s', x, 0.19, 0.42, 0.06, 0.06, 0.06, 'glow:' + c]]);
/** Rooftop fan and water tank. */
export const roofKit = (y: number): Part[] => [
  ['b', -0.12, y, -0.1, 0.14, 0.07, 0.12, '#9ca3af'], ['b', -0.12, y + 0.08, -0.1, 0.13, 0.012, 0.025, '#111827', 0, 'spin'],
  ['c', 0.12, y + 0.06, 0.08, 0.12, 0.12, 0.12, '#a47148'], ['p', 0.12, y + 0.18, 0.08, 0.15, 0.07, 0.15, '#5b3a29']];
export const smoke = (x: number, y: number, z: number): Part[] =>
  [0, 1, 2].map(i => ['s', x, y + i * 0.14, z, 0.1 + i * 0.04, 0.1, 0.1 + i * 0.04, '#d1d5db', i, 'smoke']);
