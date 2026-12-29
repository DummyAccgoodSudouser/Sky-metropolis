import { tree, type Design, type Part } from './kit';

/** School: shapes, lights and moving parts. */
const base = [() => [['b', 0, 0, -0.1, 0.8, 0.34, 0.36, 'f:brick'], ['b', 0, 0, 0, 0.22, 0.6, 0.36, 'f:brick'],
    ['p', 0, 0.6, 0, 0.32, 0.22, 0.46, '#2f6f5e'], ['s', 0, 0.42, 0.19, 0.1, 0.1, 0.03, 'glow:#fef3c7'], ...tree(-0.32, 0, 0.28), ...tree(0.32, 0, 0.28)]] as Design[];
const extra = [
  () => [['b',-.2,0,-.15,.4,.36,.4,'f:coral'], ['b',.2,0,-.15,.4,.36,.4,'f:mint'], ['r',0,.36,-.15,.86,.18,.44,'#7c2d12'], ['c',-.36,0,.3,.02,.55,.02,'#cbd5e1'], ['b',-.28,.46,.3,.14,.08,.01,'#ef4444',0,'bob'], ['b',.12,0,.28,.4,.02,.3,'#f97316'], ...tree(.38,0,.34)],
] as Design[];
export default [...base, ...extra];
