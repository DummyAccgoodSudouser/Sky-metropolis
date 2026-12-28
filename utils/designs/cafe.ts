import { slab, smoke, type Design, type Part } from './kit';

/** Cafe: shapes, lights and moving parts. */
const base = ['#e85d75', '#2a9d8f', '#f4a261'].map(c => () => [
    ['b', 0, 0, -0.14, 0.6, 0.34, 0.4, 'f:cream'], slab(0.34, 0.68, 0.48, c), ['b', 0, 0.22, 0.12, 0.66, 0.03, 0.18, c],
    ['b', 0, 0.38, -0.14, 0.3, 0.1, 0.03, 'glow:' + c],
    ...[-0.2, 0.2].flatMap((x): Part[] => [['c', x, 0, 0.3, 0.14, 0.09, 0.14, '#fff7e6'], ['p', x, 0.2, 0.3, 0.24, 0.08, 0.24, c]]),
  ] as Part[]) as Design[];
const extra = [
  () => [['c',0,0,-.1,.54,.3,.54,'f:coral'], ['d',0,.3,-.1,.66,.3,.66,'#fff1e6'], ['t',0,.62,-.1,.26,1.6,.26,'glow:#fb7185',0,'spin'], ...[-.26,.26].flatMap((x): Part[] => [['c',x,0,.32,.16,.09,.16,'#8d6e63'], ['p',x,.2,.32,.26,.09,.26,'#06d6a0']]), ...smoke(.2,.45,-.25)],
] as Design[];
export default [...base, ...extra];
