import residential from './designs/residential';
import commercial from './designs/commercial';
import tower from './designs/tower';
import cafe from './designs/cafe';
import industrial from './designs/industrial';
import warehouse from './designs/warehouse';
import school from './designs/school';
import hospital from './designs/hospital';
import fireStation from './designs/fireStation';
import policeStation from './designs/policeStation';
import type { Design, Part } from './designs/kit';
export type { Part };

const DESIGNS: Record<string, Design[]> = { Residential: residential, Commercial: commercial, Tower: tower, Cafe: cafe, Industrial: industrial, Warehouse: warehouse, School: school, Hospital: hospital, FireStation: fireStation, PoliceStation: policeStation };
// homes and shops get a different colour theme per tile
const THEMES = ['coral', 'violet', 'mint', 'rose', 'navy', 'glass', 'sand', 'teal', 'cream', 'blue'];
const PAINTED = ['Residential', 'Commercial', 'Tower', 'Cafe'];

export const hasSkyline = (type: string) => type in DESIGNS;
export const variantCount = (type: string) => DESIGNS[type].length;
export function design(type: string, variant: number, level = 1, theme = 0): Part[] {
  const tall = (type === 'Tower' ? 0.95 : type === 'Commercial' ? 0.65 : 0.55) + (level - 1) * 0.12;
  const parts = DESIGNS[type][variant % DESIGNS[type].length](tall);
  if (!PAINTED.includes(type) || theme % 3 === 0) return parts;
  return parts.map(p => p[7].startsWith('f:')
    ? [p[0], p[1], p[2], p[3], p[4], p[5], p[6], 'f:' + THEMES[theme % THEMES.length], p[8], p[9]] as Part : p);
}
