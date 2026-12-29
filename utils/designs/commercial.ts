import { stack, tree, slab, lamps, roofKit, type Design, type Part } from './kit';

/** Commercial: shapes, lights and moving parts. */
const base = [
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
  ] as Design[];
const extra = [
  h => [['h',0,0,0,.56,h*1.7,.56,'f:mint'], ['t',0,h*1.25,0,.82,.5,.82,'glow:#22d3ee',0,'bob'], ['t',0,h*.6,0,.74,.4,.74,'glow:#e879f9'], ['d',0,h*1.7,0,.5,.34,.5,'#dbeafe'], ...lamps('#22d3ee')],
  h => [['b',-.22,0,0,.3,h*1.6,.4,'f:rose'], ['b',.22,0,0,.3,h*1.35,.4,'f:navy'], ['b',0,h*.9,0,.2,.1,.16,'f:glass'], ...roofKit(h*1.6).map(p=>[p[0],p[1]-.18,...p.slice(2)] as Part), ['b',.22,h*1.35,0,.04,.28,.04,'#cbd5e1'], ['s',.22,h*1.35+.28,0,.06,.06,.06,'glow:#ff3b30',0,'blink'], ['b',-.37,.15,.21,.03,h,.02,'glow:#a3e635'], ['b',0,.12,.3,.14,.1,.1,'#fde047',0,'lift']],
] as Design[];
export default [...base, ...extra];
