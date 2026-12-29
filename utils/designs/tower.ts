import { type Design, type Part } from './kit';
import commercial from './commercial';

/** Tower: shapes, lights and moving parts. */
const base = commercial.slice(0, 3) as Design[];
const extra = [
  h => [['c',0,0,0,.6,.18,.6,'#e5e7eb'], ['c',0,.18,0,.24,h*1.7,.24,'f:white'], ['d',0,h*1.7,0,.72,.3,.72,'f:blue'], ['t',0,h*1.75,0,.95,.3,.95,'glow:#f0abfc',0,'spin'], ['c',0,h*1.85,0,.03,.5,.03,'#94a3b8'], ['s',0,h*1.85+.5,0,.07,.07,.07,'glow:#ff4d6d',0,'blink']],
] as Design[];
export default [...base, ...extra];
