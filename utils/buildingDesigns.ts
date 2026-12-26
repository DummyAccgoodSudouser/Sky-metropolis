/** Building shapes as data. Part: [shape, x, baseY, z, width, height, depth, material, turn] */
export type Part = [('b' | 'c' | 'p' | 's'), number, number, number, number, number, number, string, number?];

const stack = (n: number, make: (i: number) => Part[]): Part[] => Array.from({ length: n }, (_, i) => make(i)).flat();
const tree = (x: number, y: number, z: number): Part[] =>
  [['b', x, y, z, 0.03, 0.08, 0.03, '#6b4a2f'], ['s', x, y + 0.06, z, 0.13, 0.13, 0.13, '#3fa35b']];
const slab = (y: number, w: number, d: number, c = '#e9e4da'): Part => ['b', 0, y, 0, w, 0.04, d, c];

const house = (wall: string, roof: string): Part[] => [
  ['b', -0.08, 0, 0, 0.55, 0.32, 0.5, wall], ['p', -0.08, 0.32, 0, 0.72, 0.28, 0.68, roof],
  ['b', 0.05, 0.38, 0.1, 0.08, 0.22, 0.08, '#8a4b3a'], ['b', -0.08, 0.08, 0.26, 0.3, 0.12, 0.01, 'glow:#ffd27a'],
  ...tree(0.33, 0, 0.3), ...tree(0.34, 0, -0.3),
];

const DESIGNS: Record<string, ((h: number) => Part[])[]> = {
  Residential: [
    () => house('#f2e3c6', '#b5473a'),
    () => house('#cfe3ea', '#38506b'),
    h => [-0.28, 0, 0.28].flatMap((x, i): Part[] => [
      ['b', x, 0, 0, 0.26, h * (0.45 + i * 0.08), 0.6, ['f:brick', 'f:cream', 'f:teal'][i]],
      ['p', x, h * (0.45 + i * 0.08), 0, 0.34, 0.18, 0.72, '#4a3b44']]),
    h => [['b', 0, 0, 0, 0.6, h, 0.55, 'f:cream'], slab(h, 0.66, 0.61, '#8d6e63'),
      ...stack(3, i => [['b', 0, h * (0.25 + i * 0.25), 0.3, 0.64, 0.03, 0.1, '#d8d2c4']]),
      ['c', 0.18, h + 0.04, -0.1, 0.16, 0.14, 0.16, '#9aa5ad']],
    h => [['b', -0.15, 0, -0.1, 0.4, h * 0.7, 0.6, 'f:teal'], ['b', 0.2, 0, -0.2, 0.3, h * 0.4, 0.4, 'f:cream'],
      slab(h * 0.7, 0.01, 0.01), ['b', 0.2, 0, 0.25, 0.34, 0.03, 0.28, 'glow:#38d5f5'], ...tree(-0.35, 0, 0.36)],
  ],
  Commercial: [
    // twisting glass tower
    h => [...stack(9, i => [['b', 0, i * h * 0.2, 0, 0.5, h * 0.19, 0.5, 'f:glass', i * 0.12]]),
      ['b', 0, h * 1.8, 0, 0.04, 0.4, 0.04, '#d0d7de'], ['s', 0, h * 1.8 + 0.4, 0, 0.07, 0.07, 0.07, 'glow:#ff4d6d']],
    // round tower with light rings
    h => [['c', 0, 0, 0, 0.6, h * 1.7, 0.6, 'f:blue'],
      ...stack(4, i => [['c', 0, h * 0.4 * (i + 1), 0, 0.66, 0.025, 0.66, 'glow:#67e8f9']]),
      ['s', 0, h * 1.6, 0, 0.5, 0.3, 0.5, '#bcd4e6']],
    // stepped deco tower
    h => [['b', 0, 0, 0, 0.7, h * 0.7, 0.7, 'f:sand'], ['b', 0, h * 0.7, 0, 0.52, h * 0.55, 0.52, 'f:sand'],
      ['b', 0, h * 1.25, 0, 0.34, h * 0.4, 0.34, 'f:sand'], ['p', 0, h * 1.65, 0, 0.42, 0.45, 0.42, '#d4a62a']],
    // neon office slab
    h => [['b', 0, 0, 0, 0.72, h * 1.2, 0.38, 'f:night'], ['b', 0.38, h * 0.3, 0, 0.03, h * 0.8, 0.14, 'glow:#f472b6'],
      ['b', 0, h * 1.2, 0, 0.5, 0.1, 0.03, 'glow:#a78bfa'], ['b', 0, 0, 0.26, 0.6, 0.14, 0.12, 'glow:#fbbf24']],
    // green terrace tower
    h => [['b', -0.12, 0, 0, 0.34, h * 1.6, 0.5, 'f:blue'],
      ...stack(4, i => [['b', 0.17, i * h * 0.4, 0, 0.28, h * 0.22, 0.46, 'f:glass'],
        ['b', 0.17, i * h * 0.4 + h * 0.22, 0, 0.3, 0.03, 0.48, '#4caf6a'], ...tree(0.22, i * h * 0.4 + h * 0.25, 0.12)]),
      ['b', 0.2, 0, 0.36, 0.3, 0.04, 0.16, 'glow:#38d5f5']],
  ],
  Cafe: ['#e85d75', '#2a9d8f', '#f4a261'].map(c => () => [
    ['b', 0, 0, -0.14, 0.6, 0.34, 0.4, 'f:cream'], slab(0.34, 0.68, 0.48, c), ['b', 0, 0.22, 0.12, 0.66, 0.03, 0.18, c],
    ['b', 0, 0.38, -0.14, 0.3, 0.1, 0.03, 'glow:' + c],
    ...[-0.2, 0.2].flatMap((x): Part[] => [['c', x, 0, 0.3, 0.14, 0.09, 0.14, '#fff7e6'], ['p', x, 0.2, 0.3, 0.24, 0.08, 0.24, c]]),
  ] as Part[]),
  Industrial: [0, 1].map(v => () => [
    ['b', -0.1, 0, 0.08, 0.6, 0.3, 0.5, v ? '#7d8ca3' : '#a65f46'],
    ...stack(3, i => [['p', -0.3 + i * 0.2, 0.3, 0.08, 0.26, 0.14, 0.6, '#4b5563']]),
    ['c', 0.3, 0, -0.22, 0.14, 0.95, 0.14, '#c8c2b8'], ['c', 0.3, 0.8, -0.22, 0.16, 0.06, 0.16, 'glow:#ef4444'],
    ['c', -0.2, 0, -0.3, 0.26, 0.4, 0.26, '#9aa5ad'], ['s', -0.2, 0.3, -0.3, 0.26, 0.18, 0.26, '#b8c0c8'],
  ] as Part[]),
  Warehouse: ['#6b7f99', '#b08968'].map(c => () => [
    ['b', 0, 0, -0.08, 0.82, 0.34, 0.6, c], ['c', 0, 0.3, -0.08, 0.82, 0.12, 0.6, '#d5d9de'],
    ...[-0.25, 0, 0.25].map((x): Part => ['b', x, 0, 0.23, 0.18, 0.2, 0.02, 'glow:#fcd34d']),
    ['b', 0.3, 0, 0.36, 0.2, 0.1, 0.12, '#e76f51'],
  ] as Part[]),
  School: [() => [['b', 0, 0, -0.1, 0.8, 0.34, 0.36, 'f:brick'], ['b', 0, 0, 0, 0.22, 0.6, 0.36, 'f:brick'],
    ['p', 0, 0.6, 0, 0.32, 0.22, 0.46, '#2f6f5e'], ['s', 0, 0.42, 0.19, 0.1, 0.1, 0.03, 'glow:#fef3c7'], ...tree(-0.32, 0, 0.28), ...tree(0.32, 0, 0.28)]],
  Hospital: [() => [['b', 0, 0, 0, 0.74, 0.55, 0.5, 'f:white'], ['b', 0, 0.55, 0, 0.3, 0.2, 0.3, 'f:white'],
    ['b', 0, 0.76, 0, 0.2, 0.03, 0.06, 'glow:#ef4444'], ['b', 0, 0.76, 0, 0.06, 0.035, 0.2, 'glow:#ef4444'], ['b', 0, 0.12, 0.3, 0.34, 0.03, 0.14, '#38bdf8']]],
  FireStation: [() => [['b', -0.08, 0, 0, 0.6, 0.34, 0.55, '#c0392b'], ['b', 0.32, 0, -0.1, 0.2, 0.75, 0.2, 'f:brick'], slab(0.34, 0.01, 0.01),
    ...[-0.24, 0.08].map((x): Part => ['b', x, 0, 0.28, 0.22, 0.24, 0.02, '#f1f5f9']), ['b', 0.32, 0.75, -0.1, 0.08, 0.07, 0.08, 'glow:#ff3b30']]],
  PoliceStation: [() => [['b', 0, 0, 0, 0.7, 0.42, 0.5, 'f:blue'], slab(0.42, 0.76, 0.56, '#1e3a5f'), ['b', -0.1, 0.46, 0, 0.12, 0.07, 0.1, 'glow:#3b82f6'],
    ['b', 0.1, 0.46, 0, 0.12, 0.07, 0.1, 'glow:#ef4444'], ['c', 0.25, 0.46, -0.12, 0.03, 0.4, 0.03, '#cbd5e1']]],
};
DESIGNS.Tower = DESIGNS.Commercial.slice(0, 3);

export const hasSkyline = (type: string) => type in DESIGNS;
export const variantCount = (type: string) => DESIGNS[type].length;
export function design(type: string, variant: number, level = 1): Part[] {
  const tall = (type === 'Tower' ? 0.95 : type === 'Commercial' ? 0.65 : 0.55) + (level - 1) * 0.12;
  return DESIGNS[type][variant % DESIGNS[type].length](tall);
}
