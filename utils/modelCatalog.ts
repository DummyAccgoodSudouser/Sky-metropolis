import { MODELS, INTERIORS } from './modelManifest';

/** Which file names suit which building. */
const PATTERNS: Record<string, RegExp> = {
  Residential: /house|home|apartment|villa|cottage|bedroom|kitchen(?!.*restaurant)/,
  Commercial: /shop|store|mall|bank|office|storefront|hotel|barber/,
  Cafe: /cafe|coffee|restaurant|ramen|bakery|ice-cream|donut/,
  Industrial: /factory|industrial|cement|refinery|blacksmith/,
  Warehouse: /warehouse|hangar|silo/,
  School: /school|university|college/,
  Hospital: /hospital|clinic|medical/,
  FireStation: /fire-station|firehouse/,
  PoliceStation: /police-station/,
  BusHub: /bus-station|train-station|metro/,
  WaterPlant: /water-treatment|water-tower|sewage/,
  Windmill: /wind/,
  Farm: /farm(?!.*solar)|poultry/,
  Park: /park(?!ing)|zoo|playground/,
  Tower: /tower(?!.*(water|control))|skyscraper/,
  Plaza: /plaza|fountain|stadium/,
};

/** Used until models/manifest.json exists. */
export const DEFAULT_FILES = [
  ...Object.values(MODELS).flatMap(m => [...m.low, ...(m.high ?? [])].map(f => `${m.folder}/${f}`)),
  ...Object.values(INTERIORS).flat().flatMap(r => r.split('|').map(f => `interiors/${f}`)),
];

export const baseName = (path: string) =>
  path.split('/').pop()!.replace(/\.glb$/, '').replace(/_/g, '-').replace(/-?low-poly-?/, '');
const isLow = (path: string) => /low.?poly/.test(path);
const words = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter(w => w.length > 2);

export type Choice = { low: string; high?: string };

/** City models for a building type, or for a named encyclopedia asset. */
export function modelsFor(files: string[], type: string, name?: string): Choice[] {
  const usable = files.filter(f => !f.includes('interior') && !f.startsWith('vehicles/'));
  const matches = name
    ? usable.filter(f => { const w = words(baseName(f)); return words(name).filter(n => w.includes(n)).length >= 2; })
    : usable.filter(f => PATTERNS[type]?.test(baseName(f)));
  const groups = new Map<string, string[]>();
  matches.forEach(f => groups.set(baseName(f), [...(groups.get(baseName(f)) ?? []), f]));
  return [...groups.values()].map(g => {
    const low = g.find(isLow) ?? g[0];
    return { low, high: g.find(f => f !== low && !isLow(f)) };
  });
}

/** Rooms for a building type, detailed version first. */
export function roomsFor(files: string[], type: string): string[] {
  const rooms = files.filter(f => f.includes('interior') && PATTERNS[type]?.test(baseName(f).replace('-interior', '')));
  const names = [...new Set(rooms.map(baseName))];
  return names.map(n => rooms.filter(f => baseName(f) === n).sort((a, b) => +isLow(a) - +isLow(b)).join('|'));
}
