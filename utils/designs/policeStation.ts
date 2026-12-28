import { slab, lamps, type Design, type Part } from './kit';

/** PoliceStation: shapes, lights and moving parts. */
const base = [() => [['b', 0, 0, 0, 0.7, 0.42, 0.5, 'f:blue'], slab(0.42, 0.76, 0.56, '#1e3a5f'), ['b', -0.1, 0.46, 0, 0.12, 0.07, 0.1, 'glow:#3b82f6'],
    ['b', 0.1, 0.46, 0, 0.12, 0.07, 0.1, 'glow:#ef4444'], ['c', 0.25, 0.46, -0.12, 0.03, 0.4, 0.03, '#cbd5e1']]] as Design[];
const extra = [
  () => [['b',0,0,0,.64,.38,.52,'f:navy'], ['d',-.14,.38,0,.28,.18,.28,'#e2e8f0'], ['c',.18,.38,-.05,.03,.16,.03,'#94a3b8'], ['d',.18,.54,-.05,.24,.1,.12,'#f8fafc',0,'spin'], ['b',.05,.02,.34,.26,.1,.14,'#1d4ed8'], ['b',.05,.13,.34,.1,.03,.05,'glow:#ef4444',0,'blink'], ...lamps('#60a5fa')],
] as Design[];
export default [...base, ...extra];
