import { lamps, type Design, type Part } from './kit';

/** Hospital: shapes, lights and moving parts. */
const base = [() => [['b', 0, 0, 0, 0.74, 0.55, 0.5, 'f:white'], ['b', 0, 0.55, 0, 0.3, 0.2, 0.3, 'f:white'],
    ['b', 0, 0.76, 0, 0.2, 0.03, 0.06, 'glow:#ef4444'], ['b', 0, 0.76, 0, 0.06, 0.035, 0.2, 'glow:#ef4444'], ['b', 0, 0.12, 0.3, 0.34, 0.03, 0.14, '#38bdf8']]] as Design[];
const extra = [
  () => [['b',0,0,-.05,.7,.62,.52,'f:white'], ['c',0,.62,-.05,.46,.03,.46,'#475569'], ['b',0,.68,-.05,.5,.012,.04,'#111827',0,'spin'], ['b',0,.65,-.05,.14,.05,.08,'#ef4444'], ['b',0,.4,.22,.06,.18,.02,'glow:#ef4444'], ['b',0,.46,.22,.18,.06,.02,'glow:#ef4444'], ...lamps('#e0f2fe')],
] as Design[];
export default [...base, ...extra];
