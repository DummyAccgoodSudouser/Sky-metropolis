import { stack, tree, slab, house, lamps, type Design, type Part } from './kit';

/** Residential: shapes, lights and moving parts. */
const base = [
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
  ] as Design[];
const extra = [
  h => [['b',0,0,0,.62,.22,.62,'#f3e9d2'], ...stack(3,i=>[['b',0,.22+i*.26,0,.44-i*.09,.2,.44-i*.09,'f:coral'],['p',0,.4+i*.26,0,.74-i*.14,.12,.74-i*.14,'#1f7a6d']]), ['s',0,1.04,0,.08,.14,.08,'glow:#ffd166'], ...lamps('#ff7b54')],
  h => [['h',0,0,0,.66,h,.66,'f:violet'], ['t',0,h,0,.62,.5,.62,'#fdf6ec'], ['d',0,h,0,.52,.42,.52,'#e07a5f'], ['s',0,h+.22,0,.07,.07,.07,'glow:#80ffdb'], ...tree(-.36,0,.34), ...tree(.36,0,.34)],
] as Design[];
export default [...base, ...extra];
