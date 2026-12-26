import { BuildingType as B, Grid } from '../types';

/** Placement bonuses: a building earns more (or less) next to certain neighbours. */
export const COMBOS: { name: string; on: B; near: B; bonus: number }[] = [
  { name: 'Garden homes', on: B.Residential, near: B.Park, bonus: 0.15 },
  { name: 'Blossom living', on: B.Residential, near: B.Sakura, bonus: 0.15 },
  { name: 'School run', on: B.Residential, near: B.School, bonus: 0.1 },
  { name: 'Corner shop', on: B.Commercial, near: B.Residential, bonus: 0.15 },
  { name: 'Café terrace', on: B.Cafe, near: B.Plaza, bonus: 0.25 },
  { name: 'Park café', on: B.Cafe, near: B.Park, bonus: 0.2 },
  { name: 'Farm to table', on: B.Cafe, near: B.Farm, bonus: 0.2 },
  { name: 'Supply chain', on: B.Industrial, near: B.Warehouse, bonus: 0.2 },
  { name: 'Freight farm', on: B.Farm, near: B.Warehouse, bonus: 0.15 },
  { name: 'Transit trade', on: B.Commercial, near: B.BusHub, bonus: 0.2 },
  { name: 'Smoky café', on: B.Cafe, near: B.Industrial, bonus: -0.2 },
];

/** Five or more building kinds within two tiles makes a lively district. */
export const LIVELY_BONUS = 0.1;

export function synergyAt(grid: Grid, x: number, y: number) {
  const type = grid[y][x].buildingType;
  const near = new Set<B>();
  const kinds = new Set<B>();
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const t = grid[y + dy]?.[x + dx]?.buildingType;
      if (!t || t === B.None || t === B.Road) continue;
      kinds.add(t);
      if ((dx || dy) && Math.abs(dx) <= 1 && Math.abs(dy) <= 1) near.add(t);
    }
  const combos = COMBOS.filter(c => c.on === type && near.has(c.near));
  const lively = type !== B.None && type !== B.Road && kinds.size >= 5;
  const total = combos.reduce((n, c) => n + c.bonus, lively ? LIVELY_BONUS : 0);
  return { multiplier: 1 + Math.max(-0.3, Math.min(0.4, total)), combos, lively };
}

export function harmony(grid: Grid) {
  const active: Record<string, number> = {};
  let lively = 0;
  grid.forEach((row, y) => row.forEach((_, x) => {
    const s = synergyAt(grid, x, y);
    s.combos.forEach(c => { active[c.name] = (active[c.name] ?? 0) + 1; });
    if (s.lively) lively++;
  }));
  const found = COMBOS.filter(c => c.bonus > 0 && active[c.name]).length;
  const score = Object.entries(active).reduce((n, [name, count]) =>
    n + count * Math.round((COMBOS.find(c => c.name === name)!.bonus) * 100), lively * 10);
  const rank = found >= 8 ? 'Visionary' : found >= 5 ? 'City artist' : found >= 2 ? 'Planner' : 'Newcomer';
  return { active, lively, found, score, rank };
}
