import { slab, type Design, type Part } from './kit';

/** FireStation: shapes, lights and moving parts. */
const base = [() => [['b', -0.08, 0, 0, 0.6, 0.34, 0.55, '#c0392b'], ['b', 0.32, 0, -0.1, 0.2, 0.75, 0.2, 'f:brick'], slab(0.34, 0.01, 0.01),
    ...[-0.24, 0.08].map((x): Part => ['b', x, 0, 0.28, 0.22, 0.24, 0.02, '#f1f5f9']), ['b', 0.32, 0.75, -0.1, 0.08, 0.07, 0.08, 'glow:#ff3b30']]] as Design[];
const extra = [
  () => [['b',0,0,-.14,.74,.4,.4,'#dc2626'], ['r',0,.4,-.14,.8,.16,.44,'#7f1d1d'], ...[-.22,.16].map((x): Part => ['b',x,0,.07,.28,.26,.02,'#fef2f2']), ['b',.05,.02,.32,.36,.14,.16,'#ef4444'], ['b',.05,.17,.32,.26,.02,.04,'#e5e7eb'], ['s',.2,.19,.32,.05,.05,.05,'glow:#3b82f6',0,'blink']],
] as Design[];
export default [...base, ...extra];
